# BuildFlow ERP Project Overview

## 1. Project Summary

BuildFlow ERP is a multi-tenant SaaS ERP platform for construction, project management, procurement, HR, finance, documents, site operations, and company administration.

The system has three main parts:

- `BuildFlow-landing-page`: public website for enquiries, free trials, subscription discovery, demos, and company signup.
- `buildFlow-ERP-panel`: authenticated ERP dashboard used by super admins, company admins, HR users, finance users, project teams, and staff.
- `backend`: Express + Prisma API that manages authentication, tenant isolation, business modules, Cloudinary document uploads, subscriptions, and super-admin controls.

The core idea is simple: a company signs up or sends an enquiry, the super admin reviews and approves the company, then company users log into the ERP panel. Every request is scoped by JWT tenant context so one company cannot see another company's data.

## 2. User Roles

### Super Admin

The super admin controls the whole SaaS platform.

Main responsibilities:

- View enquiries and signup requests.
- Approve or reject companies.
- Manage tenant companies.
- Activate or suspend company licenses.
- View billing, subscriptions, payment logs, failed payments, invoices, refunds, and Razorpay webhooks.
- Manage website CMS content.
- Seed or create company admin credentials.

### Company Admin

The company admin manages one company or organization.

Main responsibilities:

- Open the company ERP panel.
- Manage users, roles, departments, staff, documents, projects, finance, procurement, HR, and site operations.
- Create dynamic roles based on company requirements.
- Assign users/staff to roles.
- Work only inside their own tenant/company data.

### HR / Staff Users

HR users manage employees, attendance, departments, payroll, loans, advances, and bank ledgers.

Staff users can be created from HR onboarding and can log in through the ERP login page if a login account is created for them.

## 3. Login And Authentication Flow

Users can log in from:

- Landing page handoff.
- ERP panel login page at `/login`.

Flow:

1. User enters email and password.
2. Backend validates credentials.
3. Backend returns JWT access token and refresh token.
4. JWT contains user identity, role, and active tenant/company id.
5. ERP panel stores the session and sets auth cookies.
6. Next.js middleware forwards `Authorization` and `x-tenant-id` headers to API routes.
7. Backend resolves tenant from JWT and checks tenant membership.
8. All protected requests are filtered by tenant id.

This keeps company data isolated in a SaaS model.

## 4. Company Approval Flow

1. Visitor submits enquiry or signup from the landing page.
2. Request appears in the super-admin panel.
3. Super admin approves the company.
4. System creates or activates the tenant company.
5. Company admin credentials are generated or seeded.
6. Company admin receives login credentials.
7. Company admin logs in from `/login`.
8. Company admin is redirected to their company dashboard, for example `/{orgSlug}`.

For demos, seeded companies can be created directly using:

```powershell
cd backend
npm.cmd run seed:demo-tenants
```

## 5. SaaS Tenant Isolation

Every organization is stored as a separate tenant record.

Important isolation rules:

- Tenant id is attached to JWT after login.
- Non-super-admin users cannot choose another tenant manually.
- Backend middleware resolves tenant from JWT first.
- Backend verifies that the user has an active membership in that tenant.
- Module queries include `tenantId`.
- Company users, HR staff, projects, documents, payroll, finance records, procurement records, and site records are scoped by tenant.
- Super admin APIs are protected separately and require super-admin access.

Result: one company cannot fetch users, files, payroll, projects, or records from another company.

## 6. Main ERP Modules

### Dashboard

The dashboard gives a company-level project overview.

It shows:

- Project status and completion.
- Financial spend.
- BOQ valuation.
- Task delivery.
- Procured PO value.
- On-site labor.
- Site issues.
- Project financial comparison.
- Project milestones.
- AI Copilot panel.

### CRM

CRM manages sales and customer pipeline.

Sections:

- CRM dashboard.
- Leads.
- Clients.
- Quotations.
- Meetings.
- Follow-ups.
- Sales pipeline.

Leads can be tracked, updated, and converted into later business/project flows.

### Projects

Projects module handles construction project execution.

Sections:

- All Projects.
- Project creation.
- Estimation.
- BOQ.
- Tender.
- Timeline.
- Milestones.

Flow:

1. Company creates a project.
2. Project estimation and budget are prepared.
3. BOQ items are added and approved.
4. Planning tasks and milestones are created.
5. Procurement and site operations link back to the project.
6. Dashboard shows progress, cost, issues, and delivery status.

### Procurement

Procurement manages material and vendor flow.

Sections:

- Dashboard.
- Purchase Requests.
- Purchase Orders.
- GRN.
- 3-Way Match.
- Vendor Bills.
- Vendors.
- Returns.
- Inventory.
- Warehouse.

Flow:

1. Site/project team raises purchase request.
2. Admin/authorized user approves request.
3. Purchase order is created.
4. Goods receipt is recorded.
5. Vendor bill is matched with PO and GRN.
6. Inventory and finance records are updated.

### Resources

Resources module manages company assets, machinery, fleet, fuel, scheduling, and maintenance.

Sections:

- Assets.
- Machinery.
- Fleet.
- Scheduling / allocations.
- Fuel logs.
- Work orders.

Flow:

1. Company registers asset/machinery/fleet.
2. Resource is allocated to a project.
3. Fuel logs and usage are recorded.
4. Maintenance work orders are created.
5. Resource status is updated.

### Users And HR

HR is a complete employee lifecycle and payroll module.

Sections:

- Overview.
- Users & Roles.
- Staff & Payroll.
- Departments.
- Banks & Advances.

Detailed HR flow:

1. HR creates departments with shift hours, break time, weekly off days, and leave quotas.
2. HR onboards employees with department, role, salary basis, payroll cycle, address, and bank details.
3. HR can create dynamic roles and assign permissions.
4. HR can create login accounts for staff.
5. Attendance is logged daily.
6. Attendance calculates present, absent, half day, paid leave, short leave, weekly off, overtime, and fines.
7. HR issues loans or advances from company bank accounts.
8. Payroll is generated for a month/date cycle.
9. Payroll calculates salary, payable days, overtime, deductions, fine amounts, and EMI/advance deductions.
10. HR pays salary from a corporate bank account.
11. Bank ledger records debit/credit transactions.
12. Loan outstanding balance is reduced after salary payment.

### Site Operations

Site Operations handles daily construction site execution.

Sections:

- DPR.
- Site Diary.
- Work Orders.
- Safety.
- Quality.
- Incidents.

Flow:

1. Site team records daily progress.
2. Labor count, safety score, and site logs are submitted.
3. Quality inspections are tracked.
4. Incidents/issues are reported.
5. Issues are resolved and reflected in dashboard stats.

### Finance

Finance module handles accounts, invoices, expenses, taxes, payments, budget, and reports.

Flow:

1. Project/customer invoices are created.
2. Payments are recorded.
3. Expenses are submitted and approved.
4. Tax and accounts records are maintained.
5. Finance dashboard summarizes company-level financial status.

### Documents

Documents module manages project and company files.

Sections:

- Drawings.
- Contracts.
- BOQ Files.
- Site Photos.

Cloudinary integration:

1. User uploads photo, PDF, drawing, contract, or document.
2. Backend sends file to Cloudinary.
3. Cloudinary URL is stored in database.
4. ERP panel displays supported files.
5. Photos, PDFs, and other documents remain visible from the panel.

Required environment variables:

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### Administration

Administration contains organization-level controls.

Sections:

- Roles and permissions.
- Users.
- Settings.
- Notifications.
- Audit logs.
- Calendar.

Company admins use this module to control internal company access.

## 7. Super Admin Panel

Super admin panel includes:

- Companies.
- Enquiries.
- Signup approvals.
- Demo requests.
- Payments.
- Active subscriptions.
- Pending payments.
- Failed payments.
- Invoices.
- Payment logs.
- Refunds.
- Plans.
- Trial companies.
- Billing settings.
- Razorpay webhooks.
- CMS.

Super admin can open company boards, suspend/reactivate companies, and monitor SaaS billing state.

## 8. Payment And Subscription Flow

1. Company selects plan or starts trial.
2. Subscription request is created.
3. Razorpay handles payment.
4. Webhook validates payment status.
5. Tenant subscription is activated or updated.
6. Super admin can view billing, invoices, transactions, failed payments, and refunds.
7. Company license status controls access to the ERP panel.

## 9. Technical Architecture

### Frontend

ERP panel:

- Next.js app router.
- TypeScript.
- Tailwind CSS.
- Zustand for local ERP demo state.
- React Query for server data.
- API route proxies for backend calls.
- Middleware for auth forwarding and route protection.

Landing page:

- Public marketing/signup/enquiry surface.
- Connects to backend public APIs.

### Backend

- Node.js.
- Express.
- Prisma ORM.
- PostgreSQL / Supabase database.
- JWT authentication.
- Refresh token support.
- Tenant middleware.
- RBAC middleware.
- Cloudinary upload integration.
- Razorpay billing/webhook support.
- Modular route structure.

### Database

Core models include:

- Tenant.
- User.
- TenantUser.
- Role.
- Project.
- CRM records.
- Documents.
- Employees.
- Departments.
- Attendance.
- Payroll.
- HR bank accounts.
- HR bank transactions.
- HR loans.
- Finance records.
- Procurement records.
- Inventory.
- Resources.
- Site operations.
- Subscriptions and payments.

## 10. End-To-End Flow

Typical company journey:

1. Company visits landing page.
2. Company submits enquiry/signup.
3. Super admin reviews request.
4. Super admin approves company.
5. Tenant company and company admin credentials are created.
6. Company admin logs in from ERP login page.
7. JWT sets company context.
8. Company admin configures users, roles, HR departments, projects, finance, procurement, and documents.
9. Teams perform daily work inside their modules.
10. Dashboard summarizes project, finance, procurement, site, HR, and document status.
11. Super admin monitors subscription and company access.

## 11. Demo Credentials

Demo tenant companies can be seeded with:

```powershell
cd backend
npm.cmd run seed:demo-tenants
```

Demo companies:

| Company | URL | Admin Email | Password |
| --- | --- | --- | --- |
| Vortex Cubes CRM | `/vortex-cubes` | `admin@vortexcubes.demo` | `DemoAdmin@12345` |
| TaskFlow Suite | `/taskflow-suite` | `admin@taskflow.demo` | `DemoAdmin@12345` |
| BuildCore Contractors | `/buildcore-contractors` | `admin@buildcore.demo` | `DemoAdmin@12345` |

## 12. Overall Summary

BuildFlow ERP works as a SaaS construction ERP platform where the super admin controls company onboarding and subscriptions, while each company admin manages their own organization. The ERP panel brings together CRM, projects, procurement, resources, HR, site operations, finance, documents, and administration in one place.

The most important system rule is tenant isolation: every logged-in company user works under a JWT-based company context, and backend APIs filter data by that tenant. This allows multiple companies to use the same platform while keeping their users, documents, payroll, projects, and financial data separate.
