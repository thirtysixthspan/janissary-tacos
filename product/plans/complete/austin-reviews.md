# Add a speech-bubble carousel for Austin reviews
**Complexity: 5/10** — ~160 added lines, six requirements and three automated scenarios (p=4.89)

## Goal

Give visitors a playful way to browse Austin voices and see the truck's rating breakdown below About.

## Requirements

1. Add a Reviews section with the supplied counts of 215 five-star, 24 four-star and one one-star review ("215 5 star reviews, 24 4 star reviews, and one 1 star review").
2. Show twelve distinct, locally flavored sample quotes in speech bubbles ("bubble text from lots of very happy Austinites" and "Keep it weird").
3. Include one one-star complaint about being unable to stop eating the tacos and wanting them outlawed ("he cant stop eating the tacos, they should be outlawed").
4. Let visitors move forward and backward through the quotes, wrapping at both ends ("carosel").
5. Keep the quotes readable on phones and wide screens ("bubble text").
6. Identify the invented quotes as samples ("Generate a Reviews section").

## Design decisions

- Present the supplied counts and their total of 240 separately from the twelve sample quotes. See assumption 1.
- Write short original quotes with fictional names and Austin references, including the joke as the final sample. See assumption 1.
- Use manual navigation with native buttons and an announced position so readers set their own pace.
- Render three colorful speech bubbles on wide screens and one on phones. See assumption 2.

## Preserved behavior

1. The About section must still provide the park address and directions. The test "gives the park address and directions to the park coordinates" catches a broken destination.
2. The menu must retain all ten prices. The test "lists each taco with its individual price below the banner" catches lost or displaced menu items.

## Assumptions

1. The request at product/backlog/issues.md:7 "Generate a Reviews section" supplies totals and a joke without verbatim customer quotes.
2. The existing page uses a mobile breakpoint at src/style.css:100 "max-width: 740px".

## Existing functionality

1. Append to the page template after src/main.ts:49 "</section>".
2. Reuse the section spacing and headings from src/style.css:77 "padding" and src/style.css:80 "h2".

## Implementation steps

Create src/reviews.ts with sample quotes, section markup and a setupReviews function. Render the section from src/main.ts and style the bubbles and controls in src/reviews.css. Run $janissary/scripts/run.mjs check-diff.

Add tests for the totals, quotes and navigation in src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/starter-application.md, complete the plan and remove the resolved entry in product/backlog/issues.md. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Place Reviews below About. Show the rating summary above a row of speech bubbles with stars and names. Use an ochre background, rounded pastel bubbles and dark text. Previous and next buttons advance one quote per click or keyboard activation. Keep focus on the chosen button, announce the new position and wrap at the ends. On narrow screens show one bubble and let the text wrap. The carousel has no automatic motion.

## Tests

In src/main.test.ts, verify the counts and sample label (1, 6), traverse all twelve distinct quotes and check the lone one-star joke (2, 3), and check navigation in both directions across the ends (4). Check the layout in the browser (5).

## Out of scope

Review submissions, external feeds and live rating updates.

## Verification

Run $janissary/scripts/run.mjs check-diff. In Janissary's browser, scroll past About at 360 and 1280 pixels. Expect one and three readable bubbles respectively. Use Tab and Enter to reach the one-star review with Previous, then Next to return to the first. Check for clipped text, horizontal overflow, a lost focus indicator or incorrect counts.
