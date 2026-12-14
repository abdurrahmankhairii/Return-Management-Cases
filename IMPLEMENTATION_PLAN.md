# Implementation Plan: Return Management Transformation at Company X

> **Role:** Business Process Transformation (BPT) Architect & AI Automation Engineer
> **Deliverables:** (1) Dockerized AI & Automation Prototype (Option B Stack) + (2) 10-Slide Transformation Deck (10-Minute Presentation)
> **Agentic Memory:** `.agent/skills/project-memory/MEMORY.md`

---

## 1. Executive Overview & Business Ground Truth

Company X is a major retail and marketplace platform where **65% of order volume** comes from marketplace sellers. Its Return Team handles **~300 return cases/day** under a strict **3-day (72-hour) SLA**, with **~20% (~60 cases/day)** currently breaching SLA. Return volume is projected to grow **+30% (~390 cases/day) within 6 months** with **no significant headcount increase**.

### Root Operational Gap
Company X already runs a core **Return Management System (RMS)** integrated with Case Management, Logistics, and Finance. However, the RMS stops at investigation logging and decision recording. Everything after investigation (warehouse movement coordination, product recovery tracking, logistics/insurance claims, seller disputes, financial reconciliation) leaks into **Excel trackers, email threads, and WhatsApp groups**. Agents lose hours re-reading chronological histories whenever tickets reopen, chasing manual replies, and applying inconsistent judgment across recurring cases.

### 4 Mandatory Sample Cases Handled End-to-End
- **Case A (Smartphone):** Weekend promo smartphone arrived with cracked screen; customer uploaded photos immediately. -> *Tier 2 Fast Track (Insurance / Logistics Claim + Salvage/Subrogation Recovery)*
- **Case B (Running Shoes):** Ordered black running shoes, received white pair of different model; WMS shows correct SKU scanned at packing. -> *Tier 3 Complex Investigation (Conflict Detection + CCTV/Courier Audit + Seller Dispute Timer)*
- **Case C (Facial Cleanser):** Ordered 3 units, claims only 1 received; uploaded package photo + short text. -> *Tier 2 Fast Track (Courier/WMS Weight Cross-Check + Partial Refund/Reship)*
- **Case D (Vitamin Supplements):** Expiry date only a few months away; customer filed complaint/return. -> *Tier 1 Auto-Approve (Shelf-Life Policy Check + Seller Auto-Debit + Non-Resale Routing)*

---

## 2. Skill-Driven Quality System (Anti-Slop & Agentic Memory)

All project skills live under `.agent/skills/` and are auto-discovered by Antigravity. Every execution phase enforces specific skills to prevent AI code slop, templated UI, buzzword copy, and context drift:

| Skill Folder | Origin | Mandatory Role During Execution |
| :--- | :--- | :--- |
| `project-memory` | Custom | Persistent project state (`MEMORY.md`). Read at phase start; updated at phase completion to save tokens across sessions. |
| `bpt-return-transformation` | Custom | Enforces PDF ground truth, explicit assumptions, 5 Return Team decision questions, Case A-D matrix, To-Be SOPs, and 10-slide limits. |
| `frontend-taste` | `Leonxlnx/taste-skill` | High-craft frontend architecture, typography, visual spacing, and realistic enterprise product UI standards. |
| `antislop` + `antislop-ui` + `antislop-layoutmobile` | `miqdadbadjuber/anti-slop` | Eliminates generic AI dashboard tropes (neon gradients, fake KPI padding, decorative cards, misaligned grids). |
| `antislop-code` | `miqdadbadjuber/anti-slop` | Keeps code comments clean and purposeful (zero banner dividers, zero comments restating obvious lines). |
| `humanized-writing` + `antislop-copywriting` | Custom + `anti-slop` | CleverHumanizer structural cadence across UI microcopy, AI draft replies, documentation, PRD, and slides. Varied sentence lengths, zero AI vocabulary or sentence templates, and zero dashes or hyphens in prose. |

---

## 3. Target System Architecture (Option B + Docker)

We build **one unified Return Operations Command Center** containing both AI/automation solutions so the 3.5-minute live demo flows seamlessly in one browser tab with zero context switching.

```text
[ Presenter Browser: http://localhost:3000 ]
                      |
                      v
+-------------------------------------------------------------------+
| Container 1: frontend (Next.js + TypeScript + Tailwind + Recharts)|
|  1. Return Queue & Intake (Cases A-D + SLA Badges + New Case)     |
|  2. AI Triage & Case Summarizer (Human-in-the-Loop Workbench)     |
|  3. Post-Resolution & Recovery Hub (Warehouse / Claims / Sellers) |
|  4. Live SLA & +30% Capacity Impact Dashboard                     |
+-------------------------------------------------------------------+
                      |  REST API (Docker internal network)
                      v
+-------------------------------------------------------------------+
| Container 2: backend (Python FastAPI + Pydantic + SQLAlchemy)     |
|  - Multimodal AI Service (Gemini 2.5 Flash / OpenAI / Mock Mode)  |
|  - 3-Tier Policy & 5-Question Decision Rule Engine                |
|  - Post-Resolution Event & SLA Automation Engine                  |
|  - Simulated Outbound Channels (Warehouse, Logistics, Seller, CS) |
+-------------------------------------------------------------------+
                      |  SQLAlchemy / AsyncPG
                      v
+-------------------------------------------------------------------+
| Container 3: db (PostgreSQL 16 Alpine)                            |
|  - Tables: return_cases, case_events, ai_assessments,             |
|            post_resolution_tasks, automation_logs                 |
|  - Auto-seeded on boot with Cases A-D + 1-click Reset Demo button |
+-------------------------------------------------------------------+
```

### Dual AI Mode (Zero-Risk Live Demo Failover)
- **Live Mode (`AI_MODE=live`):** Calls `GEMINI_API_KEY` (or `OPENAI_API_KEY`) to inspect complaint text, chronological ticket threads, WMS/logistics logs, and local evidence images in real time.
- **Deterministic Fallback Mode (`AI_MODE=mock` or auto-fallback on timeout/missing key):** Executes policy rule checks and returns realistic, domain-accurate structured assessments for Cases A-D so the live interview demo never breaks due to Wi-Fi or API quota issues.

---

## 4. Phased Implementation Plan

### Phase 0: Workspace Hygiene, Skills & Memory Foundation [DONE]
- **Goal:** Establish clean repo hygiene, install anti-slop and frontend craft skills, lock visual tokens + watermark standards, and create English project memory and domain runbooks.
- **Deliverables:**
  - `.gitignore` configured for Node/Next.js, Python/FastAPI, Docker volumes, `.env`, and local uploads.
  - `.agent/skills/` populated with 10 clean, root-discoverable skills (`bpt-return-transformation`, `project-memory`, `frontend-taste`, and the `antislop` suite), all aligned with `DESIGN.md` and the non-commercial watermark mandate.
  - `DESIGN.md` defining the Blibli-inspired light-blue (`#0095DA`) minimalist design tokens and watermark placement rules.
  - `AGENTS.md` root routing rules and this `IMPLEMENTATION_PLAN.md`.

### Phase 1: Docker Foundation, Database Schema & Case A-D Dataset
- **Active Skills:** `project-memory`, `bpt-return-transformation`, `antislop-code`
- **Tasks:**
  1. Create `docker-compose.yml`, `.env.example`, `backend/Dockerfile`, and `frontend/Dockerfile` with startup healthchecks (`db` -> `backend` -> `frontend`).
  2. Define 5 SQLAlchemy models in PostgreSQL: `return_cases`, `case_events`, `ai_assessments`, `post_resolution_tasks`, and `automation_logs`.
  3. Create realistic local evidence image assets in `sample-assets/` for Cases A, B, C, and D.
  4. Build an idempotent database seeder (`backend/app/seed.py`) loading Cases A-D with authentic messy chronological histories (5 to 8 events each), WMS scan logs, courier weight/delivery logs, and realistic SLA countdown timers, plus `POST /api/demo/reset`.
- **Verification:** `docker compose up --build` starts cleanly; `GET /api/cases` returns Cases A-D with full operational metadata.

### Phase 2: Solution 1 Backend (AI Triage, Case Summarizer & 5-Question Decision Engine)
- **Active Skills:** `bpt-return-transformation`, `antislop-code`, `antislop-copywriting`
- **Tasks:**
  1. Define strict Pydantic response schemas guaranteeing every AI run outputs:
     - Executive 1-screen case summary (replaces manual chronological re-reading).
     - Detected facts vs data contradictions (e.g., Case B WMS scan vs customer photo; Case C parcel weight vs 3-unit theoretical weight).
     - Triage Tier (`Tier 1 Auto-Approve`, `Tier 2 AI-Assisted Fast Track`, `Tier 3 Complex Investigation`).
     - Explicit structured verdicts for all **5 Return Team questions** + confidence score.
     - Natural, policy-aligned draft messages for the customer and seller (following `antislop-copywriting` rules).
  2. Implement `POST /api/cases/{id}/analyze` with multimodal Gemini/OpenAI integration + automatic fallback mode.
  3. Implement `POST /api/cases` so presenters can optionally create or upload a custom test ticket live.
- **Verification:** Running `POST /api/cases/{id}/analyze` across Cases A, B, C, and D yields accurate, schema-valid verdicts in both live and fallback modes.

### Phase 3: Solution 2 Backend (Automated Post-Resolution & Recovery Engine)
- **Active Skills:** `bpt-return-transformation`, `antislop-code`, `antislop-copywriting`
- **Tasks:**
  1. Implement `POST /api/cases/{id}/approve` (Human-in-the-Loop confirmation with optional agent override) that automatically dispatches downstream tasks without Excel, email, or WhatsApp:
     - **Warehouse Task:** Pre-approved zone transfer, QC check, and disposition (`Restock`, `Salvage/Subrogation`, `Return-to-Seller`, or `Dispose`).
     - **Claim / Dispute Task:** Auto-bundled evidence packet for Logistics/Insurance (Case A) or Marketplace Seller Dispute with a 24-hour response timer (Case B, Case D).
     - **Finance Trigger:** Refund approval / seller auto-debit / financial recovery ledger entry.
     - **Proactive Customer Notification:** Logged status update answering customer visibility pain points.
  2. Implement `POST /api/automation/simulate-time` (+24h fast-forward button) to trigger live SLA reminders, supervisor escalations, and seller default rulings during the presentation.
  3. Implement `GET /api/metrics/impact` computing live SLA compliance, active touch-time reduction, and +30% volume capacity headroom against the explicit baseline assumptions.
- **Verification:** Approving Case A, B, C, or D creates structured tasks in `post_resolution_tasks` and audit entries in `automation_logs`; `+24h` simulation triggers escalation logs cleanly.

### Phase 4: Frontend Return Operations Command Center (Next.js)
- **Active Skills:** `frontend-taste`, `antislop`, `antislop-ui`, `antislop-layoutmobile`, `antislop-copywriting`, `antislop-code`
- **Design Direction (`DESIGN.md`):** Blibli-inspired light-blue minimalist theme (`#0095DA` primary, `#007AB8` hover, `#EBF7FD` soft sky surfaces, `#F8FAFC` canvas, `#FFFFFF` cards). Elegant, interactive, and 100% functional (zero dead buttons or fake tabs).
- **Mandatory Watermark:** Persistent bottom footer + subtle top header badge rendered across all routes and tabs:
  `© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only`
- **Tasks:**
  1. Implement the `:root` design tokens from `DESIGN.md` with clean geometric sans-serif typography, tabular numerals for SLA timers/IDR values, subtle hairline borders, and smooth 150ms interactive transitions.
  2. Build 4 fully interactive views wired to live FastAPI + PostgreSQL APIs:
     - **Queue View:** Filterable return queue highlighting Cases A-D, live 72-hour SLA countdowns, marketplace vs retail badges, triage tier pills, and a working **Create Custom Case** intake modal.
     - **Investigation Workbench (Solution 1):** Split-screen layout pairing evidence photos, WMS/logistics records, and collapsible raw history on the left with the AI 1-screen summary, 5-question verdict grid, conflict highlights, editable draft replies, agent override controls, and **Approve & Trigger Workflow** action on the right.
     - **Post-Resolution & Recovery Hub (Solution 2):** Unified interactive task board across Warehouse, Logistics/Insurance, Seller Disputes, and Finance (with live status updates), paired with the real-time **Automation Execution Log** and **Simulate +24h SLA Tick** control.
     - **Capacity & KPI Impact View:** Interactive Recharts visualizations comparing As-Is vs To-Be handling time, SLA breach projection at 390 cases/day, interactive volume slider, and explicit assumptions drawer.
  3. Add header controls for **AI Mode Badge** (`Live API` / `Fallback`), **Evaluation Prototype Watermark Pill**, and **Reset Demo Data**.
- **Verification:** Pass `frontend-taste`, `antislop-ui`, and `DESIGN.md` checks across desktop viewports (1440x900, 1280x720) with zero console errors, zero non-functional controls, and verified watermark visibility on every view.

### Phase 5: End-to-End Docker Verification & Demo Hardening
- **Active Skills:** `project-memory`, `antislop-pixel`
- **Tasks:**
  1. Run clean rebuild (`docker compose down -v && docker compose up --build`).
  2. Walk through the exact 2 min 45 sec live demo click-path across Cases D -> B -> A -> C.
  3. Verify `Reset Demo Data`, `+24h SLA Tick`, and network-off fallback behavior.
  4. Update `.agent/skills/project-memory/MEMORY.md` with verified URLs, commands, and demo instructions.

### Phase 6: 10-Slide Transformation Deck & 10-Minute Presentation Script
- **Active Skills:** `bpt-return-transformation`, `antislop`, `antislop-copywriting`, `antislop-human`
- **Tasks:**
  1. Produce the 10-slide deck following `references/deck-and-demo-playbook.md` and `DESIGN.md` (Blibli light-blue `#0095DA` minimalist theme), embedding screenshots of the working prototype and exact capacity/KPI math.
  2. Place the mandatory non commercial watermark (`© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only`) in the footer of every slide (Slides 1 through 10).
  3. Write a tight 10-minute speaker script (with exact minute markers and Q&A defense sheet for common hiring manager questions on Power Platform migration, seller resistance, AI accuracy, and financial assumptions).
  4. Final anti-slop pass: verify <= 10 slides, watermark present on every slide, zero em dashes, zero buzzwords, and every assumption labeled clearly.

---

## 5. Quick Start Commands (Target State After Phase 1-4)

```bash
# 1. Copy environment template and optionally add GEMINI_API_KEY
cp .env.example .env

# 2. Launch PostgreSQL, FastAPI backend, and Next.js frontend in one command
docker compose up --build

# 3. Open the workbench
# Frontend: http://localhost:3000
# API Docs: http://localhost:8000/docs
```
