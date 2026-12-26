# Add parking, seating and payment details to About
**Complexity: 2/10** — six added lines, one production file and three requirements (p=3.53)

## Goal

Help visitors plan where to park, where to eat and how to pay at JT's.

## Requirements

1. Identify parking at the park ("parking").
2. Describe the shared outdoor seating ("outdoor seating").
3. Show sample payment methods and ask visitors to confirm them with JT's ("accepted payment methods").

## Design decisions

- Put the park amenities under the address and the sample payment methods under the hours. See assumption 1.
- Use cash and credit cards as examples with a confirmation note. See assumption 2.

## Preserved behavior

1. Keep the address and directions link. The test "gives the park address and directions to the park coordinates" catches a displaced destination.
2. Keep the sample schedule. The test "labels the sample hours and shows the closed day" catches a missing day or label.

## Assumptions

1. The park in src/main.ts:56 "1311 S. 1st St. Park" has [outdoor seating](https://www.1311south1stpark.com/) and [parking](https://maps.roadtrippers.com/us/austin-tx/food-drink/1311-south-1st-park-ira-and-bevs).
2. The request in product/backlog/issues.md:5 "accepted payment methods" gives no truck-specific list. The park directory lists credit cards for the venue.

## Existing functionality

1. Use the existing About columns at src/main.ts:45 "visit" and their responsive layout in src/style.css:151 ".visit".

## Implementation steps

Extend the two About columns in src/main.ts with payment information and park amenities. Run $janissary/scripts/run.mjs check-diff.

Add the visitor information test in src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/starter-application.md, complete the plan and remove the resolved issue. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Use the existing yellow headings and cream body text on the red About panel. The two columns stack on narrow screens. The details are always visible without interaction.

## Tests

In src/main.test.ts, check the park's parking and outdoor seating text and the sample payment methods with confirmation guidance (1–3).

## Out of scope

Payment processing and parking reservations.

## Verification

Run $janissary/scripts/run.mjs check-diff. Scroll to About in Janissary's browser at 360 and 1280 pixels. Confirm parking, shared outdoor seating and the payment note are readable, with no clipped text or horizontal overflow.
