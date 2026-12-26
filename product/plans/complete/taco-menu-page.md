# Show the taco menu with prices and photos
**Complexity: 4/10** — ~75 added lines across four production files and six requirements (p=5.09)

## Goal

Let visitors compare the ten tacos and their individual prices directly below the JT's banner.

## Requirements

1. Show each of the ten names once in a list below the banner ("body of the page show a list of the different tacos").
2. Show an individual dollar price for each taco ("their prices").
3. Pair each name with its own photo and ingredient description ("their pictures").
4. Keep the names and prices readable on phones and desktops ("show a list").
5. Identify the prices as samples until the truck supplies its prices ("their prices").
6. Replace the starter content with the menu and identify the page as JT's Taco Truck ("body of the page").

## Design decisions

- Add a display price to each existing entry. See assumption 1.
- Use sample prices of $3.50 for Potato & Egg, $4.00 for Al Pastor, Carnitas, Pollo Asado, Mushroom & Poblano and Black Bean & Sweet Potato, $4.50 for Carne Asada, $5.00 for Birria and Baja Fish, and $5.50 for Chipotle Shrimp. See assumption 2.
- Render a single list in the existing page template. Replace the starter links and counter because the menu now fills the page body. See assumption 3.
- Use the banner palette and square photos in two columns on wide screens and one on narrow screens.

## Preserved behavior

1. The truck name and location must remain above the menu. The test "introduces JT's and its South Austin location in the page banner" guards against losing the address.
2. Each taco must retain its own photo. The test "links each taco to a separate public WebP image" guards against missing or repeated photos.
3. Each photo must retain its ingredient description. The test "describes each filling in the alternative text" guards against mismatched descriptions.

## Assumptions

1. The existing catalog in src/tacos.ts:1 "export const tacos" supplies the selection and photos.
2. The issue in product/backlog/issues.md:5 "their prices" supplies no amounts. Prices are provisional US dollars per taco.
3. The starter content in src/main.ts:24 "Get started" occupies the space assigned to the list.

## Existing functionality

1. Reuse the catalog image paths in src/tacos.ts:4 "/tacos/al-pastor.webp" for the menu.
2. Reuse the header and its styles in src/main.ts:8 "truck-banner" for the page introduction.

## Implementation steps

Add prices to src/tacos.ts. Run $janissary/scripts/run.mjs check-diff.

Replace the starter section in src/main.ts with the menu and replace the starter styles in src/style.css. Update the title and remove the starter favicon reference in index.html. Replace the obsolete starter tests in src/main.test.ts with the menu checks. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/taco-menu.md and product/specs/starter-application.md to describe the page, complete the plan and remove the resolved backlog entry. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Under the truck banner, show a Tacos heading and a sample price label. Each row has a square photo, name and price on a cream background. Use two columns on desktop and one on mobile. Let long names wrap and keep the text visible if an image fails. The list has no controls.

## Tests

In src/main.test.ts, verify the ten names and prices in order (1, 2), the photo and alt text for each row (3), and the price label and replacement of starter content (5, 6). Verify the layout in the browser (4).

## Out of scope

Ordering, payment and establishing actual truck prices.

## Verification

Run $janissary/scripts/run.mjs check-diff. Open the page in Janissary's browser at 360 and 1280 pixels. Check the banner, ten photos and prices, including the last item. A missing photo, clipped name, horizontal overflow or price attached to the wrong taco fails the check.
