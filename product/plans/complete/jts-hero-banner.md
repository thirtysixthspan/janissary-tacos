# Add a hero banner for JT's taco truck
**Complexity: 3/10** — ~55 added lines across two production files and four requirements (p=4.46)

## Goal

Help visitors recognize JT's and find the truck in South Austin as soon as the page opens.

## Requirements

1. Show the truck name as the main heading in a top banner ("named `JT's`" and "a banner as a hero on the page").
2. Display the full location in the banner ("1311 S. 1st St. Park in south Austin Texas").
3. Keep the banner readable on narrow and wide screens ("a banner as a hero on the page").
4. Verify that the starter links still open in new tabs when adding the banner above them ("on the page").

## Design decisions

- Use a page header and move the starter heading down one level to give JT's visual priority. See assumption 1.
- Pair cream text on a deep red background with the existing Al Pastor photo. See assumption 2.
- Stack the image below the text on small screens to keep the address readable.

## Preserved behavior

1. The starter heading and counter must remain visible and a click must increment the count. The test "renders the starter page with a working counter" guards against losing the heading or click handler.

## Assumptions

1. The existing page remains below the banner as described in product/specs/starter-application.md:5 "Get started".
2. The menu includes a suitable photo in src/tacos.ts:4 "/tacos/al-pastor.webp".

## Existing functionality

1. Extend the page markup in src/main.ts:7 "#app" with a header before the starter section.
2. Reuse the public image URL in src/tacos.ts:4 "al-pastor.webp" for the banner.

## Implementation steps

Add the header to src/main.ts and style the banner and starter heading in src/style.css. Keep the starter test targeting its heading in src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Extend src/main.test.ts with banner and link checks. Run $janissary/scripts/run.mjs check-diff.

Describe the banner in product/specs/starter-application.md, complete the plan and remove the resolved entry in product/backlog/issues.md. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Place the truck name, taco truck label and two-line location at the top of the page. The photo fills the right side on wide screens and sits below the text on phones. The text remains available if the decorative image fails. The banner has no controls.

## Tests

In src/main.test.ts, verify the banner heading and address on page load (1, 2) and the new-tab targets of the starter links (4). Check the responsive layout manually (3).

## Out of scope

The taco list, prices and ordering.

## Verification

Run $janissary/scripts/run.mjs check-diff. Load the page at 1280 and 360 pixels wide. Expect JT's above the starter content, with the complete address and the photo beside or below it. Check for clipped text or horizontal overflow. Click the counter and expect Count is 1.
