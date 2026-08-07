# Greenroom QA - Blackbox Testing

Automated blackbox testing suite for Greenroom application using Playwright.

## Setup

```bash
npm install
```

## Running Tests

```bash
npx playwright test
```

### To run a specific test file

```bash
npx playwright test tests/file_name.ts
```

## Project Structure

- `tests/` - Test specifications organized by test plans
- `pages/` - Page Object Model classes
- `support/` - Helper utilities and support functions
- `test-results/` - Test execution results and artifacts
