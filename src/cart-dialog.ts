import { taxRateBasisPoints, type Cart } from './cart.js'
import {
  cartUnavailableMessage,
  ensureCartUnavailableMessage,
  failQuantityControls,
  restoreQuantitySteppers,
  type QuantityStepper,
} from './cart-controls.js'

const taxRatePercent = `${Math.floor(taxRateBasisPoints / 100)}.${String(taxRateBasisPoints % 100).padStart(2, '0')}`

export const cartSection = `
<button type="button" class="cart-button" aria-label="Checkout cart, 0 items">
  <svg class="cart-icon" aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
  <span class="cart-count">0</span>
</button>
<dialog class="cart-dialog" aria-labelledby="cart-dialog-title">
  <h2 class="cart-dialog-heading" id="cart-dialog-title" tabindex="-1">Checkout cart</h2>
  <p class="cart-dialog-unavailable" hidden>${cartUnavailableMessage}</p>
  <div class="cart-dialog-items">
    <p class="cart-empty">Your cart is empty.</p>
    <div class="cart-lines"></div>
  </div>
  <div class="cart-totals">
    <p><span>Subtotal</span><span class="cart-subtotal">$0.00</span></p>
    <p><span>Sample tax (${taxRatePercent}%)</span><span class="cart-tax">$0.00</span></p>
    <p><span>Total</span><span class="cart-total">$0.00</span></p>
  </div>
  <div class="cart-actions">
    <button type="button" class="cart-cancel">Cancel</button>
    <button type="button" class="cart-pay-now" disabled>Pay now</button>
    <button type="button" class="cart-close" hidden>Close</button>
  </div>
</dialog>
`

function formatCents(cents: number) {
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}

export function setupCartDialog(
  cart: Cart,
  root: HTMLElement,
  steppers: readonly QuantityStepper[],
) {
  const button = root.querySelector<HTMLButtonElement>('.cart-button')!
  const count = root.querySelector<HTMLElement>('.cart-count')!
  const dialog = root.querySelector<HTMLDialogElement>('.cart-dialog')!
  const heading = root.querySelector<HTMLElement>('.cart-dialog-heading')!
  const dialogUnavailable = root.querySelector<HTMLElement>('.cart-dialog-unavailable')!
  const emptyMessage = root.querySelector<HTMLElement>('.cart-empty')!
  const lines = root.querySelector<HTMLElement>('.cart-lines')!
  const subtotal = root.querySelector<HTMLElement>('.cart-subtotal')!
  const tax = root.querySelector<HTMLElement>('.cart-tax')!
  const total = root.querySelector<HTMLElement>('.cart-total')!
  const cancel = root.querySelector<HTMLButtonElement>('.cart-cancel')!
  const payNow = root.querySelector<HTMLButtonElement>('.cart-pay-now')!
  const close = root.querySelector<HTMLButtonElement>('.cart-close')!
  let failureDismissal = false

  function updateCartIcon() {
    const summary = cart.summary()
    count.textContent = String(summary.count)
    const itemNoun = summary.count === 1 ? 'item' : 'items'
    button.setAttribute('aria-label', `Checkout cart, ${summary.count} ${itemNoun}`)
    button.hidden = cart.unavailable
  }

  function renderCartDialog() {
    const summary = cart.summary()
    lines.replaceChildren(...summary.lines.map(line => {
      const row = document.createElement('div')
      row.className = 'cart-line'
      const name = document.createElement('span')
      name.className = 'cart-line-name'
      name.textContent = line.name
      const quantity = document.createElement('span')
      quantity.className = 'cart-line-quantity'
      quantity.textContent = String(line.quantity)
      const lineTotal = document.createElement('span')
      lineTotal.className = 'cart-line-total'
      lineTotal.textContent = formatCents(line.lineTotalCents)
      row.append(name, quantity, lineTotal)
      return row
    }))
    emptyMessage.hidden = summary.lines.length > 0
    lines.hidden = summary.lines.length === 0
    subtotal.textContent = formatCents(summary.subtotalCents)
    tax.textContent = formatCents(summary.taxCents)
    total.textContent = formatCents(summary.totalCents)
    payNow.disabled = summary.count === 0
    failureDismissal = cart.unavailable
    dialogUnavailable.hidden = !cart.unavailable
    close.hidden = !cart.unavailable
  }

  button.addEventListener('click', () => {
    if (cart.unavailable) {
      updateCartIcon()
      ensureCartUnavailableMessage(root)
      return
    }
    renderCartDialog()
    dialog.showModal()
    heading.focus()
  })

  cancel.addEventListener('click', () => {
    if (!cart.save({})) {
      failureDismissal = true
      dialogUnavailable.hidden = false
      close.hidden = false
      failQuantityControls(root, steppers, false)
      updateCartIcon()
      close.focus()
      return
    }
    failureDismissal = false
    dialogUnavailable.hidden = true
    close.hidden = true
    restoreQuantitySteppers(cart, steppers)
    updateCartIcon()
    dialog.close()
  })

  close.addEventListener('click', () => {
    dialog.close()
  })

  dialog.addEventListener('close', () => {
    if (failureDismissal) {
      failureDismissal = false
      ensureCartUnavailableMessage(root).focus()
    } else {
      button.focus()
    }
  })

  return updateCartIcon
}
