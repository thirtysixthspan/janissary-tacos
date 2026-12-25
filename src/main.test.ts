import { expect, it } from 'vitest'

it('renders the starter page with a working counter', async () => {
  document.body.innerHTML = '<div id="app"></div>'
  await import('./main.ts')

  expect(document.querySelector('h1')?.textContent).toBe('Get started')
  const counter = document.querySelector<HTMLButtonElement>('button#counter')
  expect(counter?.textContent).toBe('Count is 0')
  counter?.click()
  expect(counter?.textContent).toBe('Count is 1')
})
