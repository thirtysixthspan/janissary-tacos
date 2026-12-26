import './cart.css'
import {
  attachQuantityStepperHandlers,
  collectQuantitySteppers,
  failQuantityControls,
  restoreQuantitySteppers,
} from './cart-controls.js'

export interface CartCatalogEntry {
  id: string
  name: string
  price: string
}

export interface CartStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

export interface CartLine {
  id: string
  name: string
  quantity: number
  lineTotalCents: number
}

export interface CartSummary {
  lines: CartLine[]
  count: number
  subtotalCents: number
  taxCents: number
  totalCents: number
}

export interface Cart {
  readonly quantities: Record<string, number>
  readonly unavailable: boolean
  save: (candidate: Record<string, number>) => boolean
  summary: () => CartSummary
}

const storageKey = 'jts-cart'
export const maxQuantity = 10

const defaultStorage: CartStorage = {
  getItem: (key) => globalThis.localStorage.getItem(key),
  setItem: (key, value) => globalThis.localStorage.setItem(key, value),
}

function priceToCents(price: string): number | null {
  const match = /^\$?(\d+)(?:\.(\d{1,2}))?$/.exec(price.trim())
  if (!match) {
    return null
  }
  const dollars = Number(match[1])
  const cents = Number((match[2] ?? '0').padEnd(2, '0'))
  return dollars * 100 + cents
}

function isValidQuantity(value: unknown, allowZero: boolean): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= (allowZero ? 0 : 1) &&
    value <= maxQuantity
  )
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function createCart(
  entries: readonly CartCatalogEntry[],
  storage?: CartStorage,
): Cart {
  const catalog: Array<{ id: string; name: string; priceCents: number }> = []
  const seenIds = new Set<string>()
  const knownIds = new Set<string>()
  let hasUnreadablePrice = false
  for (const entry of entries) {
    if (seenIds.has(entry.id)) {
      continue
    }
    seenIds.add(entry.id)
    const priceCents = priceToCents(entry.price)
    if (priceCents === null) {
      hasUnreadablePrice = true
      continue
    }
    knownIds.add(entry.id)
    catalog.push({
      id: entry.id,
      name: entry.name,
      priceCents,
    })
  }
  const activeStorage = storage ?? defaultStorage

  let currentQuantities: Record<string, number> = {}
  let unavailable = false

  try {
    const raw = activeStorage.getItem(storageKey)
    if (raw !== null) {
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        parsed = null
      }
      if (isPlainRecord(parsed)) {
        for (const [id, quantity] of Object.entries(parsed)) {
          if (knownIds.has(id) && isValidQuantity(quantity, false)) {
            currentQuantities[id] = quantity
          }
        }
      }
    }
  } catch {
    currentQuantities = {}
    unavailable = true
  }

  function save(candidate: Record<string, number>): boolean {
    if (!isPlainRecord(candidate)) {
      return false
    }
    const replacement: Record<string, number> = {}
    for (const [id, quantity] of Object.entries(candidate)) {
      if (!knownIds.has(id) || !isValidQuantity(quantity, true)) {
        return false
      }
      if (quantity > 0) {
        replacement[id] = quantity
      }
    }
    try {
      activeStorage.setItem(storageKey, JSON.stringify(replacement))
    } catch {
      unavailable = true
      return false
    }
    currentQuantities = { ...replacement }
    unavailable = false
    return true
  }

  function summary(): CartSummary {
    const lines: CartLine[] = []
    let count = 0
    let subtotalCents = 0
    for (const entry of catalog) {
      const quantity = currentQuantities[entry.id] ?? 0
      if (quantity > 0) {
        const lineTotalCents = entry.priceCents * quantity
        lines.push({
          id: entry.id,
          name: entry.name,
          quantity,
          lineTotalCents,
        })
        count += quantity
        subtotalCents += lineTotalCents
      }
    }
    const taxCents = Math.floor((subtotalCents * 825 + 5000) / 10000)
    return {
      lines,
      count,
      subtotalCents,
      taxCents,
      totalCents: subtotalCents + taxCents,
    }
  }

  return {
    get quantities() {
      return { ...currentQuantities }
    },
    get unavailable() {
      return unavailable || hasUnreadablePrice
    },
    save,
    summary,
  }
}

export function setupCart(
  root: HTMLElement,
  special: CartCatalogEntry,
  tacos: readonly CartCatalogEntry[],
  drinks: readonly CartCatalogEntry[],
  desserts: readonly CartCatalogEntry[],
) {
  const cart = createCart([special, ...tacos, ...drinks, ...desserts])
  const steppers = collectQuantitySteppers(root)
  restoreQuantitySteppers(cart, steppers)
  if (cart.unavailable) {
    failQuantityControls(root, steppers, false)
    return
  }
  attachQuantityStepperHandlers(cart, root, steppers)
}
