# Frontend browser tests

Put Playwright specs under `test/e2e/<module>/`, such as `test/e2e/auth/login.spec.js` or `test/e2e/cart/cart.spec.js`. Keep shared fixtures in `test/e2e/fixtures/` when they are needed.

Playwright starts the Vite development server on `http://127.0.0.1:5173`. Future specs can use relative URLs with `page.goto('/')`.

When tests are added, run `npm run test:e2e` for headless Chromium or `npm run test:e2e:ui` for the interactive runner.

No test specs have been added yet.
