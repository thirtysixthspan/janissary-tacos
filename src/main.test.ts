import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { tacos } from './tacos.js'

beforeEach(async () => {
  vi.resetModules()
  document.body.innerHTML = '<div id="app"></div>'
  await import('./main.js')
})

afterEach(() => {
  document.body.replaceChildren()
})

it("introduces JT's and its South Austin location in the page banner", () => {
  const banner = document.querySelector('#app > header:first-child')
  expect(banner?.querySelector('h1')?.textContent).toBe("JT's")
  const address = banner?.querySelector('address')
  expect(address?.textContent).toContain('1311 S. 1st St. Park')
  expect(address?.textContent).toContain('South Austin, Texas')
})

it('lists each taco with its individual price below the banner', () => {
  const items = document.querySelectorAll('header + main ul li')
  const menu = Array.from(items, item => [
    item.querySelector('h3')?.textContent,
    item.querySelector('p')?.textContent,
  ])
  expect(menu).toEqual([
    ['Al Pastor', '$4.00'],
    ['Carne Asada', '$4.50'],
    ['Carnitas', '$4.00'],
    ['Birria', '$5.00'],
    ['Pollo Asado', '$4.00'],
    ['Baja Fish', '$5.00'],
    ['Chipotle Shrimp', '$5.50'],
    ['Mushroom & Poblano', '$4.00'],
    ['Potato & Egg', '$3.50'],
    ['Black Bean & Sweet Potato', '$4.00'],
  ])
})

it('shows the filling and toppings below each taco price', () => {
  const rows = document.querySelectorAll('main li')
  const ingredients = Array.from(rows, row => row.querySelector('p + p')?.textContent)
  expect(ingredients).toEqual(tacos.map(taco => taco.alt))
})

it('pairs each taco with its own photo and ingredient description', () => {
  const items = document.querySelectorAll('main li')
  for (const taco of tacos) {
    const item = Array.from(items).find(row => row.querySelector('h3')?.textContent === taco.name)
    const photo = item?.querySelector('img')
    expect(photo?.getAttribute('src')).toBe(taco.image)
    expect(photo?.alt).toBe(taco.alt)
  }
})

it('identifies the sample prices and replaces the starter page content', () => {
  expect(document.querySelector('main h2')?.textContent).toBe('Tacos')
  expect(document.querySelector('main > p')?.textContent).toBe('Sample prices per taco')
  expect(document.body.textContent).not.toContain('Get started')
  expect(document.querySelector('#counter, #next-steps')).toBeNull()
})
