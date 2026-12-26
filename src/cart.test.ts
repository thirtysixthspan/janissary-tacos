import { describe, expect, it } from 'vitest'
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
