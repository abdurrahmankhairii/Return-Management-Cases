# Company X Return Management Operations Portal

© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only

Working AI and workflow automation prototype built for the **Return Management Transformation at Company X** Business Process Transformation case study. The portal helps Return Operations scale from 300 to 390 daily return cases within a strict 3 day SLA without expanding headcount.

## Core Capabilities

* **Return Operations Queue:** Sorts active tickets by remaining 72 hour SLA countdown, supports search and filtering across channel, triage tier, and status, and allows live custom return case intake with evidence photo upload.
* **Case Analysis and Decision:** Combines deterministic policy guardrails (parcel weight checks, shelf life limits, SKU conflict detection, transit insurance flags) with an optional Multimodal Transformer (`gemini-2.5-flash` or `gpt-4o-mini`) and built in `Policy v2.4` execution. Condenses scattered logs into one brief and scores all 5 Return Team decision questions with specialist override governance.
* **Recovery and Claim Operations:** Automates post decision routing across Warehouse Disposition, Logistics and Insurance Claims, Marketplace Seller Disputes (24 hour response timer with auto debit enforcement), and Finance Actions, paired with proactive four milestone customer updates.
* **Operations Analytics and Capacity Forecast:** Interactive volume simulator comparing As Is manual load (195 hrs/day at 390 cases) against transformed automated load (78 hrs/day) inside an 18 specialist ceiling (117 hrs/day), paired with an 8 action interactive chart toolbar (Bar, Stacked, and Line switching, Data Table and CSV export, value labels, Full View modal, and 2x HiDPI watermarked PNG downloads).

## Included Case Scenarios (Seeded Automatically)

* **CASE-A (Promo Smartphone):** Cracked display reported 14 minutes after delivery with active transit insurance. Routes to Tier 2 Fast Track, compiles insurer claim packet, and transfers unit to High Value QC salvage hub.
* **CASE-B (Running Shoes):** White model received while WMS shows black SKU scanned cleanly. Routes to Tier 3 Complex Investigation, flags the contradiction, requests packing CCTV, opens a 24 hour Marketplace Seller dispute, and verifies courier hub cross labeling.
* **CASE-C (Facial Cleanser):** Customer ordered 3 units and claims 1 received. Hub scale confirms 290g vs 780g expected weight. Approves 2 unit partial refund without physical return shipping and schedules internal bin cycle count.
* **CASE-D (Vitamin Supplements):** Delivered with only 3 months of remaining shelf life against a 6 month category policy. Routes to Tier 1 Auto Approve, issues refund, schedules seller auto debit, and routes unit to non resale Return to Seller or disposal.

## Architecture and Stack

* **Frontend (`http://localhost:3010`):** Next.js 15, React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts.
* **Backend (`http://localhost:8010`):** Python 3.11, FastAPI, SQLAlchemy 2, Pydantic v2, HTTPX, Pillow.
* **Database (`localhost:5432`):** PostgreSQL 16 Alpine with 5 normalized tables (`return_cases`, `case_events`, `ai_assessments`, `post_resolution_tasks`, `automation_logs`).
* **Enterprise Equivalence:** Maps directly to Microsoft Power Platform (`Power Apps`, `Power Automate`, `AI Builder / Azure OpenAI`, `Dataverse`) wrapping existing RMS, Case Management, Logistics, and Finance systems.

## Quick Start With Docker

```bash
cp .env.example .env
docker compose up --build -d
```

Open the application at `http://localhost:3010` and interactive API documentation at `http://localhost:8010/docs`.

To enable live cloud Multimodal LLM analysis, populate `GEMINI_API_KEY` or `OPENAI_API_KEY` inside `.env` and restart the backend container:

```bash
docker compose up -d backend
```

## Documentation and Visual Assets in Repository

* `docs/PRD Diagrams/`: 14 high resolution system architecture, feature flow, and database ERD diagrams.
* `docs/Deck Screenshots/`: Live portal captures across all four operational views.
* `DESIGN.md` and `IMPLEMENTATION_PLAN.md`: Visual design system tokens and phased build blueprint.

## Engineering Methodology and AI Collaboration

Abdurrahman Khairi acted as Lead Business Process Transformation Architect, Product Designer, and Systems Engineer on this project. I analyzed the Company X return management case study from first principles, diagnosed the post investigation process leakage across Excel, email, and WhatsApp, designed the three tier triage framework and five question decision playbook across Cases A through D, modeled the team capacity and SLA assumptions, architected the three container Docker stack (PostgreSQL 16, FastAPI, and Next.js 15), directed every UI and visual iteration (including the enterprise internal tool layout, custom transparent brand icon, and interactive chart toolbar), verified live edge cases directly in the browser, and made every final product and shipping decision.

To deliver high velocity within a tight hiring case timeline without sacrificing business rigor or software quality, I worked transparently in partnership with an AI coding agent (**Antigravity**). I piloted the architecture, concepts, specifications, and review cycles while using the agent as a technical collaborator to draft FastAPI, SQLAlchemy, and Next.js implementation code against my specs, build Playwright browser QA and screenshot pipelines, wire client side HiDPI chart PNG export and icon extraction utilities, and track down Docker caching, font loading, and CSS layout edge cases. At runtime, the prototype also supports optional Multimodal Transformer models (`gemini-2.5-flash` or `gpt-4o-mini`) behind deterministic policy checks.

AI did not replace business or engineering judgment. Every architectural and operational trade off was evaluated and decided by me. That includes running deterministic `Policy v2.4` rule checks ahead of optional cloud LLM calls so operations never stall offline, preserving human specialist override governance before post resolution tasks fire, strictly separating verified case facts from explicit modeled assumptions, mapping the open prototype transparently to an optional Microsoft Power Platform enterprise rollout, and documenting honest prototype boundaries rather than overclaiming unbuilt integrations.

---

© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only
