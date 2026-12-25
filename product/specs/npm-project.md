# npm Project

### Package

The repository is an npm project named `janissary-tacos`. Running `npm install` from the repository root installs the tools needed to run, build, and check the application.

### Publishing

The package is private. npm refuses to publish it to the registry.

### Running the application

`npm run dev` serves the application for development and updates the open page when the source changes. `npm run build` type checks the source and writes a production build, and stops without building when type checking fails. `npm run preview` serves the production build.

### Checking the source

`npm test` runs the automated tests once. `npm run lint` checks the source against the lint rules. `npm run typecheck` checks types without building.
