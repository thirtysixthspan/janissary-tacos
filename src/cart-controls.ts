import { maxQuantity, type Cart } from './cart.js'

export interface QuantityStepper {
  id: string
  decrease: HTMLButtonElement
  increase: HTMLButtonElement
  count: HTMLElement
}

export function collectQuantitySteppers(root: HTMLElement): QuantityStepper[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>('[data-item-id]'),
    wrapper => ({
      id: wrapper.dataset.itemId!,
      decrease: wrapper.querySelector<HTMLButtonElement>('.quantity-decrease')!,
      increase: wrapper.querySelector<HTMLButtonElement>('.quantity-increase')!,
      count: wrapper.querySelector<HTMLElement>('.quantity-count')!,
    }),
  )
}

export function updateQuantityStepper(stepper: QuantityStepper, quantity: number) {
  stepper.count.textContent = String(quantity)
  stepper.decrease.disabled = quantity === 0
  stepper.increase.disabled = quantity === maxQuantity
}

export function disableQuantitySteppers(steppers: readonly QuantityStepper[]) {
  for (const stepper of steppers) {
    stepper.decrease.disabled = true
    stepper.increase.disabled = true
  }
}

export const cartUnavailableMessage = 'Cart unavailable. Please call ahead to order.'

export function ensureCartUnavailableMessage(root: HTMLElement): HTMLElement {
  const main = root.querySelector('main')!
  let message = root.querySelector<HTMLElement>('.cart-unavailable')
  if (!message) {
    message = document.createElement('p')
    message.className = 'cart-unavailable'
  }
  message.textContent = cartUnavailableMessage
  message.tabIndex = -1
  main.prepend(message)
  return message
}

export function restoreQuantitySteppers(
  cart: Cart,
  steppers: readonly QuantityStepper[],
) {
  for (const stepper of steppers) {
    updateQuantityStepper(stepper, cart.quantities[stepper.id] ?? 0)
  }
}

export function failQuantityControls(
  root: HTMLElement,
  steppers: readonly QuantityStepper[],
  focusMessage: boolean,
) {
  disableQuantitySteppers(steppers)
  const message = ensureCartUnavailableMessage(root)
  if (focusMessage) {
    message.focus()
  }
}

function changeStepperQuantity(
  cart: Cart,
  root: HTMLElement,
  steppers: readonly QuantityStepper[],
  stepper: QuantityStepper,
  delta: number,
  onQuantityChange?: () => void,
) {
  const quantity = (cart.quantities[stepper.id] ?? 0) + delta
  if (quantity < 0 || quantity > maxQuantity) {
    return
  }
  if (!cart.save({ ...cart.quantities, [stepper.id]: quantity })) {
    failQuantityControls(root, steppers, true)
    onQuantityChange?.()
    return
  }
  updateQuantityStepper(stepper, cart.quantities[stepper.id] ?? 0)
  onQuantityChange?.()
  const activated = delta < 0 ? stepper.decrease : stepper.increase
  const sibling = delta < 0 ? stepper.increase : stepper.decrease
  if (activated.disabled && !sibling.disabled) {
    sibling.focus()
  }
}

export function attachQuantityStepperHandlers(
  cart: Cart,
  root: HTMLElement,
  steppers: readonly QuantityStepper[],
  onQuantityChange?: () => void,
) {
  for (const stepper of steppers) {
    stepper.decrease.addEventListener('click', () => {
      changeStepperQuantity(cart, root, steppers, stepper, -1, onQuantityChange)
    })
    stepper.increase.addEventListener('click', () => {
      changeStepperQuantity(cart, root, steppers, stepper, 1, onQuantityChange)
    })
  }
}
