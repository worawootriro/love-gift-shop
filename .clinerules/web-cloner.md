# Web Cloner Standard Skill (`.clinerules/web-cloner.md`)

## Purpose
Standard operating procedure for exploring a reference web application in a live browser, extracting its UI architecture, visual design tokens, and interactive state logic, and rebuilding an original, production-ready implementation tailored to the target project's domain and real data.

## 1. Live Browser Exploration Protocol
1. **Navigate & Inspect Viewport**:
   - Open the target URL in a real browser across Desktop (`>= 1024px`), Tablet (`768px`), and Mobile (`375px`) viewports.
   - Capture screenshots and check `ConsoleErrors` and network requests (`>= 400`).
2. **Extract Design Tokens & Layout**:
   - Document grid/flex split (e.g., 2-column canvas + control panel), sticky/scroll behavior, color palette (background gradients, hairline borders, ink/accent tokens), typography (display serif vs. sans-serif UI), and responsive breakpoints.
3. **Map Interactive State & Business Logic**:
   - Test every step/tab, filter, slider, stepper, modal, undo/reset action, and final output (share/summary/checkout).
   - Record exact state transitions, edge cases (empty state, max limits, disabled states, confirmation guards), and calculations.

## 2. Adaptation & Domain Alignment
- **Never copy proprietary assets or unrelated business flows verbatim**: Adapt the UX pattern to the target project's real products, prices, languages, and ordering channels.
- **Preserve Existing Tests & Data**: Keep existing domain models, pricing rules, and catalog items intact unless explicitly replaced.

## 3. Implementation Workflow (Planner → Builder TDD → Reviewer → Tester)
1. **Planner**: Write an implementation plan in `Shared/` mapping extracted UI components, CSS tokens, and JS state handlers.
2. **Builder (TDD)**:
   - Write failing tests first (DOM elements, CSS rules, state transitions, pricing/summary logic).
   - Implement HTML, CSS, and JS/3D updates cleanly without duplicating helpers.
   - Run automated tests until 100% pass.
3. **Reviewer**: Audit diff for code quality, accessibility (`aria-*`, keyboard/focus), memory safety (WebGL disposal), and zero leaked secrets.
4. **Tester (Browser QA)**: Serve locally, verify all interactive flows in a real browser with 0 console/network errors, and inspect screenshots.
