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

it('shows the truck and location map in About after the menu', () => {
  const about = document.querySelector('main + section')
  expect(about?.querySelector('h2')?.textContent).toBe("About JT's")
  const images = Array.from(about!.querySelectorAll('img'), image => [
    image.getAttribute('src'),
    image.alt,
  ])
  expect(images).toEqual([
    ['/jts-truck.webp', expect.stringMatching(/JT's.*taco truck.*picnic tables/)],
    ['/park-map.png', expect.stringMatching(/South 1st Street.*Gibson.*Elizabeth/)],
  ])
})

it('gives the park address and directions to the park coordinates', () => {
  const about = document.querySelector('main + section')
  expect(about?.textContent).toContain('1311 S. 1st St. Park')
  expect(about?.querySelector('address')?.textContent).toBe('1311 S. 1st St., Austin, TX 78704')
  const link = about!.querySelector('a')!
  expect(link.textContent).toBe('Get directions')
  expect(link.href).toBe('https://www.google.com/maps/dir/?api=1&destination=30.2507445,-97.754281')
})

it('labels the sample hours and shows the closed day', () => {
  const about = document.querySelector('main + section')
  expect(about?.textContent).toContain('Sample hours')
  expect(about?.textContent).toContain('Tuesday–Sunday, 11 am–9 pm')
  expect(about?.textContent).toContain('Monday closed')
})

it('shows the full rating breakdown separately from the sample reviews', () => {
  const section = document.querySelector('.about + section')!
  expect(section.querySelector('h2')?.textContent).toBe('Reviews')
  expect(section.querySelector('h3')?.textContent).toBe('Sample reviews')
  const counts = section.querySelectorAll('.ratings > *')
  expect(Array.from(counts, count => count.textContent)).toEqual([
    '240 reviews', '215 five-star', '24 four-star', '1 one-star',
  ])
})

it('cycles through twelve distinct samples with one complaint about the tacos', () => {
  const next = document.querySelector<HTMLButtonElement>('[aria-label="Next review"]')!
  const quotes = new Set<string>()
  const complaints = []
  for (let index = 0; index < 12; index++) {
    const first = document.querySelector('.reviews figure')!
    const quote = first.querySelector('blockquote')!.textContent!
    expect(first.querySelector('figcaption')?.textContent).toContain('Austin')
    expect(quote).not.toBe('')
    quotes.add(quote)
    if (first.querySelector('[aria-label="1 out of 5 stars"]')) {
      complaints.push(quote)
    }
    next.click()
  }
  expect(quotes.size).toBe(12)
  expect(complaints).toEqual([expect.stringMatching(/can’t stop eating these tacos.*outlawed/)])
})

it('wraps in both directions and announces the first visible review position', () => {
  const previous = document.querySelector<HTMLButtonElement>('[aria-label="Previous review"]')!
  const next = document.querySelector<HTMLButtonElement>('[aria-label="Next review"]')!
  const position = document.querySelector('.reviews [aria-live="polite"]')!
  const firstQuote = document.querySelector('.reviews blockquote')!.textContent
  expect(position.textContent).toBe('1 of 12')
  previous.click()
  expect(position.textContent).toBe('12 of 12')
  expect(document.querySelector('.reviews blockquote')?.textContent).toContain('outlawed')
  next.click()
  expect(position.textContent).toBe('1 of 12')
  expect(document.querySelector('.reviews blockquote')?.textContent).toBe(firstQuote)
})
