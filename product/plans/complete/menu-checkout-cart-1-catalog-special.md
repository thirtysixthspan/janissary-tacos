# Add stable catalog IDs and price El Suplex in the catalog
**Complexity: 4/10** — ~26 added lines, 3 files, 6 requirements (p=5.00)

Source plan: `./product/plans/complete/menu-checkout-cart.md`. This is subplan 1 of 4 and depends on no earlier subplan. Later subplans name it as `menu-checkout-cart-1-catalog-special.md`.

## Goal

Give every regular menu item a stable identity and move El Suplex's name and $7.50 price into the taco catalog, so the cart built by later subplans can key quantities by item and look up current prices instead of trusting saved amounts.

## Requirements

1. Every one of the 18 regular items (10 tacos, 4 drinks, 4 desserts) carries an `id` string field with a stable, unique value, unchanged across reloads and independent of array position.
2. IDs are exactly these short kebab-case slugs of the item name, unique across all 19 cart items: tacos `al-pastor`, `carne-asada`, `carnitas`, `birria`, `pollo-asado`, `baja-fish`, `chipotle-shrimp`, `mushroom-poblano`, `potato-egg`, `black-bean-sweet-potato`; drinks `watermelon-agua-fresca`, `horchata`, `hibiscus-tea`, `mexican-limeade`; desserts `churros`, `caramel-flan`, `tres-leches-cake`, `mango-paleta`; El Suplex `el-suplex`.
3. El Suplex is exported separately from the taco catalog as `special` in `src/tacos.ts`, carrying exactly an `id`, a `name`, and a `price` in the same string format as the regular `price` values, with the price reading $7.50 ("Show El Suplex at $7.50 per taco"), and is not appended to the regular `tacos` array.
4. The special section in `src/main.ts` renders El Suplex's name from `special` in its existing heading and shows the price from `special` followed by "per taco", so the visible text reads "$7.50 per taco"; it does not repeat the name or price as page-only literals.
5. El Suplex at $7.50 costs more than every regular item, whose highest price is $5.50 ("all of them. give the suplex a bigger price than the others").
6. The Prices section of `product/specs/taco-menu.md` states that El Suplex costs $7.50 per taco alongside the other sample prices, without changing any other price stated there.

## Design decisions

- Add the `id` field beside the existing name, price, image and alt fields in `src/tacos.ts` and `src/refreshments.ts` as a literal value on each entry, never computed from array index or derived from the name at runtime, because one record per catalog entry keeps the later cart walk in page order simple (source plan: "Use stable item IDs and store quantities only in one localStorage record. Look up current prices on load.").
- Define `special` after the `tacos` array in `src/tacos.ts` with only `id`, `name` and `price` (price as the string `'$7.50'`, matching the regular price strings) and reuse it in `src/main.ts`, keeping a single source for the special's name and price; its photos and descriptive alternatives stay in the `src/main.ts` special markup and are not duplicated into the catalog entry (source plan: "Define the special alongside the taco catalog in src/tacos.ts and reuse it in src/main.ts.").
- Later cart records key quantities by this `id` and store quantities only, never prices, because prices are looked up from these catalog entries at load time; this subplan stores no quantities itself.
- Keep the catalog in the existing `src/tacos.ts` and `src/refreshments.ts` files and leave all CSS untouched; no touched production file approaches the 200-line limit, so no new module or extraction is planned.

## Preserved behavior

1. Keep the special section at `src/main.ts:38` `<section class="special" aria-labelledby="special-title">` between the banner header and the menu; never move it into the regular grid or below the menu. Pinned by "features El Suplex between the banner and menu" in `src/main.test.ts`.
2. Keep the special photo at `src/main.ts:39` `src="/suplex.webp"` with its alt beginning "Smoked brisket taco" and the masked wrestler at `src/main.ts:48` `src="/luchador.webp"` with its alt beginning "A grinning lucha libre wrestler"; never replace either image source or alternative text. Pinned by "shows the special taco and the masked wrestler with descriptive alternatives" in `src/main.test.ts`.
3. Keep ten distinct regular tacos in `tacos` at `src/tacos.ts:1` `export const tacos = [`; never append the special to that array, so its length stays 10. Pinned by "lists ten distinct named tacos" in `src/tacos.test.ts`.

## Assumptions

1. `src/main.ts:43` `<h3>El Suplex</h3>` hardcodes the special's name inside the section spanning `src/main.ts:38` to `src/main.ts:51`, which currently shows no price.
2. `src/main.ts:11` `<p>Sample prices per ${serving}</p>` labels only the regular menu sections' prices per serving, so the special section has no per-taco price label of its own today.
3. `src/tacos.ts:4` `price: '$4.00'` shows the regular taco entries' string price format, alongside `name`, `image` and `alt` on every entry.
4. `src/refreshments.ts:4` `price: '$3.50'` shows the drinks entries' string price format, alongside `name`, `image` and `alt` on every entry.
5. `src/tacos.ts:40` `price: '$5.50'` on Chipotle Shrimp is the highest regular taco price; every other regular price is $5.00 or less.
6. `src/refreshments.ts:43` `price: '$5.00'` on Tres Leches Cake is the highest drink or dessert price; every other drink or dessert price is $4.50 or less.
7. `product/specs/taco-menu.md:19` `### Prices` heads the section whose text at `product/specs/taco-menu.md:21` lists the sample taco prices ending "$5.50.", and no El Suplex price is stated anywhere in the spec today.

## Existing functionality

1. Extend `tacos` at `src/tacos.ts:1` `export const tacos = [`, whose ten entries already carry name, price, image and alt.
2. Extend `drinks` at `src/refreshments.ts:1` `export const drinks = [`, whose four entries already carry name, price, image and alt.
3. Extend `desserts` at `src/refreshments.ts:28` `export const desserts = [`, whose four entries already carry name, price, image and alt.
4. Keep `menuSection` at `src/main.ts:7` `items: typeof tacos` type-compatible by adding the same `id` field to all three arrays it is called with at `src/main.ts:54` to `src/main.ts:56`; `special` is not passed to `menuSection`.
5. Reuse the special section markup in `src/main.ts:38` `<section class="special"` to `src/main.ts:51` `</section>`, changing only where its heading name comes from and adding the price after that heading inside the text column at `src/main.ts:41`.
6. Reuse the "Prices" section in `product/specs/taco-menu.md:19` `### Prices`, whose price text runs from `product/specs/taco-menu.md:21` through `product/specs/taco-menu.md:23`, for the special price documentation.
7. Follow the neighboring test setups: the catalog assertions in `src/tacos.test.ts:1` `import { expect, it } from 'vitest'` and the module-resetting page setup at `src/main.test.ts:4` `beforeEach` for the rendered-price assertion.

## Implementation steps

1. Add the literal `id` field from requirement 2 to every entry in `src/tacos.ts` and `src/refreshments.ts`, without changing entry order or any existing name, price, image or alt value. Add the exported `special` entry (only `id`, `name` and string `price` at $7.50) after the `tacos` array in `src/tacos.ts`, not inside it. Extend `src/tacos.test.ts`, importing `special`, `drinks` and `desserts` alongside `tacos`, to pin the exact unique IDs across all 19 entries, that `special` is separate from `tacos`, and that its price is numerically higher than every regular price. Build and check with `$janissary/scripts/run.mjs check-diff`, keeping the tree green even though nothing imports `special` yet.
2. In `src/main.ts`, extend the import at `src/main.ts:3` `import { tacos } from './tacos.js'` to also import `special` from the same `./tacos.js` module. Render the special heading from `special.name` and add the price from `special.price` followed by "per taco" immediately after that heading and before the description, matching the name, price, description order of `menuSection` at `src/main.ts:17` to `src/main.ts:19`; leave both images, their alternatives, the description text, all CSS and the section's position unchanged. Extend "features El Suplex between the banner and menu" in `src/main.test.ts` to assert the section shows "$7.50 per taco". Build and check with `$janissary/scripts/run.mjs check-diff`.
3. Add a sentence to the Prices section of `product/specs/taco-menu.md` stating El Suplex costs $7.50 per taco, leaving every other stated price and section unchanged. Build and check with `$janissary/scripts/run.mjs check-diff`.

## UI design

1. The special section keeps its current three-column grid between the banner and the menu; the only visible change is a price line reading "$7.50 per taco" in the middle text column, placed after El Suplex's name heading and before its description.
2. No new controls, sections, layout regions or CSS rules are added by this subplan, so existing photo, description, wrestler and speech-bubble placement is untouched, including the single-column stack at `src/special.css:61` `@media (max-width: 740px)`.

## Tests

- In `src/tacos.test.ts`, assert requirement 2's exact ID list against the ten tacos, four drinks and four desserts by their names, and that all 18 regular IDs plus `special`'s are unique.
- In `src/tacos.test.ts`, assert `special` carries the `el-suplex` ID, the name "El Suplex" and the price string `'$7.50'`, and that it does not appear in `tacos`.
- In `src/tacos.test.ts`, convert the catalog price strings to numbers and assert the special price is higher than every regular catalog price, covering the "bigger price than the others" requirement.
- In `src/main.test.ts`, extend "features El Suplex between the banner and menu" to assert the rendered special section's heading is still "El Suplex" and its text contains "$7.50 per taco", so requirement 4 is pinned in the rendered page rather than only in the catalog.
- Keep `src/main.test.ts` passing in full, in particular "shows the special taco and the masked wrestler with descriptive alternatives", and keep "lists ten distinct named tacos" in `src/tacos.test.ts` passing, which pin the preserved behavior above.
- No automated test is added for the spec prose change; the Prices section edit is verified by reading it in Verification below.

## Out of scope

Cart state, quantities, controls, dialog and storage; any change to regular names, prices, photos or descriptions; any change to the special's photos, alternatives, description text or layout CSS; runtime-derived IDs; adding `image` or `alt` fields to `special`; and any new catalog module.

## Verification

Run `$janissary/scripts/run.mjs check-diff`. In the running page, confirm the special section still sits between the banner and the Tacos section, its heading still reads "El Suplex" with "$7.50 per taco" shown after it and before the description, both special images are unchanged, and the regular menu still lists ten tacos, four drinks and four desserts with their original prices; then read the special section in `src/main.ts` and confirm its name and price come from the imported `special` with no "El Suplex" or "$7.50" literal left there. Read the Prices section of `product/specs/taco-menu.md` (lines 19–23) and confirm it now states El Suplex costs $7.50 per taco while every regular price stated there is unchanged; a missing or wrong amount in that text is the visible failure.
