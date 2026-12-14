# Company X Return Management Operations Portal

© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only

Working AI and workflow automation prototype built for the **Return Management Transformation at Company X** Business Process Transformation case study. The portal helps Return Operations scale from 300 to 390 daily return cases within a strict 3 day SLA without expanding headcount.

## Core Capabilities

* **Return Operations Queue:** Sorts active tickets by remaining 72 hour SLA countdown, supports search and filtering across channel, triage tier, and status, and allows live custom return case intake with evidence photo upload.
* **AI Triage and Decision Review:** Combines deterministic policy guardrails (parcel weight checks, shelf life limits, SKU conflict detection, transit insurance flags) with a Multimodal Transformer (`gemini-2.5-flash` or `gpt-4o-mini`) and automatic local policy engine support. Condenses scattered logs into one brief and scores all 5 Return Team decision questions with specialist override governance.
* **Recovery and Claim Operations:** Automates post decision routing across Warehouse Disposition, Logistics and Insurance Claims, Marketplace Seller Disputes (24 hour response timer with auto debit enforcement), and Finance Actions, paired with proactive four milestone customer updates.
* **Operations Analytics and Capacity Forecast:** Interactive volume simulator comparing As Is manual load (195 hrs/day at 390 cases) against transformed automated load (78 hrs/day) inside an 18 specialist ceiling (117 hrs/day), alongside explicit baseline facts and modeled assumptions.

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

---

© 2026 Abdurrahman Khairi | Business Case Study Prototype | Non Commercial Evaluation Use Only
