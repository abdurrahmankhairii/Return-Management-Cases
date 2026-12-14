# DESIGN.md - Company X Return Operations Workbench

> Authoritative design direction consumed by `frontend-taste`, `antislop-ui`, `antislop-layoutmobile`, and `bpt-return-transformation`.

## 1. Visual Direction

- **Theme:** Light-mode minimalist enterprise workbench inspired by Blibli's signature sky/light blue (`#0095DA`).
- **Tone:** Crisp, calm, elegant, interactive, and 100% functional. No dark neon dashboards, no blue-to-purple AI gradients, no decorative filler cards, and no non-functional mock buttons.
- **Layout Rhythm:** Clean whitespace, subtle 1px hairline borders, gentle shadows only for elevated panels/modals, predictable alignment, and smooth micro-interactions (150ms-200ms hover/state transitions).

## 2. CSS Design Tokens (`:root`)

```css
:root {
  /* Brand Palette (Blibli-Inspired Light Blue) */
  --brand-primary: #0095DA;
  --brand-primary-hover: #007AB8;
  --brand-primary-active: #006499;
  --brand-sky-soft: #EBF7FD;
  --brand-sky-muted: #D5EFFB;
  --brand-sky-border: #BAE6FD;

  /* Neutral Surfaces */
  --bg-canvas: #F8FAFC;
  --bg-surface: #FFFFFF;
  --bg-subtle: #F1F5F9;
  --border-default: #E2E8F0;
  --border-strong: #CBD5E1;

  /* Typography Ink */
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #64748B;
  --text-inverse: #FFFFFF;

  /* Semantic Operational Status */
  --status-success-bg: #ECFDF5;
  --status-success-text: #047857;
  --status-warning-bg: #FFFBEB;
  --status-warning-text: #B45309;
  --status-danger-bg: #FEF2F2;
  --status-danger-text: #B91C1C;
  --status-info-bg: #EBF7FD;
  --status-info-text: #0369A1;

  /* Geometry & Motion */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
  --shadow-sm: 0 2px 8px rgba(0, 149, 218, 0.08);
  --transition-fast: 150ms cubic-bezier(0.2, 0, 0, 1);
}
```

## 3. Interaction & Full-Functionality Standard

- **Interactive Feedback:** Every clickable row, tab, tier filter, evidence thumbnail, and action CTA must provide clear hover/focus states, loading states, and immediate visual confirmation (toast or inline status change).
- **Zero Dead Controls:** Every button, filter, case intake modal, AI triage trigger, override toggle, task status switch, `+24h SLA Tick` simulator, and `Reset Demo Data` control must connect to real FastAPI + PostgreSQL state.
- **Typography:** Clean geometric sans-serif (`Plus Jakarta Sans` or `Inter`) paired with tabular numerals (`font-variant-numeric: tabular-nums`) for SLA countdowns, IDR currency values, parcel weights, and KPI percentages.

## 4. Mandatory Non Commercial Watermark Specification

Every user facing deliverable (web UI, presentation slides, PRD pages, exported reports, and generated evidence mockups) must display the exact non commercial attribution below:

`© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only`

### Placement Rules
- **Web App UI:**
  1. Persistent subtle global footer bar anchored at the bottom of the application layout across all tabs and routes.
  2. Compact non-intrusive pill badge in the top utility header (`Evaluation Prototype | © 2026 Abdurrahman Khairi`) so every screenshot captures clear ownership.
- **10-Slide Transformation Deck:** Placed cleanly in the bottom-left/bottom-center footer of every slide (Slides 1 through 10) at 8-9pt muted slate (`#64748B`).
- **Generated Evidence Assets & Documents:** Subtle bottom caption or corner stamp inside sample mockups and exported artifacts.
