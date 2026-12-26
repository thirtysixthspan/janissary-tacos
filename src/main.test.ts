import { afterEach, beforeEach, expect, it, vi } from 'vitest'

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

it('opens the starter documentation and community links in new tabs', () => {
  const links = document.querySelectorAll<HTMLAnchorElement>('#next-steps a')
  expect(links).toHaveLength(6)
  for (const link of links) {
    expect(link.target).toBe('_blank')
  }
})

it('renders the starter page with a working counter', () => {
  expect(document.querySelector('#center h2')?.textContent).toBe('Get started')
  const counter = document.querySelector<HTMLButtonElement>('button#counter')
  expect(counter?.textContent).toBe('Count is 0')
  counter?.click()
  expect(counter?.textContent).toBe('Count is 1')
})
