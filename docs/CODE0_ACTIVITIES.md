# Code0 Usage Guide & Activity Log Template

> **Important honesty note:** Frigga Cloud Labs requires you to genuinely use the **Code0 VS Code extension** (`frigga.code0`) during development and to be able to independently explain every component of your submission.  
> Because this codebase was scaffolded with AI assistance outside VS Code, the entries below are **not fabricated**. Before submitting your GitHub link, open this project in VS Code with Code0 installed, run 3–5 real development/review activities using Code0, verify every suggestion yourself, commit your improvements, and replace the bracketed placeholders below (and in `README.md`) with your real experience.

## Setup

1. Install **Code0** from the VS Code Marketplace:  
   https://marketplace.visualstudio.com/items?itemName=frigga.code0
2. Open the `opspulse-mern` folder in VS Code.
3. Run the app locally (`npm run dev:demo` and `npm run dev:client` in two terminals) and run `npm test` to establish your baseline.

---

## Suggested Real Activities to Perform with Code0

### Activity 1: Code Review & Security Audit of Express Middleware
- **Files to open with Code0:** `server/src/app.js`, `server/src/middleware/auth.js`, `server/src/middleware/errorHandler.js`
- **What to do with Code0:** Ask Code0 to review the authentication middleware, CORS configuration, rate limiting, and error handler for edge cases or security issues.
- **How Code0 helped:** `[Replace with what Code0 flagged or suggested]`
- **What I independently verified:** `[e.g., Verified JWT expiry returns 401, confirmed passwordHash is never returned in JSON, ran npm test]`
- **Final outcome:** `[e.g., Applied X change / confirmed Y behavior]`

### Activity 2: Add a New Feature — CSV Export or Status Filter Shortcut
- **Files to open with Code0:** `client/src/pages/IncidentsPage.jsx`, `server/src/controllers/incidentController.js`
- **What to do with Code0:** Use Code0 to add a feature such as exporting filtered incidents to CSV (with formula-injection escaping) or adding a "Quick Resolve" button with confirmation.
- **How Code0 helped:** `[Replace with how Code0 generated or refactored the feature]`
- **What I independently verified:** `[e.g., Tested with empty filters, special characters in titles, and checked downloaded CSV in spreadsheet]`
- **Final outcome:** `[Describe what changed and the commit SHA]`

### Activity 3: MongoDB Query & Index Optimization
- **Files to open with Code0:** `server/src/models/Incident.js`, `server/src/controllers/dashboardController.js`
- **What to do with Code0:** Ask Code0 to review the Mongoose schemas, indexes, and the MTTR aggregation logic in `getDashboardSummary`.
- **How Code0 helped:** `[Replace with Code0's recommendations]`
- **What I independently verified:** `[e.g., Checked how resolvedAt null values and zero-resolved-incidents edge cases are handled]`
- **Final outcome:** `[Describe any index/query improvements made]`

### Activity 4: Expand Automated Integration Tests
- **Files to open with Code0:** `server/tests/api.test.js`
- **What to do with Code0:** Ask Code0 to propose missing edge-case tests (e.g., pagination bounds, invalid status enum, unauthorized cross-route checks, unlinking deleted runbooks from incidents).
- **How Code0 helped:** `[Replace with which test cases Code0 drafted]`
- **What I independently verified:** `[e.g., Ran npm test and intentionally broke one assertion or verified status codes]`
- **Final outcome:** `[Report final passing test count]`

### Activity 5: Frontend UX Polish / Accessibility Check
- **Files to open with Code0:** `client/src/components/Modal.jsx`, `client/src/pages/IncidentDetailPage.jsx`
- **What to do with Code0:** Use Code0 to review keyboard accessibility, form validation feedback, responsive mobile layout, and error states.
- **How Code0 helped:** `[Replace with what Code0 suggested]`
- **What I independently verified:** `[e.g., Tested Escape key closing modals, mobile viewport drawer, empty/error states in browser]`
- **Final outcome:** `[Describe UI improvements completed]`
