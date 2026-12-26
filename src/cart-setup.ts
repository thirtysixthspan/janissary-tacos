import './cart.css'
import { createCart, type CartCatalogEntry } from './cart.js'
import {
  attachQuantityStepperHandlers,
  collectQuantitySteppers,
  failQuantityControls,
  restoreQuantitySteppers,
} from './cart-controls.js'

export function setupCart(
  root: HTMLElement,
  special: CartCatalogEntry,
  tacos: readonly CartCatalogEntry[],
  drinks: readonly CartCatalogEntry[],
  desserts: readonly CartCatalogEntry[],
) {
  const cart = createCart([special, ...tacos, ...drinks, ...desserts])
  const steppers = collectQuantitySteppers(root)
  restoreQuantitySteppers(cart, steppers)
  if (cart.unavailable) {
    failQuantityControls(root, steppers, false)
    return
  }
  attachQuantityStepperHandlers(cart, root, steppers)
}
