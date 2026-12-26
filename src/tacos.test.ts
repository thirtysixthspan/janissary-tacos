import { expect, it } from 'vitest'
import { desserts, drinks } from './refreshments.js'
import { special, tacos } from './tacos.js'

it('lists ten distinct named tacos', () => {
  const names = tacos.map(taco => taco.name.trim().toLowerCase())
  expect(names).toHaveLength(10)
  expect(names).not.toContain('')
  expect(new Set(names).size).toBe(10)
})

it('gives every regular item and the special a unique stable id', () => {
  const regular = [...tacos, ...drinks, ...desserts]
  expect(regular.map(item => [item.name, item.id])).toEqual([
    ['Al Pastor', 'al-pastor'],
    ['Carne Asada', 'carne-asada'],
    ['Carnitas', 'carnitas'],
    ['Birria', 'birria'],
    ['Pollo Asado', 'pollo-asado'],
    ['Baja Fish', 'baja-fish'],
    ['Chipotle Shrimp', 'chipotle-shrimp'],
    ['Mushroom & Poblano', 'mushroom-poblano'],
    ['Potato & Egg', 'potato-egg'],
    ['Black Bean & Sweet Potato', 'black-bean-sweet-potato'],
    ['Watermelon Agua Fresca', 'watermelon-agua-fresca'],
    ['Horchata', 'horchata'],
    ['Hibiscus Tea', 'hibiscus-tea'],
    ['Mexican Limeade', 'mexican-limeade'],
    ['Churros', 'churros'],
    ['Caramel Flan', 'caramel-flan'],
    ['Tres Leches Cake', 'tres-leches-cake'],
    ['Mango Paleta', 'mango-paleta'],
  ])
  const ids = [...regular.map(item => item.id), special.id]
  expect(new Set(ids).size).toBe(19)
})

it('keeps El Suplex separate from the regular tacos at a higher price', () => {
  expect(special).toEqual({ id: 'el-suplex', name: 'El Suplex', price: '$7.50' })
  expect(tacos.map(taco => taco.id)).not.toContain(special.id)
  const specialPrice = Number(special.price.slice(1))
  const regularPrices = [...tacos, ...drinks, ...desserts].map(item => Number(item.price.slice(1)))
  expect(specialPrice).toBeGreaterThan(Math.max(...regularPrices))
})

it('links each taco to a separate public WebP image', () => {
  const photos = import.meta.glob('/public/tacos/*.webp')
  const images = tacos.map(taco => taco.image)
  expect(new Set(images).size).toBe(10)
  for (const image of images) {
    expect(photos).toHaveProperty(['/public' + image])
  }
})

it('describes each filling in the alternative text', () => {
  const descriptions = Object.fromEntries(tacos.map(taco => [taco.name, taco.alt]))
  expect(descriptions).toMatchObject({
    'Al Pastor': expect.stringMatching(/pork.*pineapple/i),
    'Carne Asada': expect.stringMatching(/steak/i),
    Carnitas: expect.stringMatching(/pork.*pickled red onion/i),
    Birria: expect.stringMatching(/beef/i),
    'Pollo Asado': expect.stringMatching(/chicken/i),
    'Baja Fish': expect.stringMatching(/fish/i),
    'Chipotle Shrimp': expect.stringMatching(/shrimp/i),
    'Mushroom & Poblano': expect.stringMatching(/mushrooms.*poblano/i),
    'Potato & Egg': expect.stringMatching(/eggs.*potatoes/i),
    'Black Bean & Sweet Potato': expect.stringMatching(/black beans.*sweet potatoes/i),
  })
})
