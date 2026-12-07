# Peace & Love Development Organization
## Website and Digital Management System Proposal

**Document purpose:** Project proposal, system plan, and technical implementation specification  
**Prepared for:** Peace & Love Development Organization  
**Status:** Proposed system scope; payment gateway is a future phase  
**Date:** November 2026

---

## 1. Executive summary

This proposal describes a public website and digital management system for Peace & Love Development Organization (PLDO). The system is intended to make the organization’s programs, projects, community impact, leadership, and credentials accessible to the public while giving authorized staff a practical dashboard for maintaining that information.

The current application is built with a React/Vite frontend and a Node.js/Express API. Sequelize connects the API to MySQL. The system already contains modules for programs, projects, impact stories, team members, organizational certificates, administrator accounts, and printable digital member IDs. Public pages consume API data; authenticated staff manage records and media through the dashboard.

This proposal separates existing capabilities from future work. General content search, server-delivered contact email, stronger production operations, and online giving are enhancements. Santim is proposed as the future payment provider, subject to confirmation of its merchant onboarding, API, callback, settlement, and refund requirements.

## 2. Goals and outcomes

### Goals
- Present accurate, accessible organizational information on desktop and mobile.
- Let authorized staff maintain public content without editing application code.
- Keep media uploads organized and reliably linked to their records.
- Create printable digital IDs based on verified team-member records and allow public status checks.
- Add searchable public content and a traceable donation workflow in later phases.
- Operate safely in production with backups, explicit schema changes, and clear recovery procedures.

### Expected outcomes
- One source of truth for public organizational records.
- Reduced delay and technical effort when content changes.
- Easier access to organizational information and credentials for partners and beneficiaries.
- Verifiable member cards that can be printed and checked online.
- A payment-ready design that can integrate Santim without exposing payment secrets in the browser.

## 3. Scope and delivery phases

### Phase 1 — Core website and content administration
Public pages for home, about, programs, projects, impact, team, certificates, contact, and donation information; responsive navigation; multilingual interface content; authenticated content management; and media upload/display.

### Phase 2 — Digital member identification
Staff select a team member, create one digital ID per member, print a branded card, change active/inactive status, and delete or update a card. The public can search by the exact ID number and see a limited verification result.

### Phase 3 — Search and operational improvements
Add a public search experience for approved programs, projects, impact stories, and certificates. Improve admin filters and pagination, deployment checks, backups, auditability, monitoring, and accessibility.

### Phase 4 — Santim online giving
After PLDO obtains and verifies a Santim merchant account and official integration specifications, implement hosted or tokenized payment initiation, server-side confirmation, donation receipts, and administrative reconciliation.

### Out of scope unless separately approved
- Native Android or iOS applications.
- Payroll, accounting, inventory, or case-management systems.
- Storing card numbers or payment security codes.
- Automated email delivery until a server-side email service and domain configuration are selected.
- Claims of payment-provider approval, fees, settlement times, or API capabilities before Santim confirms them.

## 4. Users and permissions

| User type | Intended capabilities |
|---|---|
| Public visitor | Browse public pages, use content search, verify a digital ID, and start an inquiry or donation flow. |
| Content administrator | Sign in and create, review, update, and remove permitted public content and media. |
| System operator | Configure secrets, database, backups, uploads, deployment, monitoring, and recovery. |
| Finance reviewer (future) | Review donation/payment records, reconciliation results, refunds, and reports; access should be role-limited. |

The existing application has an administrator role and active-account check. A future release should add least-privilege roles (for example content editor and finance reviewer) only when organizational responsibilities are agreed.

## 5. System architecture

### Current implementation
- **Frontend:** React 19, React Router, Vite, and a responsive component/CSS layer.
- **Backend:** Node.js with Express 5.
- **Persistence:** MySQL through Sequelize 6 model definitions.
- **Authentication:** Administrator login with bcrypt password hashes and signed JWT bearer tokens.
- **Media:** Multer upload middleware writes to a configured uploads directory and serves public media paths.
- **API organization:** Public read routes, protected administrator write routes, and a separate protected digital-ID administration API.

### Proposed production arrangement

`Visitor or staff browser → HTTPS frontend → HTTPS Express API → MySQL`

`Admin/media upload → authenticated API → validated persistent object/file storage`

`Future donation → browser → backend creates payment session → Santim hosted/tokenized checkout → signed provider callback → backend verifies and records result`

The browser must never hold merchant secrets, signing secrets, or authority to mark a payment as successful. The backend remains authoritative for payment state.

## 6. Functional modules

### 6.1 Public website
- Home page presents the organization, current highlights, selected program/project/impact records, leadership cards, certificates, and contact details.
- About page presents mission, vision, purpose, and objectives.
- Programs and projects pages present public descriptions, locations, dates, status, and permitted media.
- Impact page presents story, community/beneficiary, result, date, and optional media.
- Team page displays a single profile photo, name, role/field, location, experience, and contact details where approved.
- Certificates page displays registration/licensing facts, validity dates, verification date, and approved document/photo media.
- Contact and donation pages communicate how visitors can reach or support PLDO.
- Public content should be reviewed for privacy, consent, accessibility, and translation quality before publication.

### 6.2 Administrator dashboard
- Require authenticated administrator access.
- Show record counts for programs, projects, impact stories, team members, certificates, and digital IDs.
- Provide list-first workflows with create/edit forms, upload previews, validation feedback, and clear success/error messages.
- Allow CRUD actions only to authorized users; confirm destructive deletes.
- Keep file inputs and form values correctly separated so existing media references are not uploaded as new files.
- Future improvements: pagination, filtering, content draft/review/publish state, audit trail, bulk-safe exports, and role-based permissions.

### 6.3 Digital member IDs
- Choose an existing team-member record rather than manually re-entering the member identity.
- Copy the member’s name, country, phone, and one photo into the ID snapshot; the card can also show title, department, membership type, issue date, expiry date, and status.
- Enforce one ID per member and a unique public ID number.
- Print a branded card from the dashboard.
- Public verification searches by the exact ID number and reports active/inactive/expired status with limited member details.
- Avoid exposing personal details not needed to verify the card. Do not expose administrator APIs publicly.

### 6.4 Contact inquiries

The current browser flow uses a `mailto:` link/form to prepare an email addressed to `pldevelopmentorg@gmail.com`. It requires the visitor to have an email application configured and to press Send. It does not transmit or store a message on the website. If PLDO requires guaranteed delivery, implement a server-side inquiry endpoint with a selected email provider, abuse protection, privacy notice, and delivery/error monitoring.

### 6.5 Search and discovery

The current public search-like capability is digital-ID lookup by exact ID number. General site-wide content search is proposed future work:
- Search only public and published fields (titles/names, descriptions, locations, relevant dates, and approved tags).
- Support keyword search, module filters, sorting, and pagination.
- Normalize whitespace and case; use parameterized database queries.
- MySQL indexes should be added only to fields and query patterns demonstrated to need them.
- Avoid searching private emails, phone numbers, administrator accounts, unpublished drafts, or payment records.
- Measure search latency and relevance against agreed test queries; do not claim fuzzy or multilingual semantic search unless implemented and tested.

### 6.6 Future donations and Santim payment integration

Santim integration is a planned future phase, not a capability currently present in the system. Before development, PLDO must obtain a merchant account and official Santim documentation and confirm the applicable API version, hosted checkout or tokenization options, supported currencies, fees, payment methods, webhook signing, refund operations, settlement reporting, and test environment.

Proposed payment sequence:
1. Visitor chooses donation amount/currency and optionally provides contact/receipt details.
2. Frontend sends an intent request to the backend; the backend validates amount, currency, donor fields, and idempotency key.
3. Backend creates a pending donation and requests a checkout session from Santim using server-side credentials.
4. Browser is redirected to or displays the provider-approved checkout flow. PLDO’s site does not collect or store raw card details.
5. Provider returns the visitor to a result page, but this redirect alone is not proof of payment.
6. Santim sends an authenticated callback/webhook, or the backend queries the provider, and the backend verifies the result before marking the donation paid.
7. The system records provider reference, amount/currency, status, timestamps, and reconciliation metadata; it sends a receipt only after verified success.
8. Finance staff reconcile the system’s records against Santim settlement reports; failed, pending, reversed, and refunded cases remain distinct.

Security and reliability requirements:
- Keep merchant keys and signing secrets in a managed secret store/environment; rotate them and never commit them.
- Validate callback signatures and amounts using the provider’s official method.
- Make callbacks idempotent and safe to receive more than once.
- Use a unique transaction reference and prevent replay or duplicate donation completion.
- Record state transitions and operational errors without storing sensitive payment credentials.
- Add sandbox tests for success, failure, cancellation, timeout, duplicate callback, amount mismatch, reversal, and refund.
- Do not mark a donation paid from client-side query parameters or a return URL alone.
- Confirm payment compliance responsibilities and use a hosted/tokenized flow to minimize the application’s card-data scope.

## 7. Data model and backend tables

The existing Sequelize models define the tables below. Fields listed are current model fields; payment/search/audit entities in the final column are proposed additions, not existing tables.

| Table / model | Main fields and purpose |
|---|---|
| `admin_users` / `AdminUser` | `id`, `name`, unique `email`, password hash, `role`, `isActive`, timestamps. Staff authentication and account state. |
| `programs` / `Program` | `id`, `programName`, `description`, `communityLocation`, `startDate`, `status`, JSON `photos`, `video`, `file`, timestamps. Public program information and media references. |
| `projects` / `Project` | `id`, `projectName`, optional `programId`, `description`, `locationCommunity`, `startDate`, `endDate`, `status`, JSON `photos`, `video`, `file`, timestamps. Project records and media. |
| `impacts` / `Impact` | `id`, `storyTitle`, `beneficiaryOrCommunity`, `description`, `relatedProgramOrProject`, JSON `media`, `resultsAchievements`, `date`, timestamps. Outcome/story records. |
| `team_members` / `TeamMember` | `id`, JSON `photo`, `name`, `country`, `city`, normalized optional `phone`, `field`, `years`, timestamps. Leadership/team profiles. |
| `organization_certificates` / `OrganizationCertificate` | `id`, organization/registration/authority fields, legal status, certificate number, issue/expiry/registration/verification dates, address, JSON `photos` and `files`, timestamps. Organization credentials. |
| `digital_member_ids` / `DigitalMemberId` | `id`, unique `memberId`, unique `digitalIdNumber`, `fullName`, one JSON `photo`, `country`, issue/expiry dates, membership type, title, department, organization name, optional email/phone, active/inactive status, timestamps. One-to-one association to `team_members`. |
| `donations` (proposed) | Donation intent, donor-provided receipt/contact data where consented, amount/currency, status, idempotency key, created/updated timestamps. Never raw card details. |
| `payment_transactions` (proposed) | Donation relation, provider name/reference, amount/currency, status, callback/verification timestamps, sanitized response metadata, reconciliation state. Unique provider reference. |
| `audit_logs` (proposed) | Actor, action, entity type/ID, timestamp, and minimal change metadata for sensitive administrative/payment actions. Exclude passwords, tokens, and payment secrets. |

### Data and schema management
- Existing model synchronization creates tables at startup without Sequelize `alter: true`, avoiding unsafe repeated automatic alteration on MySQL.
- Existing production tables must be updated with reviewed, versioned schema migrations or explicit DBA-approved changes.
- Before a schema change: take a verified backup, test migration against a production-like copy, check row counts and unique constraints, deploy compatible code/migration in a controlled order, and record rollback steps.
- Add and verify foreign keys, unique constraints, and indexes intentionally. Avoid manually removing indexes without first confirming their purpose and dependencies.
- Define media retention/deletion rules. Database JSON fields should store references/metadata, not large binary files.

## 8. API and integration plan

Current route families include:
- `GET /api/public/programs`, `/projects`, `/impacts`, `/team-members`, `/certificates` for public reads.
- Public item detail routes under `/api/public/.../:id`.
- `GET /api/public/digital-member-ids/lookup/:digitalIdNumber` for public verification.
- Protected `POST`, `PUT`, and `DELETE` routes for program, project, impact, team-member, certificate, and digital-ID administration.
- Protected admin registration/login/profile endpoints; tokens are sent as bearer authorization for protected calls.
- Upload handling is field-specific, validates media type and limits, and organizes files in folders such as `programs`, `projects`, `impacts`, `team-members`, `certificates`, and `digital-member-ids`.

Future API additions:
- `GET /api/public/search?q=...&type=...&page=...` with strict public-field allowlisting and pagination.
- `POST /api/donations` to create a pending donation and server-side Santim checkout session.
- `POST /api/payments/santim/webhook` to verify and process signed provider events idempotently.
- Authenticated finance endpoints to inspect and reconcile donation records, based on approved role design.

API contracts should document request/response shapes, validation errors, authorization, rate limits, file-size/type limits, and versioning/deprecation practices.

## 9. Security, privacy, and accessibility

- Enforce HTTPS in production; restrict CORS to approved website origins.
- Replace development fallback secrets and default credentials with strong, unique deployment secrets; require administrator password rotation and account recovery policy.
- Apply rate limits and generic error responses to authentication, public lookup, search, contact, and payment endpoints.
- Validate and constrain all input on the server; use ORM parameterization and allowlisted sort/filter fields.
- Apply least-privilege roles and check authorization on every write and sensitive read.
- Restrict uploads by type, size, and ownership; use generated filenames and persistent storage with controlled public access.
- Keep private contact data and digital-ID verification output to the minimum needed. Establish retention, access, and consent policies.
- Add security headers, dependency updates, backup encryption, monitoring, and incident-response ownership.
- Support keyboard navigation, visible focus, meaningful labels, readable contrast, text alternatives, and reduced-motion preferences.
- Test responsive layouts and localization with representative content and images.

## 10. Deployment and operations

### Environments
- **Development:** Local frontend/API and non-production database.
- **Testing/staging:** Production-like configuration with synthetic or appropriately protected data; use Santim sandbox only when approved.
- **Production:** HTTPS, private database access, persistent media storage, secrets management, automated backup, monitoring, and documented release/rollback.

### Operational checklist
- Configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, administrator bootstrap settings, API base URLs, and upload storage without committing values.
- Create least-privilege database credentials; do not grant broad administrative rights to the application account.
- Confirm upload directory ownership, persistence, backup, restore, and serving behavior.
- Run backend tests, frontend lint/build, smoke tests, and a database migration check before release.
- Monitor API errors, database availability, upload failures, payment callback failures (future), disk capacity, and backup completion.
- Perform periodic restore drills and retain documented recovery contacts and procedures.

## 11. Testing and acceptance criteria

| Area | Acceptance criteria |
|---|---|
| Public pages | Core pages load from API data, handle empty/error states, and work at desktop/mobile sizes. |
| Admin security | Anonymous users cannot perform protected writes; inactive or invalid accounts are denied; passwords are never returned by APIs. |
| Content operations | Authorized staff can create, view, update, and remove each supported record; invalid data receives clear errors. |
| Media | Allowed images/documents upload once, are linked to the correct record, remain accessible after restart/deploy, and unsupported/oversized files are rejected. |
| Digital ID | One ID per member and unique ID number are enforced; card prints legibly; public lookup returns accurate active/inactive/expired status without exposing unnecessary data. |
| Search (future) | Only published public fields are searchable; filters/pagination are deterministic; common test queries meet an agreed response-time threshold. |
| Contact | Form validates required fields and prepares a correctly encoded message to `pldevelopmentorg@gmail.com`; UI clearly explains that the visitor must send it. Server delivery is separately tested if later implemented. |
| Santim (future) | Sandbox flows cover success, failure, cancel, timeout, duplicate webhook, invalid signature, mismatch, refund/reversal, and reconciliation; only server-verified success becomes paid. |
| Release readiness | Tests/build pass, backup is restorable, secrets are deployed securely, and rollback and ownership are documented. |

## 12. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Legacy database schema differs from models | Inventory production schema, back up, test explicit migrations, validate unique indexes and data before release. |
| Upload files disappear on redeployment | Use durable storage, verify persistence and backup/restore, and store stable references. |
| Public information includes personal or outdated data | Assign content owners, approval/review dates, consent checks, and removal workflow. |
| `mailto:` is unavailable or not sent | Explain user action clearly; offer a server-side email delivery phase with monitoring if reliable receipt is required. |
| Payment provider requirements differ from assumptions | Confirm official Santim onboarding/API terms before design freeze; implement behind a provider adapter and sandbox. |
| Duplicate or forged payment notifications | Verify signatures/provider state server-side, enforce idempotency and unique references, and reconcile settlements. |
| Search exposes private/unpublished data | Query only explicit public fields and published records; cover access rules with tests. |

## 13. Implementation schedule and deliverables

Effort and calendar dates should be confirmed after stakeholder review, hosting selection, and Santim onboarding.

1. **Discovery and approval:** Confirm owners, languages, content/privacy policy, hosting, operational support, payment account readiness, and acceptance criteria. Deliver approved requirements and risk register.
2. **Core stabilization:** Inventory database/uploads, formalize schema migration and backup process, strengthen secrets/auth settings, and verify current modules. Deliver tested baseline and deployment checklist.
3. **Content and UX completion:** Review public pages and admin operations, mobile behavior, accessibility, content review, and media ownership. Deliver approved public/admin workflows.
4. **Search and operations:** Implement general search, pagination/filters, monitoring, audit controls, and recovery drills as approved. Deliver tested search and runbook.
5. **Santim integration:** After merchant/API readiness, build sandbox checkout and verified callbacks; test finance states and reconciliation. Deliver provider-specific integration and support documentation.
6. **Launch and handover:** Deploy, run acceptance checks, train staff, and hand over administrator and operational guidance.

## 14. Decisions required from PLDO

1. Who owns approval and maintenance for each content module?
2. Which staff roles and permissions are required at launch?
3. What privacy/consent and retention rules apply to member photos and phone numbers?
4. Is reliable server-delivered contact email required, or is visitor-driven `mailto:` acceptable?
5. Which hosting provider, database backup target, and media-storage retention policy should be used?
6. What search scope, supported languages, and expected result ordering are needed?
7. Is there an active Santim merchant account and official integration documentation? Which donation currencies, receipt fields, refund process, and finance reconciliation reports are required?
8. Who will own production monitoring, support response, and security updates?

## 15. Conclusion

The proposed plan builds on PLDO’s existing React, Express, Sequelize, and MySQL application while making deployment, schema changes, public search, security, and operational responsibilities explicit. It treats payment as a separate, controlled future phase: Santim integration proceeds only after merchant and technical requirements are confirmed, and every donation is recorded only after server-side payment verification.
