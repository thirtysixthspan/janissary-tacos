import { expect, it } from 'vitest'
import { tacos } from './tacos.js'

it('lists ten distinct named tacos', () => {
  const names = tacos.map(taco => taco.name.trim().toLowerCase())
  expect(names).toHaveLength(10)
  expect(names).not.toContain('')
  expect(new Set(names).size).toBe(10)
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
