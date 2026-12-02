# Frontend unit tests

Put Vitest specs under `test/unit/<module>/`, such as `test/unit/auth/login.test.jsx` or `test/unit/cart/cartStore.test.js`. Use `.jsx` for component tests and `.js` for plain JavaScript modules.

React component tests can use `@testing-library/react` and the matchers from `@testing-library/jest-dom`. Import `test`, `expect`, and `vi` from `vitest` in each spec.

When specs are added, run `npm run test:unit` for a single run or `npm run test:unit:watch` during development.

No unit specs have been added yet.
