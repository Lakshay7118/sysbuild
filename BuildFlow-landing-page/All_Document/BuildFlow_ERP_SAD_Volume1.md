# BuildFlow ERP — Software Architecture Document (SAD)
## Volume 1: Product & Business Architecture

| | |
|---|---|
| **Document Type** | Software Architecture Document — Volume 1 |
| **Project** | BuildFlow ERP (AI-Powered Construction ERP Platform) |
| **Client** | Apex Infinity Construction (Sydney Branch) |
| **Version** | 1.0 |
| **Status** | Living document — update as decisions change |
| **Audience** | You (Full-Stack Lead), MERN Developer, AI Developer |

> **How to use this document:** This is the single source of truth for the project. When you or a teammate are unsure "why does this work this way" or "where does this belong," check here first before Slack-messaging each other. Update it when a decision changes — a stale architecture doc is worse than none.

---

## Table of Contents
1. Product Vision
2. Business Requirements
3. User Personas
4. Construction Workflow
5. Module Dependency Map
6. Complete User Journey
7. SaaS Flow
8. Subscription Flow
9. Company Lifecycle
10. System Architecture (C4 Model)
11. Key Sequence Diagrams
12. Database Entity Relationship Diagram (ERD)
13. Deployment Diagram
14. Architecture Decision Records (ADRs)
15. API Contract Standards
16. Core Database Schemas
17. Folder Structure
18. Coding Standards & Naming Conventions
19. Team Responsibilities (RACI)
20. Implementation Roadmap

---

## 1. Product Vision

**Vision Statement:**
BuildFlow ERP replaces the fragmented toolset construction companies currently rely on — Excel sheets, paper site registers, WhatsApp coordination, and disconnected point-solutions — with a single, modular, cloud-based platform that manages a construction project's entire lifecycle: from lead acquisition, through planning, procurement, execution, and workforce management, to financial close and client handover.

**Product Principles (decide these now, refer back when scope-creep tempts you):**
1. **Modular over monolithic** — every module (CRM, BOQ, Procurement, etc.) should be able to function, and be tested, independently. This is what lets 3 people build in parallel.
2. **Data model first, UI second** — the schema is the contract between backend and frontend. Get it right before building screens.
3. **Web-first, not app-first** — one responsive codebase serves desktop and mobile browser use; no native app.
4. **AI as an assistive layer, not a dependency** — the ERP must function fully if the AI service is down. AI Copilot enhances; it never gates core workflows.
5. **RBAC is foundational, not bolted on** — every module's API must check permissions at the route level, from day one, not retrofitted later.

**What "done" looks like for v1:** A construction company can run one project end-to-end inside BuildFlow — capture a lead, plan the project (BOQ/estimation), procure materials, track site progress (DPR), manage workforce attendance, track budget, and hand the project over to the client — without leaving the platform.

---

## 2. Business Requirements

| ID | Requirement | Priority |
|---|---|---|
| BR-01 | System must support multiple companies (future multi-tenant), multiple projects per company, multiple users per project | Must |
| BR-02 | Role-Based Access Control configurable at Company / Department / Project / User level | Must |
| BR-03 | Every core business object (Project, BOQ, PO, Invoice) must have a full audit trail (who changed what, when) | Must |
| BR-04 | System must work acceptably on mobile browsers for site-based roles (Site Engineer, Safety Officer) | Must |
| BR-05 | Reports must be exportable (PDF/Excel) from any data table | Should |
| BR-06 | AI Copilot must answer questions using only the querying user's permitted data scope (no cross-project data leakage) | Must |
| BR-07 | System must support offline-tolerant data entry for site staff with poor connectivity (queue-and-sync) | Could (Phase 2) |
| BR-08 | Third-party integrations (Tally, SAP, payment gateways) must be built as isolated adapters that don't block core release | Should |

*(This list is a starting reference — expand it as you and the client clarify edge cases. Each BR should be traceable to at least one module in Section 5.)*

---

## 3. User Personas

| Role | Primary Goal | Key Frustration Today | Primary Device |
|---|---|---|---|
| Super Admin | Oversee all companies/projects, manage system config | No visibility across scattered tools | Desktop |
| Company Admin | Run the business — see all projects, approve high-level spend | Manually consolidating reports from Excel/WhatsApp | Desktop |
| Project Manager | Deliver project on time/budget | Chasing site updates via WhatsApp, stale BOQ numbers | Desktop + Mobile |
| Site Engineer | Log daily progress, request materials | Paper registers, delayed material requests | Mobile (browser) |
| Planning Engineer | Build accurate BOQ/estimation | Version confusion across Excel sheets | Desktop |
| Procurement Manager | Get the right material at the right price on time | No vendor comparison history in one place | Desktop |
| Store Manager | Track stock accurately across sites | Manual stock registers, no real-time visibility | Desktop + Mobile |
| Finance Team | Accurate budget vs. actual, timely billing | Reconciling site expenses manually | Desktop |
| HR Team | Track attendance, process payroll | Manual attendance sheets, payroll errors | Desktop |
| Safety Officer | Log and prevent incidents | Paper-based incident reports, no trend visibility | Mobile (browser) |
| QA/QC Engineer | Ensure quality checkpoints are met | Disconnected checklists | Mobile (browser) |
| Contractors | See assigned work, submit progress | No visibility into what's expected/paid | Mobile (browser) / Portal |
| Vendors | Submit quotes, track PO/payment status | No status visibility, phone-call chasing | Web Portal |
| Clients | See project status, approve/pay invoices | No transparency into project progress | Web Portal |
| Employees | Mark attendance, apply leave | Manual processes, HR back-and-forth | Mobile (browser) |

---

## 4. Construction Workflow (End-to-End Process the ERP Models)

```
Lead Captured (CRM)
   → Client Onboarded
      → Project Created
         → BOQ & Estimation Built
            → Tender Issued (optional) → Vendor Bids Compared
               → Project Plan Finalized (budget locked)
                  → Procurement Begins (POs raised against BOQ)
                     → Materials Received → Inventory Updated
                        → Site Execution Begins
                           → Daily Progress Reports Logged
                           → Labour/Attendance Tracked
                           → Quality Checks Performed
                           → Safety Incidents Logged (if any)
                        → Budget vs Actual Tracked Continuously
                     → Client Billing Raised (linked to progress %)
                  → Contractor Billing Processed
               → Project Milestones Reached
            → QA/QC Final Sign-off
         → Handover Documentation Prepared
      → Client Handover Completed
   → Project Closed / Archived
```

This chain is your **module dependency backbone** — Section 5 formalizes it as a dependency graph.

---

## 5. Module Dependency Map

```mermaid
graph TD
    Auth[Auth & RBAC] --> CRM[CRM: Lead/Client]
    Auth --> ProjectMgmt[Project Management]
    CRM --> ProjectMgmt
    ProjectMgmt --> BOQ[BOQ & Estimation]
    BOQ --> Tender[Tender Management]
    BOQ --> Procurement[Procurement: Vendor/PO]
    Procurement --> Inventory[Inventory & Materials]
    ProjectMgmt --> Workforce[Workforce: Employee/Attendance]
    ProjectMgmt --> SiteOps[Site Ops: DPR/Site Diary]
    Inventory --> SiteOps
    Workforce --> SiteOps
    SiteOps --> Safety[Safety & Incidents]
    SiteOps --> QAQC[QA/QC]
    BOQ --> Finance[Finance: Budget/Billing]
    Procurement --> Finance
    Workforce --> Finance
    SiteOps --> Finance
    Finance --> Handover[Handover Management]
    QAQC --> Handover
    SiteOps --> AICopilot[AI Copilot & Insights]
    Finance --> AICopilot
    ProjectMgmt --> Dashboards[Role Dashboards]
    Finance --> Dashboards
    SiteOps --> Dashboards
```

**Reading this:** nothing can be built before Auth/RBAC. Project Management is the next hard dependency — almost every module hangs off a `projectId`. This is why Section 20 (roadmap) puts Auth + Project Management in Sprint 1, Days 1–5, before any teammate touches "their" modules.

---

## 6. Complete User Journey (Example: Project Manager, most complex persona)

```mermaid
sequenceDiagram
    actor PM as Project Manager
    participant App as BuildFlow Web App
    participant DB as Database

    PM->>App: Log in
    App->>DB: Verify credentials + role
    DB-->>App: PM role + permissions
    App-->>PM: PM Dashboard (active projects, pending approvals)

    PM->>App: Create new project
    App->>DB: Save project record
    PM->>App: Build BOQ line items
    App->>DB: Save BOQ
    PM->>App: Approve procurement request from Site Engineer
    App->>DB: Update PO status
    PM->>App: Review daily DPR + AI-generated summary
    App->>DB: Fetch DPR + AI summary
    DB-->>App: DPR data + summary
    App-->>PM: Progress overview
    PM->>App: Check budget vs actual
    App-->>PM: Budget dashboard (flagged if AI risk detected)
    PM->>App: Approve client billing milestone
    App->>DB: Trigger invoice generation
    PM->>App: Mark handover checklist complete
    App->>DB: Update project status to Closed
```

Repeat this exercise (lighter-weight) for Site Engineer and Finance Team — those three journeys touch ~80% of your modules and are the best test scripts you'll have during QA.

---

## 7. SaaS Flow

Even though multi-tenant billing is Phase 2, design the data model so it's not painful to retrofit:

```mermaid
graph LR
    A[Company signs up] --> B[Company record created]
    B --> C[Super Admin creates Company Admin account]
    C --> D[Company Admin sets up departments/projects]
    D --> E[Company Admin invites users, assigns roles]
    E --> F[Users operate within Company's data scope]
    F --> G[All queries scoped by companyId at DB layer]
```

**Key architectural rule:** every collection that isn't global (User, Role definitions) must carry a `companyId` field from day one — even while you only have one client. Retrofitting tenant scoping onto an existing schema is far more painful than including it upfront.

---

## 8. Subscription Flow (Phase 2 scaffold — design-aware, not built yet)

```mermaid
graph TD
    A[Company Admin views plans] --> B[Selects plan: Starter/Pro/Enterprise]
    B --> C[Payment gateway checkout]
    C --> D{Payment success?}
    D -->|Yes| E[Subscription activated, feature flags set]
    D -->|No| F[Retry / support prompt]
    E --> G[Usage tracked against plan limits]
    G --> H{Renewal date reached?}
    H -->|Auto-renew on| I[Charge card, extend subscription]
    H -->|Auto-renew off| J[Notify admin, grace period, then downgrade/suspend]
```

Not building this now — but note it in the schema as `Company.subscriptionPlan`, `Company.subscriptionStatus` fields reserved for later.

---

## 9. Company Lifecycle

```
Onboarding → Active Use → Growth (more projects/users) → Renewal/Upgrade → (eventually) Offboarding/Data Export
```

| Stage | System Behavior |
|---|---|
| Onboarding | Company + Company Admin created, default roles seeded, guided setup for first project |
| Active Use | Normal operation across all modules |
| Growth | More users/projects added; permission structure must scale without re-work |
| Renewal | (Phase 2) subscription check, usage review |
| Offboarding | Data export capability (client owns their data — GDPR/data-portability good practice even if not legally mandated in your jurisdiction) |

---

## 10. System Architecture (C4 Model)

### C4 Level 1 — System Context

```mermaid
graph TD
    User[Users: PM, Site Engineer, Finance, etc.] -->|HTTPS| WebApp[BuildFlow ERP Web App]
    WebApp -->|REST API| Backend[BuildFlow Backend API]
    Backend -->|Query/Write| DB[(MongoDB Atlas)]
    Backend -->|REST| AIService[AI Copilot Service]
    AIService -->|API Call| LLM[LLM Provider API]
    Backend -->|SMTP| Email[Email Service]
    Backend -.->|Phase 2| SAP[SAP/Tally/Payment Gateway]
```

### C4 Level 2 — Container Diagram

```mermaid
graph TD
    subgraph Client Browser
        SPA[React SPA]
    end
    subgraph Server Infra
        API[Node/Express API Server]
        AISvc[AI Microservice]
    end
    subgraph Data Layer
        Mongo[(MongoDB Atlas)]
        Storage[Cloud File Storage - documents/photos]
    end

    SPA -->|HTTPS/JSON| API
    API -->|Internal REST| AISvc
    API --> Mongo
    API --> Storage
    AISvc --> Mongo
    AISvc -->|API Key| LLM[External LLM API]
```

**Why this shape:** the AI service is a separate container specifically so your AI dev never blocks on your backend deploys, and vice versa — they communicate over a defined internal REST contract (Section 15).

---

## 11. Key Sequence Diagrams

### 11.1 Authentication & RBAC Check

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React App
    participant BE as Backend API
    participant DB as MongoDB

    U->>FE: Enter credentials
    FE->>BE: POST /api/auth/login
    BE->>DB: Find user, verify password hash
    DB-->>BE: User + role
    BE-->>FE: JWT token (includes role + companyId)
    FE->>FE: Store token (memory, not localStorage for sensitive apps)
    FE->>BE: GET /api/projects (Authorization: Bearer token)
    BE->>BE: Middleware verifies JWT + checks role permission for route
    BE->>DB: Query scoped by companyId + permission
    DB-->>BE: Data
    BE-->>FE: Response
```

### 11.2 Purchase Order Approval Flow

```mermaid
sequenceDiagram
    actor SE as Site Engineer
    actor PM as Procurement Manager
    actor FN as Finance
    participant BE as Backend

    SE->>BE: Submit Purchase Requisition
    BE->>PM: Notification: new requisition
    PM->>BE: Review + convert to PO / reject
    BE->>FN: Notification: PO pending budget check
    FN->>BE: Approve (within budget) / flag over-budget
    BE->>PM: PO approved
    BE->>SE: Notification: PO approved, ETA logged
```

### 11.3 DPR Submission with AI Summary

```mermaid
sequenceDiagram
    actor SE as Site Engineer
    participant BE as Backend
    participant AI as AI Service

    SE->>BE: Submit DPR (notes, photos, labour count)
    BE->>AI: POST /ai/summarize-dpr (raw DPR data)
    AI->>AI: Generate structured summary
    AI-->>BE: Summary + flags (e.g., "behind schedule")
    BE->>BE: Save DPR + AI summary together
    BE-->>SE: Confirmation
    BE->>PM: Notification: new DPR + AI summary available
```

---

## 12. Database Entity Relationship Diagram (Core Entities)

```mermaid
erDiagram
    COMPANY ||--o{ USER : employs
    COMPANY ||--o{ PROJECT : owns
    USER ||--o{ PROJECT : "assigned to"
    ROLE ||--o{ USER : "has role"
    PROJECT ||--o{ BOQ_ITEM : contains
    PROJECT ||--o{ PURCHASE_ORDER : has
    PROJECT ||--o{ DPR : logs
    PROJECT ||--o{ BUDGET : tracks
    VENDOR ||--o{ PURCHASE_ORDER : fulfills
    PURCHASE_ORDER ||--o{ INVENTORY_TRANSACTION : generates
    EMPLOYEE ||--o{ ATTENDANCE : records
    PROJECT ||--o{ EMPLOYEE : "staffed by"
    DPR ||--o| AI_SUMMARY : "summarized by"
    PROJECT ||--o{ INVOICE : bills

    COMPANY {
        ObjectId _id
        string name
        string subscriptionPlan
        string subscriptionStatus
    }
    USER {
        ObjectId _id
        ObjectId companyId
        string name
        string email
        string passwordHash
        ObjectId roleId
    }
    PROJECT {
        ObjectId _id
        ObjectId companyId
        string name
        string status
        number budgetTotal
    }
    BOQ_ITEM {
        ObjectId _id
        ObjectId projectId
        string description
        number quantity
        number rate
    }
    PURCHASE_ORDER {
        ObjectId _id
        ObjectId projectId
        ObjectId vendorId
        string status
        number totalAmount
    }
    DPR {
        ObjectId _id
        ObjectId projectId
        date reportDate
        string notes
        ObjectId submittedBy
    }
```

---

## 13. Deployment Diagram

```mermaid
graph TD
    subgraph "Users"
        Browser[Desktop / Mobile Browser]
    end
    subgraph "Hosting - PaaS (e.g. Render/Railway)"
        FEHost[Static Hosting: React Build]
        BEHost[Node API Service]
        AIHost[AI Microservice]
    end
    subgraph "Managed Cloud Services"
        Atlas[(MongoDB Atlas)]
        Bucket[Cloud Storage Bucket]
        SMTP[Email Provider]
        LLMAPI[LLM Provider]
    end

    Browser -->|HTTPS| FEHost
    Browser -->|HTTPS API calls| BEHost
    BEHost --> Atlas
    BEHost --> Bucket
    BEHost --> SMTP
    BEHost -->|Internal API| AIHost
    AIHost --> Atlas
    AIHost --> LLMAPI
```

**Environments to set up:** `development` (local), `staging` (shared testing, optional if time-constrained), `production`. At minimum, have dev + prod — don't skip having *a* staging step before pushing to prod once client data is real.

---

## 14. Architecture Decision Records (ADRs)

### ADR-001: Database — MongoDB over PostgreSQL
- **Decision:** MongoDB (via Mongoose)
- **Why:** Team's existing skillset is MERN; document model fits variable module schemas (e.g., BOQ line items, DPR notes) without heavy migration overhead during fast iteration; free-tier Atlas removes infra setup time.
- **Trade-off accepted:** Weaker native support for complex relational reporting (e.g., multi-join financial reports) — mitigate with careful schema design (embed vs. reference) and, if needed, a reporting-focused read model later.

### ADR-002: Frontend — React (Vite) over Next.js
- **Decision:** React + Vite, client-side rendered SPA
- **Why:** No SEO requirement (internal business tool, not public marketing site); Vite gives faster dev iteration than Next.js's SSR overhead for this use case.
- **Revisit if:** client portal needs to be public-facing/SEO-indexed later — Next.js would be reconsidered then.

### ADR-003: No Native Mobile App
- **Decision:** Single responsive web app; no React Native build
- **Why:** Saves ~2 weeks of dev + app store review cycles; all required mobile features (GPS, camera/file upload) are achievable via browser APIs.
- **Revisit if:** offline-first requirement (BR-07) becomes a hard must — that typically pushes toward a PWA or native app with local storage sync.

### ADR-004: AI Service as Separate Microservice
- **Decision:** AI Copilot/summarization runs as its own Node (or Python) service, not embedded in the main API
- **Why:** Decouples AI dev's release cycle from backend releases; keeps LLM API keys/secrets isolated; allows swapping LLM providers without touching core app code.

### ADR-005: Authentication — JWT, Stateless
- **Decision:** JWT-based auth, no server-side session store
- **Why:** Simpler horizontal scaling later (Phase 2 multi-tenant growth); standard fit for SPA + REST API architecture.
- **Trade-off accepted:** Token revocation before expiry requires extra handling (e.g., short expiry + refresh tokens) — implement refresh tokens once basic auth is stable, don't over-engineer on Day 2.

### ADR-006: Hosting — PaaS (Render/Railway) over Raw Cloud/Kubernetes
- **Decision:** Deploy to a PaaS, not self-managed Kubernetes
- **Why:** 3-person team has no dedicated DevOps time; PaaS gives git-push deployment, managed SSL, and easy environment variables.
- **Revisit if:** scaling needs (multi-tenant, high traffic) outgrow PaaS limits — migrate to managed Kubernetes or similar at that point, not before.

*(Add new ADRs as you make more decisions — keep the format: Decision / Why / Trade-off / Revisit condition.)*

---

## 15. API Contract Standards

**Base URL pattern:** `/api/{module}/{resource}`

**Response envelope (all endpoints, no exceptions):**
```json
// Success
{
  "success": true,
  "data": { },
  "message": "optional human-readable message"
}

// Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Project name is required"
  }
}
```

**Standard HTTP status usage:**
| Code | Meaning |
|---|---|
| 200 | Success (GET, PUT) |
| 201 | Created (POST) |
| 400 | Validation error |
| 401 | Not authenticated |
| 403 | Authenticated but not permitted (RBAC failure) |
| 404 | Resource not found |
| 500 | Server error |

**Example — Project resource:**
```
GET    /api/projects           → list (scoped to user's company/permissions)
GET    /api/projects/:id       → single project detail
POST   /api/projects           → create
PUT    /api/projects/:id       → update
DELETE /api/projects/:id       → soft-delete (set status: 'Archived', never hard-delete business records)
```

**Auth header (every protected request):**
```
Authorization: Bearer <JWT>
```

**Internal API contract — Backend ↔ AI Service:**
```
POST /ai/summarize-dpr
Body: { "projectId": "...", "notes": "...", "labourCount": 24, "photos": ["url1", "url2"] }
Response: { "success": true, "data": { "summary": "...", "flags": ["behind_schedule"] } }

POST /ai/copilot-query
Body: { "companyId": "...", "userId": "...", "question": "What's the budget status on Site A?" }
Response: { "success": true, "data": { "answer": "..." } }
```
This is the exact contract your AI dev builds against and you (backend) call into — agree on field names before either of you writes code.

---

## 16. Core Database Schemas (Mongoose)

```javascript
// models/Company.js
const companySchema = new Schema({
  name: { type: String, required: true },
  subscriptionPlan: { type: String, default: 'trial' },
  subscriptionStatus: { type: String, default: 'active' }
}, { timestamps: true });

// models/User.js
const userSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  roleId: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// models/Role.js
const roleSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true }, // e.g. 'Project Manager'
  permissions: [{
    module: String,       // e.g. 'projects'
    actions: [String]     // e.g. ['create','read','update','delete','approve']
  }]
}, { timestamps: true });

// models/Project.js
const projectSchema = new Schema({
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true },
  status: { type: String, enum: ['Planning','Active','OnHold','Completed','Archived'], default: 'Planning' },
  budgetTotal: { type: Number, default: 0 },
  startDate: Date,
  endDate: Date
}, { timestamps: true });

// models/BoqItem.js
const boqItemSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  description: { type: String, required: true },
  unit: String,
  quantity: Number,
  rate: Number,
  amount: Number // computed: quantity * rate, store for reporting speed
}, { timestamps: true });

// models/PurchaseOrder.js
const purchaseOrderSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true },
  items: [{ description: String, quantity: Number, rate: Number }],
  status: { type: String, enum: ['Draft','PendingApproval','Approved','Rejected','Fulfilled'], default: 'Draft' },
  totalAmount: Number,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// models/Dpr.js
const dprSchema = new Schema({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  reportDate: { type: Date, required: true },
  notes: String,
  labourCount: Number,
  photos: [String], // storage URLs
  submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  aiSummary: String,
  aiFlags: [String]
}, { timestamps: true });
```

Use this as the seed — every other module (Vendor, Employee, Attendance, Invoice, etc.) follows the same pattern: `companyId`/`projectId` scoping, `timestamps: true`, and an `enum` status field wherever workflow state matters.

---

## 17. Folder Structure

```
buildflow-erp/
├── client/                      # React frontend
│   ├── src/
│   │   ├── components/          # Reusable UI (Button, Table, FormInput, Modal)
│   │   ├── modules/             # One folder per business module
│   │   │   ├── projects/
│   │   │   ├── crm/
│   │   │   ├── procurement/
│   │   │   ├── inventory/
│   │   │   ├── workforce/
│   │   │   ├── siteops/
│   │   │   └── finance/
│   │   ├── pages/                # Route-level pages composing module components
│   │   ├── context/               # Auth context, permission context
│   │   ├── api/                   # axios instance + per-module API call functions
│   │   └── App.jsx
│   └── package.json
│
├── server/                       # Node/Express backend
│   ├── models/                   # Mongoose schemas
│   ├── routes/                   # One file per resource
│   ├── controllers/              # Business logic, separate from route definitions
│   ├── middleware/               # auth.js (JWT verify), rbac.js (permission check)
│   ├── services/                 # Reusable logic (e.g., invoice number generator)
│   ├── config/                   # db.js (Mongo connection)
│   └── index.js
│
├── ai-service/                    # AI microservice (independent deploy)
│   ├── routes/
│   ├── prompts/                   # Prompt templates, versioned
│   ├── services/                  # LLM client wrapper
│   └── index.js
│
├── docs/                          # This SAD + future volumes live here
└── README.md
```

---

## 18. Coding Standards & Naming Conventions

| Item | Convention | Example |
|---|---|---|
| DB collections | Singular, PascalCase model name | `Project`, `PurchaseOrder` |
| API routes | Plural, kebab/lowercase | `/api/purchase-orders` |
| React components | PascalCase | `ProjectList.jsx`, `BoqForm.jsx` |
| React hooks | camelCase, `use` prefix | `useAuth.js`, `useProjects.js` |
| Branches | `feature/`, `fix/`, `chore/` + short description | `feature/boq-line-items` |
| Commits | Conventional style | `feat: add BOQ line item CRUD`, `fix: PO approval permission check` |
| Env variables | UPPER_SNAKE_CASE | `MONGO_URI`, `JWT_SECRET` |
| Status enums | PascalCase string values | `'PendingApproval'`, not `'pending_approval'` |

**Non-negotiable rules:**
- Every API route that isn't `/auth/login` or `/auth/register` must pass through the auth + RBAC middleware. No exceptions, no "I'll add permissions later."
- No business logic inside route files — routes call controllers, controllers hold logic. Keeps code testable and keeps merge conflicts smaller.
- Every list-type API response must support pagination (`?page=1&limit=20`) even if the frontend doesn't use it yet — retrofitting pagination onto a "return everything" endpoint after there's real data is painful.

---

## 19. Team Responsibilities (RACI)

| Area | You (Lead) | MERN Dev | AI Dev |
|---|---|---|---|
| DB schema design | **R/A** | C | C |
| Auth/RBAC | **R/A** | I | I |
| Core module backend (Project, BOQ, Procurement, Finance) | **R/A** | I | — |
| Operational module backend + all frontend (CRM, Inventory, Workforce, Site Ops) | C | **R/A** | — |
| AI Copilot, summarization, risk flags | I | I | **R/A** |
| Deployment/infra | **R/A** | I | C |
| Code review (merge gate) | **R/A** (all merges) | — | — |
| Integration/API contract negotiation | **R** | **R** | **R** |

*(R = Responsible/does the work, A = Accountable/final say, C = Consulted, I = Informed)*

---

## 20. Implementation Roadmap

This document is the reference; execution detail (day-by-day / sprint-by-sprint tasks, module-to-screen mapping) lives in the two companion documents already produced for this project:
- `BuildFlow_ERP_20Day_Execution_Plan.md` — Sprint 1 / MVP core
- `BuildFlow_ERP_Complete_Build_Plan.md` — full module/screen breakdown across all sprints

**Suggested sequence for actually starting to build, using this SAD:**
1. Read Sections 10–13 (architecture diagrams) as a team before writing code — make sure all three of you have the same mental model.
2. Implement Section 16 schemas for Company/User/Role/Project first (matches Sprint 1, Days 1–3 in the execution plan).
3. Build Auth + RBAC middleware per Section 11.1's sequence diagram.
4. From there, follow the execution plan's day-by-day table — this SAD is what you come back to when a design question comes up mid-sprint, not something you re-read start to finish every day.

---

*End of Volume 1. Suggested next volumes as the project matures: Volume 2 — Technical Deep Dive per Module (detailed field-level specs), Volume 3 — Testing & QA Strategy, Volume 4 — Deployment & Operations Runbook.*
