import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCart } from './cart.js'
import { desserts, drinks } from './refreshments.js'
import { special, tacos } from './tacos.js'

const catalog = [
  { id: 'a-item', name: 'A Item', price: '$3.00' },
  { id: 'b-item', name: 'B Item', price: '$2.00' },
  { id: 'c-item', name: 'C Item', price: '$1.50' },
]

function createFakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial))
  const state = { failGet: false, failSet: false }
  return {
    map,
    state,
    getItem(key: string) {
      if (state.failGet) {
        throw new Error('get failed')
      }
      return map.get(key) ?? null
    },
    setItem(key: string, value: string) {
      if (state.failSet) {
        throw new Error('set failed')
      }
      map.set(key, value)
    },
  }
}

function storedRecord(storage: ReturnType<typeof createFakeStorage>) {
  const raw = storage.map.get('jts-cart')
  return raw === undefined ? undefined : JSON.parse(raw)
}

describe('requirements 1, 2 and 8: reload round-trip', () => {
  it('restores saved quantities in a new instance and stores only id-to-quantity entries', () => {
    const storage = createFakeStorage()
    const first = createCart(catalog, storage)
    expect(first.save({ 'a-item': 2, 'c-item': 1 })).toBe(true)

    const raw = storage.map.get('jts-cart')
    expect(storedRecord(storage)).toEqual({ 'a-item': 2, 'c-item': 1 })
    expect(raw).not.toContain('A Item')
    expect(raw).not.toContain('C Item')
    expect(raw).not.toContain('$')

    const second = createCart(catalog, storage)
    expect(second.quantities).toEqual({ 'a-item': 2, 'c-item': 1 })
    expect(second.unavailable).toBe(false)
  })

  it('uses a changed catalog price in a new instance while leaving the stored record unchanged', () => {
    const storage = createFakeStorage()
    const first = createCart(catalog, storage)
    expect(first.save({ 'a-item': 2 })).toBe(true)
    const before = storage.map.get('jts-cart')

    const changedCatalog = [
      { id: 'a-item', name: 'A Item', price: '$4.00' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
      { id: 'c-item', name: 'C Item', price: '$1.50' },
    ]
    const reloaded = createCart(changedCatalog, storage)
    expect(reloaded.summary().subtotalCents).toBe(800)
    expect(storage.map.get('jts-cart')).toBe(before)
  })

  it('accepts the real catalog entries in page order, ignoring extra entry fields', () => {
    const storage = createFakeStorage({
      'jts-cart': JSON.stringify({ 'al-pastor': 2, 'el-suplex': 1 }),
    })
    const cart = createCart([special, ...tacos, ...drinks, ...desserts], storage)
    expect(cart.summary().lines).toEqual([
      { id: 'el-suplex', name: 'El Suplex', quantity: 1, lineTotalCents: 750 },
      { id: 'al-pastor', name: 'Al Pastor', quantity: 2, lineTotalCents: 800 },
    ])
    expect(cart.summary().count).toBe(3)
  })
})

describe('requirements 2 and 3: load validation', () => {
  it('loads absent, malformed and non-object records as an empty available cart', () => {
    const cases: Record<string, string>[] = [
      {},
      { 'jts-cart': '{not json' },
      { 'jts-cart': '["a-item"]' },
      { 'jts-cart': '"a-item"' },
      { 'jts-cart': '42' },
      { 'jts-cart': 'null' },
    ]
    for (const initial of cases) {
      const cart = createCart(catalog, createFakeStorage(initial))
      expect(cart.quantities).toEqual({})
      expect(cart.unavailable).toBe(false)
      expect(cart.summary()).toEqual({
        lines: [],
        count: 0,
        subtotalCents: 0,
        taxCents: 0,
        totalCents: 0,
      })
    }
  })

  it('keeps valid entries including boundaries and skips each invalid entry individually', () => {
    const storage = createFakeStorage({
      'jts-cart': JSON.stringify({
        'a-item': 1,
        'b-item': 10,
        'c-item': 0,
        'unknown-item': 2,
        'd-item': -1,
        'e-item': 1.5,
        'f-item': 11,
        'g-item': '2',
        'h-item': null,
        'i-item': true,
      }),
    })
    const extendedCatalog = [
      ...catalog,
      { id: 'd-item', name: 'D Item', price: '$1.00' },
      { id: 'e-item', name: 'E Item', price: '$1.00' },
      { id: 'f-item', name: 'F Item', price: '$1.00' },
      { id: 'g-item', name: 'G Item', price: '$1.00' },
      { id: 'h-item', name: 'H Item', price: '$1.00' },
      { id: 'i-item', name: 'I Item', price: '$1.00' },
    ]
    const cart = createCart(extendedCatalog, storage)
    expect(cart.quantities).toEqual({ 'a-item': 1, 'b-item': 10 })
    expect(cart.unavailable).toBe(false)
  })
})

describe('requirement 4: save path', () => {
  it('writes the complete replacement immediately, removes zero entries and writes an empty record to clear', () => {
    const storage = createFakeStorage()
    const cart = createCart(catalog, storage)

    expect(cart.save({ 'a-item': 2 })).toBe(true)
    expect(storedRecord(storage)).toEqual({ 'a-item': 2 })
    expect(cart.quantities).toEqual({ 'a-item': 2 })

    expect(cart.save({ 'a-item': 0, 'b-item': 3 })).toBe(true)
    expect(storedRecord(storage)).toEqual({ 'b-item': 3 })
    expect(cart.quantities).toEqual({ 'b-item': 3 })

    expect(cart.save({})).toBe(true)
    expect(storage.map.has('jts-cart')).toBe(true)
    expect(storage.map.get('jts-cart')).toBe('{}')
    expect(cart.quantities).toEqual({})
  })

  it('rejects an invalid candidate wholesale without writing or changing quantities', () => {
    const storage = createFakeStorage()
    const cart = createCart(catalog, storage)
    expect(cart.save({ 'a-item': 2 })).toBe(true)
    const before = storage.map.get('jts-cart')

    const invalidCandidates = [
      { 'unknown-item': 1 },
      { 'unknown-item': 0 },
      { 'a-item': 1.5 },
      { 'a-item': -1 },
      { 'a-item': 11 },
      { 'a-item': '2' },
      { 'a-item': null },
      { 'b-item': 3, 'unknown-item': 1 },
      { 'b-item': 3, 'a-item': 11 },
      { 'b-item': 3, 'a-item': 1.5 },
      null,
      42,
      'a-item',
    ] as unknown as Record<string, number>[]

    for (const candidate of invalidCandidates) {
      expect(cart.save(candidate)).toBe(false)
      expect(storage.map.get('jts-cart')).toBe(before)
      expect(cart.quantities).toEqual({ 'a-item': 2 })
      expect(cart.unavailable).toBe(false)
    }
  })

  it('returns a quantities snapshot that cannot mutate the instance', () => {
    const storage = createFakeStorage()
    const cart = createCart(catalog, storage)
    expect(cart.save({ 'a-item': 2 })).toBe(true)

    const snapshot = cart.quantities
    snapshot['a-item'] = 99
    snapshot['b-item'] = 5

    expect(cart.quantities).toEqual({ 'a-item': 2 })
    expect(cart.summary().count).toBe(2)
  })

  it('declares quantities and unavailable readonly on the Cart interface', () => {
    const storage = createFakeStorage()
    const cart = createCart(catalog, storage)
    expect(cart.save({ 'a-item': 2 })).toBe(true)

    const writableCart = cart as {
      quantities: Record<string, number>
      unavailable: boolean
    }
    expect(() => {
      writableCart.quantities = {}
    }).toThrow(TypeError)
    expect(() => {
      writableCart.unavailable = false
    }).toThrow(TypeError)
    expect(cart.quantities).toEqual({ 'a-item': 2 })
    expect(cart.unavailable).toBe(false)

    function assignThroughInterface() {
      // @ts-expect-error quantities is readonly on Cart
      cart.quantities = {}
      // @ts-expect-error unavailable is readonly on Cart
      cart.unavailable = false
    }
    expect(assignThroughInterface).toBeTypeOf('function')
  })
})

describe('requirements 5 and 6: summary and money', () => {
  it('derives lines in catalog page order regardless of stored key order, counting duplicates', () => {
    const storage = createFakeStorage({
      'jts-cart': '{"c-item":1,"a-item":2,"b-item":3}',
    })
    const cart = createCart(catalog, storage)
    expect(cart.summary()).toEqual({
      lines: [
        { id: 'a-item', name: 'A Item', quantity: 2, lineTotalCents: 600 },
        { id: 'b-item', name: 'B Item', quantity: 3, lineTotalCents: 600 },
        { id: 'c-item', name: 'C Item', quantity: 1, lineTotalCents: 150 },
      ],
      count: 6,
      subtotalCents: 1350,
      taxCents: 111,
      totalCents: 1461,
    })
  })

  it('counts a duplicated catalog id once in lines, count and totals', () => {
    const duplicateCatalog = [
      { id: 'a-item', name: 'A Item', price: '$3.00' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
      { id: 'a-item', name: 'A Item', price: '$3.00' },
    ]
    const cart = createCart(duplicateCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1 }),
    }))
    expect(cart.summary()).toEqual({
      lines: [
        { id: 'a-item', name: 'A Item', quantity: 2, lineTotalCents: 600 },
        { id: 'b-item', name: 'B Item', quantity: 1, lineTotalCents: 200 },
      ],
      count: 3,
      subtotalCents: 800,
      taxCents: 66,
      totalCents: 866,
    })
  })

  it('uses the first entry name, price and position for a duplicated catalog id', () => {
    const duplicateCatalog = [
      { id: 'b-item', name: 'B Item', price: '$2.00' },
      { id: 'a-item', name: 'A Item', price: '$3.00' },
      { id: 'a-item', name: 'Repeated A Item', price: '$9.00' },
      { id: 'c-item', name: 'C Item', price: '$1.50' },
    ]
    const cart = createCart(duplicateCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1, 'c-item': 1 }),
    }))
    expect(cart.summary().lines).toEqual([
      { id: 'b-item', name: 'B Item', quantity: 1, lineTotalCents: 200 },
      { id: 'a-item', name: 'A Item', quantity: 2, lineTotalCents: 600 },
      { id: 'c-item', name: 'C Item', quantity: 1, lineTotalCents: 150 },
    ])
    expect(cart.summary()).toMatchObject({
      count: 4,
      subtotalCents: 950,
      taxCents: 78,
      totalCents: 1028,
    })
  })

  it('excludes an entry whose price cannot be read and marks the cart unavailable', () => {
    for (const price of ['$4.999', '$4.00 USD']) {
      const unreadableCatalog = [
        { id: 'a-item', name: 'A Item', price },
        { id: 'b-item', name: 'B Item', price: '$2.00' },
      ]
      const cart = createCart(unreadableCatalog, createFakeStorage({
        'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1 }),
      }))
      expect(cart.quantities).toEqual({ 'b-item': 1 })
      expect(cart.unavailable).toBe(true)
      expect(cart.summary()).toEqual({
        lines: [
          { id: 'b-item', name: 'B Item', quantity: 1, lineTotalCents: 200 },
        ],
        count: 1,
        subtotalCents: 200,
        taxCents: 17,
        totalCents: 217,
      })
    }
  })

  it('marks a fresh cart unavailable for an unreadable price with an absent or clean stored record', () => {
    const unreadableCatalog = [
      { id: 'a-item', name: 'A Item', price: '$4.999' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
    ]

    const absent = createCart(unreadableCatalog, createFakeStorage())
    expect(absent.quantities).toEqual({})
    expect(absent.unavailable).toBe(true)
    expect(absent.summary()).toEqual({
      lines: [],
      count: 0,
      subtotalCents: 0,
      taxCents: 0,
      totalCents: 0,
    })

    const clean = createCart(unreadableCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'b-item': 2 }),
    }))
    expect(clean.quantities).toEqual({ 'b-item': 2 })
    expect(clean.unavailable).toBe(true)
    expect(clean.summary()).toEqual({
      lines: [
        { id: 'b-item', name: 'B Item', quantity: 2, lineTotalCents: 400 },
      ],
      count: 2,
      subtotalCents: 400,
      taxCents: 33,
      totalCents: 433,
    })
  })

  it('keeps a cart with an unreadable price unavailable after saving a readable entry and rejects the unreadable id', () => {
    const unreadableCatalog = [
      { id: 'a-item', name: 'A Item', price: '$4.999' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
    ]
    const storage = createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1 }),
    })
    const cart = createCart(unreadableCatalog, storage)
    expect(cart.save({ 'b-item': 2 })).toBe(true)
    expect(storedRecord(storage)).toEqual({ 'b-item': 2 })
    expect(cart.quantities).toEqual({ 'b-item': 2 })
    expect(cart.summary().lines).toEqual([
      { id: 'b-item', name: 'B Item', quantity: 2, lineTotalCents: 400 },
    ])
    expect(cart.unavailable).toBe(true)

    const before = storage.map.get('jts-cart')
    expect(cart.save({ 'a-item': 1 })).toBe(false)
    expect(storage.map.get('jts-cart')).toBe(before)
    expect(cart.quantities).toEqual({ 'b-item': 2 })
    expect(cart.unavailable).toBe(true)
  })

  it('ignores an unreadable duplicate price after a readable first entry', () => {
    const duplicateCatalog = [
      { id: 'a-item', name: 'A Item', price: '$3.00' },
      { id: 'a-item', name: 'Repeated A Item', price: '$9.999' },
    ]
    const cart = createCart(duplicateCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2 }),
    }))
    expect(cart.unavailable).toBe(false)
    expect(cart.summary()).toEqual({
      lines: [
        { id: 'a-item', name: 'A Item', quantity: 2, lineTotalCents: 600 },
      ],
      count: 2,
      subtotalCents: 600,
      taxCents: 50,
      totalCents: 650,
    })
  })

  it('does not rescue an unreadable first entry with a readable duplicate', () => {
    const duplicateCatalog = [
      { id: 'a-item', name: 'A Item', price: '$4.999' },
      { id: 'a-item', name: 'Repeated A Item', price: '$3.00' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
    ]
    const cart = createCart(duplicateCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1 }),
    }))
    expect(cart.quantities).toEqual({ 'b-item': 1 })
    expect(cart.unavailable).toBe(true)
    expect(cart.summary().lines).toEqual([
      { id: 'b-item', name: 'B Item', quantity: 1, lineTotalCents: 200 },
    ])
  })

  it('treats a readable $0.00 price as zero without marking the cart unavailable', () => {
    const zeroCatalog = [
      { id: 'a-item', name: 'A Item', price: '$0.00' },
      { id: 'b-item', name: 'B Item', price: '$2.00' },
    ]
    const cart = createCart(zeroCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 2, 'b-item': 1 }),
    }))
    expect(cart.unavailable).toBe(false)
    expect(cart.summary()).toEqual({
      lines: [
        { id: 'a-item', name: 'A Item', quantity: 2, lineTotalCents: 0 },
        { id: 'b-item', name: 'B Item', quantity: 1, lineTotalCents: 200 },
      ],
      count: 3,
      subtotalCents: 200,
      taxCents: 17,
      totalCents: 217,
    })
  })

  it('rounds tax once on the subtotal with half cents rounded up', () => {
    const tenDollarCatalog = [{ id: 'a-item', name: 'A Item', price: '$10.00' }]
    const tenDollarCart = createCart(tenDollarCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 1 }),
    }))
    expect(tenDollarCart.summary()).toMatchObject({
      subtotalCents: 1000,
      taxCents: 83,
      totalCents: 1083,
    })

    const threeDollarCatalog = [
      { id: 'a-item', name: 'A Item', price: '$3.00' },
      { id: 'b-item', name: 'B Item', price: '$3.00' },
    ]
    const threeDollarCart = createCart(threeDollarCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 1, 'b-item': 1 }),
    }))
    expect(threeDollarCart.summary()).toMatchObject({
      subtotalCents: 600,
      taxCents: 50,
      totalCents: 650,
    })

    const oneDollarCatalog = [
      { id: 'a-item', name: 'A Item', price: '$1.00' },
      { id: 'b-item', name: 'B Item', price: '$1.00' },
    ]
    const oneDollarCart = createCart(oneDollarCatalog, createFakeStorage({
      'jts-cart': JSON.stringify({ 'a-item': 1, 'b-item': 1 }),
    }))
    expect(oneDollarCart.summary()).toMatchObject({
      subtotalCents: 200,
      taxCents: 17,
      totalCents: 217,
    })
  })
})

describe('requirement 7: storage failures', () => {
  it('creates an empty unavailable cart when storage get throws', () => {
    const storage = createFakeStorage({ 'jts-cart': '{"a-item":2}' })
    storage.state.failGet = true
    const cart = createCart(catalog, storage)
    expect(cart.quantities).toEqual({})
    expect(cart.unavailable).toBe(true)
    expect(cart.summary().count).toBe(0)
  })

  it('creates an empty unavailable cart when the default localStorage getter throws', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('access failed')
      },
    })
    try {
      const cart = createCart(catalog)
      expect(cart.quantities).toEqual({})
      expect(cart.unavailable).toBe(true)
    } finally {
      if (descriptor) {
        Object.defineProperty(globalThis, 'localStorage', descriptor)
      } else {
        delete (globalThis as { localStorage?: unknown }).localStorage
      }
    }
  })

  it('reports failed change and clear, marks unavailable and keeps the last saved quantities and summary', () => {
    const storage = createFakeStorage()
    const cart = createCart(catalog, storage)
    expect(cart.save({ 'a-item': 2 })).toBe(true)
    const savedSummary = cart.summary()
    const before = storage.map.get('jts-cart')

    storage.state.failSet = true
    expect(cart.save({ 'a-item': 3 })).toBe(false)
    expect(cart.unavailable).toBe(true)
    expect(cart.quantities).toEqual({ 'a-item': 2 })
    expect(cart.summary()).toEqual(savedSummary)

    expect(cart.save({})).toBe(false)
    expect(cart.unavailable).toBe(true)
    expect(cart.quantities).toEqual({ 'a-item': 2 })
    expect(cart.summary()).toEqual(savedSummary)
    expect(storage.map.get('jts-cart')).toBe(before)

    storage.state.failSet = false
    expect(cart.save({ 'a-item': 4 })).toBe(true)
    expect(cart.unavailable).toBe(false)
    expect(cart.quantities).toEqual({ 'a-item': 4 })
  })
})

describe('requirement 8: tabs', () => {
  it('keeps instances independent after either instance saves, with no re-read on summary', () => {
    const storage = createFakeStorage({ 'jts-cart': '{"a-item":1}' })
    const first = createCart(catalog, storage)
    const second = createCart(catalog, storage)

    expect(first.save({ 'a-item': 2 })).toBe(true)
    expect(second.quantities).toEqual({ 'a-item': 1 })
    expect(second.summary()).toMatchObject({ count: 1, subtotalCents: 300 })

    expect(second.save({ 'b-item': 3 })).toBe(true)
    expect(first.quantities).toEqual({ 'a-item': 2 })
    expect(first.summary()).toMatchObject({ count: 2, subtotalCents: 600 })
  })

  it('lets the last complete replacement win and a stale save overwrite without merging', () => {
    const storage = createFakeStorage()
    const first = createCart(catalog, storage)
    const stale = createCart(catalog, storage)

    expect(first.save({ 'a-item': 1 })).toBe(true)
    expect(stale.save({ 'b-item': 2 })).toBe(true)
    expect(storedRecord(storage)).toEqual({ 'b-item': 2 })

    const reloaded = createCart(catalog, storage)
    expect(reloaded.quantities).toEqual({ 'b-item': 2 })
    expect(first.quantities).toEqual({ 'a-item': 1 })
    expect(stale.quantities).toEqual({ 'b-item': 2 })
  })
})

describe('quantity controls on the page', () => {
  const pageItems = [special, ...tacos, ...drinks, ...desserts]

  afterEach(() => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
    document.body.replaceChildren()
    window.localStorage.clear()
  })

  async function loadPage() {
    vi.resetModules()
    document.body.innerHTML = '<div id="app"></div>'
    await import('./main.js')
  }

  function stepperFor(id: string) {
    return document.querySelector<HTMLElement>(`[data-item-id="${id}"]`)!
  }

  function quantityFor(id: string) {
    return stepperFor(id).querySelector('.quantity-count')!.textContent
  }

  function decreaseFor(id: string) {
    return stepperFor(id).querySelector<HTMLButtonElement>('.quantity-decrease')!
  }

  function increaseFor(id: string) {
    return stepperFor(id).querySelector<HTMLButtonElement>('.quantity-increase')!
  }

  function storedQuantities() {
    const raw = window.localStorage.getItem('jts-cart')
    return raw === null ? null : JSON.parse(raw)
  }

  function stubDialog() {
    const calls = { showModal: 0, close: 0 }
    const prototype = HTMLDialogElement.prototype as unknown as Record<string, unknown>
    prototype.showModal = function (this: HTMLDialogElement) {
      calls.showModal += 1
      this.open = true
    }
    prototype.close = function (this: HTMLDialogElement) {
      calls.close += 1
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
    return calls
  }

  function cartButton() {
    return document.querySelector<HTMLButtonElement>('.cart-button')!
  }

  function cartDialog() {
    return document.querySelector<HTMLDialogElement>('.cart-dialog')!
  }

  function dialogLines() {
    return Array.from(document.querySelectorAll('.cart-line'), line => [
      line.querySelector('.cart-line-name')!.textContent,
      line.querySelector('.cart-line-quantity')!.textContent,
      line.querySelector('.cart-line-total')!.textContent,
    ])
  }

  it('requirement 1: renders a stepper below the description of all 19 items', async () => {
    await loadPage()

    const wrappers = document.querySelectorAll('[data-item-id]')
    expect(Array.from(wrappers, wrapper => wrapper.getAttribute('data-item-id')))
      .toEqual(pageItems.map(item => item.id))

    const specialSection = document.querySelector('.special')!
    expect(specialSection.textContent).toContain('$7.50 per taco')
    const specialWrapper = stepperFor('el-suplex')
    const specialDescription = specialWrapper.parentElement!.querySelectorAll('p')[1]
    expect(specialDescription.textContent)
      .toContain('Smoked brisket, salsa roja, queso fresco, salsa verde and cilantro')
    expect(specialDescription.compareDocumentPosition(specialWrapper) & Node.DOCUMENT_POSITION_FOLLOWING)
      .toBeTruthy()

    for (const item of [...tacos, ...drinks, ...desserts]) {
      const wrapper = stepperFor(item.id)
      const description = wrapper.parentElement!.querySelector('.ingredients')!
      expect(description.textContent).toBe(item.alt)
      expect(description.compareDocumentPosition(wrapper) & Node.DOCUMENT_POSITION_FOLLOWING)
        .toBeTruthy()
    }
  })

  it('requirement 5: uses exact accessible names and a polite atomic count on native buttons', async () => {
    await loadPage()

    for (const item of pageItems) {
      const decrease = decreaseFor(item.id)
      const increase = increaseFor(item.id)
      const count = stepperFor(item.id).querySelector('.quantity-count')!
      expect(decrease.getAttribute('type')).toBe('button')
      expect(increase.getAttribute('type')).toBe('button')
      expect(decrease.getAttribute('aria-label')).toBe(`Decrease ${item.name} quantity`)
      expect(increase.getAttribute('aria-label')).toBe(`Increase ${item.name} quantity`)
      expect(count.getAttribute('aria-live')).toBe('polite')
      expect(count.getAttribute('aria-atomic')).toBe('true')
      expect(count.textContent).toBe('0')
    }

    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('1')
  })

  it('requirements 2 and 3: saves immediately, removes at zero and stops at both limits', async () => {
    await loadPage()

    increaseFor('al-pastor').focus()
    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })
    expect(decreaseFor('al-pastor').disabled).toBe(false)
    expect(document.activeElement).toBe(increaseFor('al-pastor'))

    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('2')
    expect(storedQuantities()).toEqual({ 'al-pastor': 2 })

    decreaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })

    decreaseFor('al-pastor').focus()
    decreaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('0')
    expect(storedQuantities()).toEqual({})
    expect(stepperFor('al-pastor')).not.toBeNull()
    expect(decreaseFor('al-pastor').disabled).toBe(true)
    expect(document.activeElement).toBe(increaseFor('al-pastor'))

    decreaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('0')
    expect(storedQuantities()).toEqual({})

    increaseFor('horchata').focus()
    for (let index = 0; index < 10; index++) {
      increaseFor('horchata').click()
    }
    expect(quantityFor('horchata')).toBe('10')
    expect(storedQuantities()).toEqual({ horchata: 10 })
    expect(increaseFor('horchata').disabled).toBe(true)
    expect(decreaseFor('horchata').disabled).toBe(false)
    expect(document.activeElement).toBe(decreaseFor('horchata'))

    increaseFor('horchata').click()
    expect(quantityFor('horchata')).toBe('10')
    expect(storedQuantities()).toEqual({ horchata: 10 })
  })

  it('requirement 4: restores valid saved quantities and shows rejected entries as zero', async () => {
    window.localStorage.setItem('jts-cart', JSON.stringify({
      'el-suplex': 10,
      'al-pastor': 2,
      horchata: 1,
      'unknown-item': 3,
      'carne-asada': -1,
      carnitas: 1.5,
      birria: 11,
      'pollo-asado': 0,
      'baja-fish': '2',
    }))
    await loadPage()

    expect(quantityFor('el-suplex')).toBe('10')
    expect(increaseFor('el-suplex').disabled).toBe(true)
    expect(decreaseFor('el-suplex').disabled).toBe(false)
    expect(quantityFor('al-pastor')).toBe('2')
    expect(decreaseFor('al-pastor').disabled).toBe(false)
    expect(increaseFor('al-pastor').disabled).toBe(false)
    expect(quantityFor('horchata')).toBe('1')

    for (const id of ['carne-asada', 'carnitas', 'birria', 'pollo-asado', 'baja-fish']) {
      expect(quantityFor(id)).toBe('0')
      expect(decreaseFor(id).disabled).toBe(true)
      expect(increaseFor(id).disabled).toBe(false)
    }

    const alPastorRow = Array.from(document.querySelectorAll('main [aria-label="Tacos"] li'))
      .find(row => row.querySelector('h3')?.textContent === 'Al Pastor')!
    expect(alPastorRow.querySelector('p')?.textContent).toBe('$4.00')
    expect(document.querySelector('.special')!.textContent).toContain('$7.50 per taco')
  })

  it('requirement 6: disables every stepper and shows the call-ahead message on a load failure', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('get failed')
    })
    await loadPage()

    const buttons = document.querySelectorAll<HTMLButtonElement>('.quantity-control button')
    expect(buttons.length).toBe(38)
    expect(Array.from(buttons, button => button.disabled)).toEqual(Array(38).fill(true))
    for (const item of pageItems) {
      expect(quantityFor(item.id)).toBe('0')
    }

    const messages = document.querySelectorAll('.cart-unavailable')
    expect(messages.length).toBe(1)
    const message = messages[0] as HTMLElement
    expect(message.textContent).toBe('Cart unavailable. Please call ahead to order.')
    expect(message.parentElement?.tagName).toBe('MAIN')
    expect(document.querySelector('main')!.firstElementChild).toBe(message)
    expect(message.getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).not.toBe(message)

    expect(document.querySelector<HTMLButtonElement>('[aria-label="Previous review"]')!.disabled).toBe(false)
    expect(document.querySelector<HTMLButtonElement>('[aria-label="Next review"]')!.disabled).toBe(false)
  })

  it('requirement 6: keeps the last saved quantity and focuses the message on a write failure', async () => {
    await loadPage()
    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('set failed')
    })
    increaseFor('al-pastor').click()

    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })
    const buttons = document.querySelectorAll<HTMLButtonElement>('.quantity-control button')
    expect(buttons.length).toBe(38)
    expect(Array.from(buttons, button => button.disabled)).toEqual(Array(38).fill(true))

    const messages = document.querySelectorAll('.cart-unavailable')
    expect(messages.length).toBe(1)
    const message = messages[0] as HTMLElement
    expect(message.textContent).toBe('Cart unavailable. Please call ahead to order.')
    expect(document.querySelector('main')!.firstElementChild).toBe(message)
    expect(document.activeElement).toBe(message)

    expect(document.querySelector<HTMLButtonElement>('[aria-label="Previous review"]')!.disabled).toBe(false)
    expect(document.querySelector<HTMLButtonElement>('[aria-label="Next review"]')!.disabled).toBe(false)
  })

  it('requirement 7: keeps this tab counts after an external change until reload', async () => {
    await loadPage()
    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('1')

    window.localStorage.setItem('jts-cart', JSON.stringify({ 'al-pastor': 5, horchata: 3 }))
    expect(quantityFor('al-pastor')).toBe('1')
    expect(quantityFor('horchata')).toBe('0')

    await loadPage()
    expect(quantityFor('al-pastor')).toBe('5')
    expect(quantityFor('horchata')).toBe('3')
  })

  it('requirement 8: keeps sample labels, unit prices and the current review after a change', async () => {
    await loadPage()

    document.querySelector<HTMLButtonElement>('[aria-label="Next review"]')!.click()
    const position = document.querySelector('.reviews [aria-live="polite"]')!
    const firstQuote = document.querySelector('.reviews blockquote')!.textContent
    expect(position.textContent).toBe('2 of 12')

    increaseFor('al-pastor').click()
    increaseFor('al-pastor').click()
    expect(quantityFor('al-pastor')).toBe('2')

    expect(Array.from(document.querySelectorAll('main section > p'), label => label.textContent))
      .toEqual([
        'Sample prices per taco',
        'Sample prices per drink',
        'Sample prices per serving',
      ])
    const alPastorRow = Array.from(document.querySelectorAll('main [aria-label="Tacos"] li'))
      .find(row => row.querySelector('h3')?.textContent === 'Al Pastor')!
    expect(alPastorRow.querySelector('p')?.textContent).toBe('$4.00')
    expect(document.querySelector('.special')!.textContent).toContain('$7.50 per taco')

    expect(position.textContent).toBe('2 of 12')
    expect(document.querySelector('.reviews blockquote')!.textContent).toBe(firstQuote)
  })

  it('checkout requirement 4: opens an empty cart with zero totals and disabled Pay now', async () => {
    const calls = stubDialog()
    await loadPage()

    expect(cartButton().hidden).toBe(false)
    expect(cartButton().getAttribute('aria-label')).toBe('Checkout cart, 0 items')
    expect(document.querySelector('.cart-count')!.textContent).toBe('0')

    cartButton().click()

    expect(calls.showModal).toBe(1)
    expect(cartDialog().open).toBe(true)
    const heading = document.querySelector<HTMLElement>('.cart-dialog-heading')!
    expect(heading.textContent).toBe('Checkout cart')
    expect(heading.getAttribute('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(heading)
    expect(dialogLines()).toEqual([])
    const empty = document.querySelector<HTMLElement>('.cart-empty')!
    expect(empty.textContent).toBe('Your cart is empty.')
    expect(empty.hidden).toBe(false)
    expect(document.querySelector<HTMLElement>('.cart-lines')!.hidden).toBe(true)
    expect(document.querySelector<HTMLElement>('.cart-dialog-unavailable')!.hidden).toBe(true)
    expect(document.querySelector('.cart-subtotal')!.textContent).toBe('$0.00')
    expect(document.querySelector('.cart-tax')!.textContent).toBe('$0.00')
    expect(document.querySelector('.cart-total')!.textContent).toBe('$0.00')
    expect(document.querySelector<HTMLButtonElement>('.cart-cancel')!.textContent).toBe('Cancel')
    expect(document.querySelector<HTMLButtonElement>('.cart-cancel')!.disabled).toBe(false)
    expect(document.querySelector<HTMLButtonElement>('.cart-pay-now')!.textContent).toBe('Pay now')
    expect(document.querySelector<HTMLButtonElement>('.cart-pay-now')!.disabled).toBe(true)
    expect(document.querySelector<HTMLButtonElement>('.cart-close')!.hidden).toBe(true)
  })

  it('checkout requirement 1: names a one-item cart button with the singular accessible name', async () => {
    stubDialog()
    await loadPage()

    increaseFor('al-pastor').click()

    expect(document.querySelector('.cart-count')!.textContent).toBe('1')
    expect(cartButton().getAttribute('aria-label')).toBe('Checkout cart, 1 item')
  })

  it('checkout requirements 1 to 3: lists selections in page order with labels, totals and icon count', async () => {
    const calls = stubDialog()
    await loadPage()

    increaseFor('al-pastor').click()
    increaseFor('al-pastor').click()
    increaseFor('el-suplex').click()

    expect(document.querySelector('.cart-count')!.textContent).toBe('3')
    expect(cartButton().getAttribute('aria-label')).toBe('Checkout cart, 3 items')

    cartButton().click()
    expect(calls.showModal).toBe(1)
    expect(cartDialog().open).toBe(true)
    expect(dialogLines()).toEqual([
      ['El Suplex', '1', '$7.50'],
      ['Al Pastor', '2', '$8.00'],
    ])
    expect(document.querySelector('.cart-dialog')!.textContent).toContain('Subtotal')
    expect(document.querySelector('.cart-dialog')!.textContent).toContain('Sample tax (8.25%)')
    expect(document.querySelector('.cart-dialog')!.textContent).toContain('Total')
    expect(document.querySelector('.cart-subtotal')!.textContent).toBe('$15.50')
    expect(document.querySelector('.cart-tax')!.textContent).toBe('$1.28')
    expect(document.querySelector('.cart-tax')!.parentElement!.textContent).toBe('Sample tax (8.25%)$1.28')
    expect(document.querySelector('.cart-total')!.textContent).toBe('$16.78')
    expect(document.querySelector<HTMLButtonElement>('.cart-pay-now')!.disabled).toBe(false)
    expect(document.querySelector<HTMLElement>('.cart-empty')!.hidden).toBe(true)
    expect(document.querySelector<HTMLElement>('.cart-lines')!.hidden).toBe(false)
    expect(document.querySelector<HTMLElement>('.cart-dialog-unavailable')!.hidden).toBe(true)

    cartDialog().close()
    increaseFor('horchata').click()
    cartButton().click()
    expect(dialogLines()).toEqual([
      ['El Suplex', '1', '$7.50'],
      ['Al Pastor', '2', '$8.00'],
      ['Horchata', '1', '$3.50'],
    ])
    expect(document.querySelector('.cart-count')!.textContent).toBe('4')
  })

  it('checkout requirements 5 to 7: Pay now is inert, a simulated Escape close preserves selections and Cancel clears through reload', async () => {
    const calls = stubDialog()
    await loadPage()
    increaseFor('al-pastor').click()
    increaseFor('al-pastor').click()
    increaseFor('el-suplex').click()

    cartButton().click()
    document.querySelector<HTMLButtonElement>('.cart-pay-now')!.click()
    expect(cartDialog().open).toBe(true)
    expect(calls.close).toBe(0)
    expect(quantityFor('al-pastor')).toBe('2')
    expect(storedQuantities()).toEqual({ 'al-pastor': 2, 'el-suplex': 1 })
    expect(document.querySelector('.cart-count')!.textContent).toBe('3')

    cartDialog().close()
    expect(cartDialog().open).toBe(false)
    expect(document.activeElement).toBe(cartButton())
    expect(quantityFor('al-pastor')).toBe('2')
    expect(storedQuantities()).toEqual({ 'al-pastor': 2, 'el-suplex': 1 })

    cartButton().click()
    document.querySelector<HTMLButtonElement>('.cart-cancel')!.click()
    expect(cartDialog().open).toBe(false)
    expect(document.activeElement).toBe(cartButton())
    expect(document.querySelector('.cart-count')!.textContent).toBe('0')
    expect(cartButton().getAttribute('aria-label')).toBe('Checkout cart, 0 items')

    for (const item of pageItems) {
      expect(quantityFor(item.id)).toBe('0')
    }
    expect(storedQuantities()).toEqual({})

    await loadPage()
    expect(quantityFor('al-pastor')).toBe('0')
    expect(document.querySelector('.cart-count')!.textContent).toBe('0')
    cartButton().click()
    expect(dialogLines()).toEqual([])
    expect(document.querySelector<HTMLElement>('.cart-empty')!.hidden).toBe(false)
  })

  it('checkout requirements 8 and 9: a failed Cancel stays open on Close and Close dismisses to the page message', async () => {
    const calls = stubDialog()
    await loadPage()
    increaseFor('al-pastor').click()
    cartButton().click()
    expect(cartDialog().open).toBe(true)

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('set failed')
    })
    document.querySelector<HTMLButtonElement>('.cart-cancel')!.click()

    expect(cartDialog().open).toBe(true)
    expect(calls.close).toBe(0)
    const dialogMessage = document.querySelector<HTMLElement>('.cart-dialog-unavailable')!
    expect(dialogMessage.hidden).toBe(false)
    expect(dialogMessage.classList.contains('cart-dialog-unavailable')).toBe(true)
    expect(dialogMessage.classList.contains('cart-unavailable')).toBe(false)
    expect(dialogMessage.textContent).toBe('Cart unavailable. Please call ahead to order.')
    const closeButton = document.querySelector<HTMLButtonElement>('.cart-close')!
    expect(closeButton.hidden).toBe(false)
    expect(document.activeElement).toBe(closeButton)
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })
    expect(cartButton().hidden).toBe(true)

    const pageMessages = document.querySelectorAll('.cart-unavailable')
    expect(pageMessages.length).toBe(1)
    const pageMessage = pageMessages[0] as HTMLElement
    expect(pageMessage.textContent).toBe(dialogMessage.textContent)
    expect(document.querySelector('main')!.firstElementChild).toBe(pageMessage)
    expect(pageMessage.getAttribute('tabindex')).toBe('-1')

    closeButton.click()
    expect(cartDialog().open).toBe(false)
    expect(document.activeElement).toBe(pageMessage)
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })
  })

  it('checkout requirement 9: a simulated Escape close after a failed Cancel returns focus to the page message', async () => {
    stubDialog()
    await loadPage()
    increaseFor('al-pastor').click()
    cartButton().click()

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('set failed')
    })
    document.querySelector<HTMLButtonElement>('.cart-cancel')!.click()
    expect(cartDialog().open).toBe(true)

    cartDialog().close()

    const pageMessage = document.querySelector<HTMLElement>('.cart-unavailable')!
    expect(document.activeElement).toBe(pageMessage)
    expect(quantityFor('al-pastor')).toBe('1')
    expect(storedQuantities()).toEqual({ 'al-pastor': 1 })
  })

  it('checkout requirement 10: a load failure replaces the icon with one page message and the dialog cannot newly open', async () => {
    const calls = stubDialog()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('get failed')
    })
    await loadPage()

    expect(cartButton().hidden).toBe(true)
    const pageMessages = document.querySelectorAll('.cart-unavailable')
    expect(pageMessages.length).toBe(1)
    expect((pageMessages[0] as HTMLElement).textContent)
      .toBe('Cart unavailable. Please call ahead to order.')
    expect(document.querySelector('main')!.firstElementChild).toBe(pageMessages[0])

    cartButton().click()
    expect(calls.showModal).toBe(0)
    expect(cartDialog().open).toBe(false)
  })

  it('checkout requirement 10: a stepper write failure replaces the icon with the single page message', async () => {
    stubDialog()
    await loadPage()
    increaseFor('al-pastor').click()
    expect(cartButton().hidden).toBe(false)

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('set failed')
    })
    increaseFor('al-pastor').click()

    expect(cartButton().hidden).toBe(true)
    expect(document.querySelectorAll('.cart-unavailable').length).toBe(1)
    expect(document.querySelector<HTMLElement>('.cart-unavailable')!.textContent)
      .toBe('Cart unavailable. Please call ahead to order.')
    expect(quantityFor('al-pastor')).toBe('1')
    expect(document.activeElement).toBe(document.querySelector('.cart-unavailable'))
  })
})
