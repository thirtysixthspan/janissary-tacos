# Add a truck photo, location map and hours below the menu
**Complexity: 4/10** — ~79 added lines across two production files and seven requirements (p=4.97)

## Goal

Help visitors recognize JT's and plan a visit to the food park in South Austin.

## Requirements

1. Place an About section after the menu ("add an About section below the Menu section").
2. Show a friendly image of the truck in the park ("image of the food truck on location").
3. Show a labeled street map with the park marked ("map of the food truck location").
4. Display the park name and address alongside the map ("location").
5. Show operating days and times with a sample label pending confirmation ("hours of operation").
6. Provide directions to the park from the location section ("map of the food truck location").
7. Keep the details legible on narrow screens ("includes the map, location, and hours of operation").

## Design decisions

- Use a warm, realistic illustration of a red and cream truck under the trees with outdoor seating. See assumption 1.
- Draw a local street diagram with the park marked on South 1st between West Gibson and West Elizabeth. Link to directions at the park coordinates. See assumption 2.
- Use sample hours of 11 am to 9 pm Tuesday through Sunday and closed Monday. See assumption 3.
- Use two columns for the truck and visit details, stacking them on phones.

## Preserved behavior

1. The banner must keep its name and location. The test "introduces JT's and its South Austin location in the page banner" catches missing address text.
2. The menu must retain its ten names and prices. The test "lists each taco with its individual price below the banner" catches a missing row or price.
3. The ingredients must remain under their prices. The test "shows the filling and toppings below each taco price" catches missing descriptions.

## Assumptions

1. The truck identity and setting come from src/main.ts:8 "JT's" and src/main.ts:9 "1311 S. 1st St. Park". The project has no truck photo.
2. The location in product/specs/starter-application.md:5 "1311 S. 1st St. Park" matches the park's [directions](https://www.1311south1stpark.com/) at 30.2507445, -97.754281. Street references come from [OpenStreetMap](https://www.openstreetmap.org/#map=17/30.25074/-97.75428).
3. The entry in product/backlog/issues.md:7 "hours of operation" supplies no schedule. The times are examples in Austin local time.

## Existing functionality

1. Extend the page template after the menu in src/main.ts:27 "</ul>".
2. Reuse the banner colors from src/style.css:25 "#a42618" and the responsive layout in src/style.css:99 "max-width: 740px".
3. Use the local image convention from src/main.ts:11 "/tacos/al-pastor.webp".

## Implementation steps

Create the truck illustration at public/jts-truck.webp and a labeled street diagram at public/park-map.png. Run $janissary/scripts/run.mjs check-diff.

Add the About section in src/main.ts and responsive styling in src/style.css. Include the park address, hours, directions and image descriptions. Run $janissary/scripts/run.mjs check-diff.

Test the section in src/main.test.ts. Run $janissary/scripts/run.mjs check-diff.

Update product/specs/starter-application.md, complete the plan and remove the resolved entry in product/backlog/issues.md. Run $janissary/scripts/run.mjs check-diff.

## UI design

1. Follow the menu with a warm cream and red About section. Place the truck image next to the address and sample hours with the map nearby. Stack the content on smaller screens. Keep the address visible if a visual fails. Provide a keyboard-accessible directions link and descriptive image alternatives.

## Tests

In src/main.test.ts, check the section's position and image descriptions (1–3), the address and directions destination (4, 6), and the labeled schedule including the closed day (5). Verify the layout in the browser (7).

## Out of scope

Live opening status, route calculation and the reviews carousel.

## Verification

Run $janissary/scripts/run.mjs check-diff. Scroll past the final taco in Janissary's browser at 360 and 1280 pixels. Check the truck image, pin, street names, address and hours. Tab to the directions link and check its destination. Missing visuals, clipped text, horizontal overflow or an incorrect destination fail the check.
