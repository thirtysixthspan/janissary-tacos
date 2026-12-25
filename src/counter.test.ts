import { beforeEach, describe, expect, it } from 'vitest'
import { setupCounter } from './counter.ts'

describe('setupCounter', () => {
  let button: HTMLButtonElement

  beforeEach(() => {
    button = document.createElement('button')
    setupCounter(button)
  })

  it('starts at zero', () => {
    expect(button.textContent).toBe('Count is 0')
  })

  it('raises the count by one on each click', () => {
    button.click()
    expect(button.textContent).toBe('Count is 1')
    button.click()
    button.click()
    expect(button.textContent).toBe('Count is 3')
  })

  it('counts separately for each button', () => {
    const other = document.createElement('button')
    setupCounter(other)
    button.click()
    expect(button.textContent).toBe('Count is 1')
    expect(other.textContent).toBe('Count is 0')
  })
})
