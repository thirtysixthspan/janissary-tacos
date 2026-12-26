# Taco Menu

### Selection

The menu offers Al Pastor, Carne Asada, Carnitas, Birria, Pollo Asado, Baja Fish, Chipotle Shrimp, Mushroom & Poblano, Potato & Egg, and Black Bean & Sweet Potato.

### Today's Special

El Suplex features smoked brisket, salsa roja, queso fresco, salsa verde and cilantro on a toasted corn tortilla. It appears above the three regular menu sections.

### Drinks and desserts

Drinks include Watermelon Agua Fresca, Horchata, Hibiscus Tea and Mexican Limeade. Desserts include Churros, Caramel Flan, Tres Leches Cake and Mango Paleta.

### Menu layout

The menu has three sections in order, Tacos, Drinks and Desserts. Each item shows its name, photo and price with a description below the price. Each section has one column on narrow screens and two on wider screens.

### Prices

The menu labels the amounts as sample prices per taco in US dollars. Potato & Egg costs $3.50. Al Pastor, Carnitas, Pollo Asado, Mushroom & Poblano and Black Bean & Sweet Potato cost $4.00 each. Carne Asada costs $4.50. Birria and Baja Fish cost $5.00 each. Chipotle Shrimp costs $5.50. El Suplex costs $7.50 per taco.

Sample drink prices are $3.50 each for Watermelon Agua Fresca and Horchata and $3.00 each for Hibiscus Tea and Mexican Limeade. Sample dessert prices per serving are $4.00 for Churros, $4.50 for Caramel Flan, $5.00 for Tres Leches Cake and $3.00 for Mango Paleta.

### Quantities

Every menu item, including El Suplex, shows a quantity control below its description with a decrease button, a visible count and an increase button. Quantities run from 0 to 10: the count stays visible at both limits, decrease is disabled at zero and increase is disabled at ten, and reaching a limit leaves focus on the other button of the same quantity control. Changing a quantity saves it immediately, and a quantity of zero removes the item from the saved selections while its control remains at zero. On load, saved quantities are restored at current prices, while unknown or invalid saved entries start at zero. If saved selections cannot be read or changed, every quantity control is disabled, the counts keep their last successfully saved values (zero when the failure happens on load, before any saved quantities are read), no focus moves on a load failure, and the page shows “Cart unavailable. Please call ahead to order.” at the top of the menu while the rest of the page stays usable.

### Checkout

A cart icon stays fixed at the top right of the page, docked to the screen edge within the safe area, with a visible count of the total selected items including duplicates and zero when the cart is empty. Its accessible name is “Checkout cart, 1 item” when exactly one item is selected and “Checkout cart, [count] items” otherwise. Activating the icon opens a modal checkout dialog headed “Checkout cart” listing each selected item’s name, quantity and line total, followed by the Subtotal, Sample tax (8.25%) and Total. An empty cart shows “Your cart is empty.” with $0.00 amounts, an enabled Cancel button and a disabled Pay now button. Pay now is enabled for a nonempty cart and does nothing when activated. Cancel clears every quantity and the saved selections and closes the dialog, while Escape closes the dialog with all selections intact so shopping can continue. If the cart cannot be used, the fixed icon is replaced by “Cart unavailable. Please call ahead to order.” on the page; inside an open dialog that message appears with a Close button, a failed Cancel keeps the dialog open and changes nothing, and Close or Escape dismisses the dialog to the page message without losing the last saved selections.

### Cart summary

Each selected item appears once in the cart summary, and its quantity is counted once toward the item count and totals. An item whose price cannot be read is not counted in the cart, and the cart is unavailable. The cart's quantities and unavailable status are read from the cart, and quantities change only by saving a replacement. A saved replacement containing an unknown item or an invalid quantity is rejected whole, leaving the stored record and current quantities unchanged even when a valid entry comes first. A candidate that is not a record is likewise rejected whole, leaving the stored record and current quantities unchanged.

### Product photos

Each item has its own square photo. Taco photos show the filling and toppings in a corn tortilla. The alternative text describes the ingredients visible in the photo.
