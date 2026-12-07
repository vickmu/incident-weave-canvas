# Multiple canvases and standalone component views

## What changes
- Add a shared workspace with two realistic incident canvases, canvas switching, creation, renaming, and independent cards/links for each canvas.
- Keep the existing collaborative canvas as the home page, with clear canvas tabs and an open-full-view action on every card.
- Add a standalone route for every component type (Jira, checkout token, correlation ID, PagerDuty, graph, FPTI, code, and comparison). Each route has a record picker, type-specific full-size controls and visualizations, and navigation back to its canvas.
- Give every standalone view its own text/voice AI chat, automatically referencing the current record and using the active incident as context.
- Add route metadata and routing/state tests, then verify canvas switching, record navigation, card controls, and chat in the running app.

## Technical approach
- Add a React workspace provider in the root route so canvases and edits survive client-side navigation without introducing a backend.
- Extend the demo-data module with canvas models and a second incident dataset.
- Generalize the existing chat panel with per-view labels, default agent, incident context, and initial references.
- Add `/views/$kind` with optional `?card=` selection and validated component kinds; reuse existing demo records and update the same workspace state from either view.
