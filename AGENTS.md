 Smart Waste Collection & Recycling Platform

> **Project goal:** Build a polished, production-minded Smart Waste Collection & Recycling Platform inspired by the visual direction and product presentation of EcoTrack Manager, CleanBD, and e-Bhangari. Use these sites as references for layout patterns, visual hierarchy, interaction ideas, and product clarity only. Do not copy their source code, branding, text, assets, or exact layouts.

---

## 1. How the AI coding agent must work

### Mandatory workflow
1. **Inspect before changing anything.** Read the existing repository, package files, app structure, current routes, components, styles, environment examples, backend structure, and Git status.
2. Identify the existing stack and preserve it unless a change is necessary and approved. Do not replace working architecture just to match this document.
3. Create or update a concise implementation checklist and a `docs/PROJECT-PLAN.md` file. Divide work into the phases below.
4. Implement **one phase at a time, in the exact order below**.
5. After each phase:
   - Run the relevant lint, typecheck, tests, and build commands that exist in the repository.
   - Fix errors caused by the current phase.
   - Check responsive layouts and the main user flow.
   - Update `docs/PROJECT-PLAN.md` and `docs/CHANGELOG.md`.
   - Create a Git commit for that phase using the commit message specified below.
6. Do not start the next phase until the current phase passes its acceptance checklist.
7. If a command fails because a required secret, external service, or unavailable environment is missing, do not fake success. Explain the blocker, complete all safe local checks, and record the exact remaining task.
8. Never overwrite or delete existing user work without inspecting it first. Never reset Git, force-push, amend unrelated commits, or change remote configuration.
9. Do not push to GitHub unless the user explicitly asks. **Commit locally only.**
10. At the end of every phase, report: files changed, features completed, checks run and results, commit hash, and next phase.

### Serial execution rule
Work sequentially. Do not implement all pages in one giant change. Do not create decorative UI for a feature and call it complete when its backend workflow is missing. Prefer a small working vertical slice over many non-functional screens.

### Git safety
- Start with `git status --short` and inspect the current branch.
- Never include `.env`, `.env.local`, credentials, API keys, private certificates, uploads, build output, or database dumps in commits.
- Keep `.env.example` updated with variable names and safe placeholders only.
- Before each commit, inspect `git diff --check`, `git status`, and the staged diff.
- Stage only files related to the current phase.
- Use conventional commits, for example:
  - `chore: establish project foundation`
  - `feat: build public marketing website`
  - `feat: add authentication and role access`
  - `feat: implement customer collection workflow`
  - `feat: implement admin operations`
  - `feat: implement operator collection workflow`
  - `feat: add verified payments and recycling`
  - `feat: add AI recycling assistant`
  - `test: harden platform and prepare deployment`

---

## 2. Product definition and non-negotiable requirements

The platform connects households/businesses with a waste-management company. It supports **exactly three roles**:

1. **Customer** — requests collection, tracks requests, pays, views history and recycling results.
2. **Operator** — handles only requests assigned to them, schedules pickups, records actual weights and recycling.
3. **Admin** — manages the platform, categories, operators, service areas, requests, and reporting.

Do not add a fourth role or allow public role selection.

### Role redirects
- Customer → `/dashboard`
- Operator → `/operator/dashboard`
- Admin → `/admin/dashboard`

### Core request lifecycle
`REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED`

Alternative terminal/exception states:
- `REJECTED`
- `CANCELLED`

Payment status is a separate field:
- `UNPAID`
- `PENDING`
- `PAID`
- `FAILED`

Do not mix request status and payment status.

### Pricing rules
- Category prices are managed by Admin.
- On request creation, snapshot the applicable category name and unit price into the request.
- Estimated fee = sum of estimated kg × saved unit price.
- Final fee = sum of actual kg × saved unit price.
- Calculate all fees on the backend. Never trust client-submitted totals or prices.
- Operators may record actual weights but may not edit unit prices or enter arbitrary final totals.

### Recycling rules
For every category line:
`recyclableWeight + nonRecyclableWeight = actualCollectedWeight`
- Processing status is only `PENDING` or `PROCESSED`.
- A request can become `COMPLETED` only when every selected category has been processed.
- Recycling records are visible to Admin and the owning Customer.

### Ownership and authorization
- Customers can access only their own profile, requests, payments, and notifications.
- Operators can access only requests assigned to their own operator account.
- Operators cannot access Admin routes or Admin APIs.
- Customers cannot access Operator or Admin routes/APIs.
- Only Admin can create Operator accounts and change operational settings.
- A user must never be able to change their own role.
- Enforce all permissions in Express middleware and resource-level database queries. Frontend route guards are not security.

---

## 3. Reference-inspired design direction

### What to learn from the references
- **EcoTrack Manager:** use as inspiration for an operations-focused product, clear management surfaces, practical dashboard information architecture, and waste-collection workflows. Inspect the live reference manually before implementing details; do not assume features that cannot be verified.
- **CleanBD:** its public page uses a clear environmental message, strong hero hierarchy, concise problem/solution storytelling, step-by-step explanation, stakeholder-oriented sections, product/dashboard preview, impact metrics, FAQ, and a strong final call to action. Use these structural ideas, adapted to this platform's actual scope.
- **e-Bhangari:** use as inspiration for a locally understandable recycling/pickup service, customer trust, accepted materials, and a simple pickup journey. Verify current content and behavior manually; do not invent details from an inaccessible page.

### Visual identity
Create a premium, friendly, modern environmental-tech identity. It should feel like a credible Bangladesh-focused service, not a generic admin template.

Suggested palette (use CSS variables and verify contrast):
- Deep forest: `#123B2A`
- Primary green: `#16834A`
- Emerald: `#1FA968`
- Fresh accent: `#B7E36A`
- Soft mint: `#EAF6EE`
- Warm off-white: `#F7FAF7`
- Main text: `#17231C`
- Muted text: `#68766D`
- Borders: `#DCE7DE`
- Warning / danger / success: accessible semantic colors

Use the palette as a starting point, not a rigid requirement. Support a coherent light theme first. Add dark mode only if it can be implemented consistently across all surfaces.

### UI principles
- Strong typography, spacious layouts, clear hierarchy, consistent spacing and radii.
- Use real, relevant waste/recycling photography or purposeful illustrations; avoid random stock-image collages.
- Use subtle motion only where it improves comprehension. Respect reduced-motion preferences.
- Avoid excessive glassmorphism, blur, gradients, glowing effects, oversized rounded cards, and decorative animations.
- Keep forms calm and easy to complete, especially on mobile.
- Use meaningful empty states, skeleton loading, inline validation, toast feedback, and confirmation dialogs.
- Use consistent status badges with text labels; never rely on color alone.
- Ensure keyboard access, visible focus, semantic HTML, and sufficient color contrast.
- Use a consistent icon set already installed in the repository; do not mix unrelated icon styles.
- Use `next/image` for local/remote images in Next.js where appropriate; configure remote image domains safely.

### Public website information architecture
- `/` — Home
- `/about` — About the platform
- `/services` — Services derived from active waste categories
- `/waste-categories` — Active categories and accepted materials
- `/login`
- `/register`
- `/privacy`
- `/terms`

Navbar:
- Logged out: logo, Home, About, Services, Categories, Login, Register.
- Logged in: public links, Dashboard, user menu with Profile and Logout.
- Dashboard destination must follow the authenticated role.

Footer:
- Brand summary, quick links, category links, contact details from configuration, social links, privacy, terms, copyright.
- Never invent a real phone number, email, address, or social account. Use clearly marked configuration placeholders until supplied.

### Homepage sections
1. Hero: clear value proposition, short description, relevant image, “Request a Pickup” and “Explore Services”.
2. Dynamic active waste categories.
3. Why choose this service.
4. How it works.
5. Recycling awareness / environmental impact.
6. Two useful additional sections (for example service-area coverage and trust/impact metrics).
7. FAQ and final call to action.
8. Footer.

Only show real database-backed metrics. If there is no data, show explanatory copy or a clearly labeled illustrative preview; never present fake numbers as live platform statistics.

---

## 4. Technology and architecture

Use the repository's existing stack where possible. Target architecture from the project specification:

### Frontend
- Next.js App Router
- TypeScript preferred
- Tailwind CSS
- Existing component system (shadcn/ui, DaisyUI, or HeroUI if already configured)
- React Hook Form + Zod where useful
- Recharts for dashboard charts if installed/approved
- Motion/Framer Motion only for restrained interactions

### Backend
- Node.js + Express
- TypeScript preferred if the backend already uses it; do not convert a working JS backend without a clear benefit.
- MongoDB + Mongoose
- Centralized validation, error handling, auth middleware, and response format.

### Authentication
- Better Auth with MongoDB adapter.
- Configure a compatible JWT integration only after verifying the installed Better Auth version and its current documented API.
- Frontend sends `Authorization: Bearer <token>` to Express.
- Express verifies signature, issuer/audience as configured, expiry, and required claims using the matching official integration.
- Do not hand-roll JWT verification or assume token shape.
- Admin initial setup must be a secure one-time seed/command protected by environment configuration. Never expose an admin registration route publicly.
- Only Admin can create Operator accounts.
- Public registration always creates Customer accounts.

### Integrations
- Choose exactly one payment gateway: SSLCommerz is a practical Bangladesh-oriented option; Stripe is an alternative if account availability and requirements fit. Do not integrate both.
- Gemini API (or another approved AI service) only from Express backend.
- Cloudinary for images, with server-side upload signature/configuration where appropriate.
- Keep all secrets server-side in environment variables.

### Suggested environment variables
Adapt names to the actual codebase; document them in `.env.example` without values:
- `MONGODB_URI`
- `PORT`
- `CLIENT_URL`
- `NEXT_PUBLIC_API_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `JWT_ISSUER`
- `JWT_AUDIENCE`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY`
- Payment gateway credentials appropriate to the selected gateway

Do not expose secret values through `NEXT_PUBLIC_*`.

### Suggested backend modules
- `auth`
- `users`
- `categories`
- `areas`
- `requests`
- `operators`
- `payments`
- `recycling`
- `notifications`
- `ai`
- `analytics`
- `uploads`

Keep route handlers thin. Put business rules in service functions. Use shared validation schemas where feasible without coupling frontend and backend runtime code incorrectly.

### Suggested MongoDB collections
- users (Better Auth-managed user/account/session collections as configured)
- categories
- serviceAreas
- collectionRequests
- payments
- recyclingRecords (or embedded request processing records, choose one consistent model)
- notifications

Avoid duplicating the same source of truth across collections. Add indexes for common filters, ownership, request number, status, date, and transaction ID.

### API conventions
- Consistent JSON response shape.
- Correct HTTP status codes.
- Centralized error middleware.
- Validate request body, params, and query on the backend.
- Paginate list endpoints on the server.
- Never return password hashes, secrets, or private auth records.
- Avoid leaking whether an arbitrary email exists during authentication flows.

---

## 5. Implementation phases — execute in order

### Phase 0 — Repository audit and project plan
Tasks:
- Inspect all files, current routes, package scripts, dependencies, environment files, Git status, and existing backend.
- Identify whether frontend and backend are in one repo or separate repos.
- Map existing features to the requirements; mark `done`, `partial`, `missing`, or `blocked`.
- Create `docs/PROJECT-PLAN.md`, `docs/ARCHITECTURE.md`, and `.env.example` if missing.
- Do not redesign or rewrite the application in this phase.

Acceptance:
- Current architecture and risks documented.
- No existing work lost.
- Git working tree understood.
- Commit: `docs: document project architecture and delivery plan`

### Phase 1 — Foundation and design system
Tasks:
- Establish reusable colors, typography, spacing, containers, buttons, cards, inputs, tables, dialogs, badges, alerts, and responsive breakpoints.
- Establish shared app shell and public navbar/footer.
- Establish loading, empty, error, not-found, unauthorized, and access-denied UI.
- Set up lint/typecheck/test scripts only where appropriate.
- Confirm responsive baseline on mobile, tablet, desktop.

Acceptance:
- Design tokens and reusable primitives exist.
- No duplicate one-off styling for common components.
- Public shell works at all breakpoints.
- Commit: `chore: establish application foundation and design system`

### Phase 2 — Public marketing website
Tasks:
- Build homepage sections in the order defined above.
- Build About, Services, and Waste Categories pages.
- Fetch active categories from the backend when available; until the API exists, use a clearly isolated typed mock adapter, not hardcoded content scattered through components.
- Category details modal/page and pickup CTA.
- Navbar auth-aware behavior can initially use a typed auth interface, then connect to real auth in Phase 3.
- Build footer and responsive mobile navigation.

Acceptance:
- All public routes work.
- No broken links or fake live metrics.
- Category UI handles loading, empty, and error states.
- Commit: `feat: build public marketing website and service pages`

### Phase 3 — Authentication and role-based access
Tasks:
- Integrate Better Auth with MongoDB.
- Customer email/password registration and login.
- Google login if credentials are supplied and provider setup is supported.
- Ensure public signup creates Customer only.
- Secure initial Admin creation.
- Admin-only Operator creation foundation.
- JWT issuance/verification integration for Next.js → Express.
- Express auth, role, active-account, and ownership middleware.
- Auth-aware navbar and role-based redirects.
- Protected dashboard layouts and access-denied page.

Acceptance:
- Test all three roles and unauthenticated access.
- Customer cannot access Admin/Operator API or pages.
- Operator cannot access Admin API or pages.
- Role escalation attempts fail on backend.
- Expired/invalid token is rejected.
- Commit: `feat: implement authentication and role-based authorization`

### Phase 4 — Customer dashboard and pickup request vertical slice
Tasks:
- Customer dashboard summary from own records.
- Create pickup request multi-step form:
  1. Select multiple active categories.
  2. Enter estimated kg, optional notes/image per category.
  3. Enter address, active service area, preferred date/time, optional instructions.
  4. Review saved unit prices and estimated total.
  5. Submit.
- Backend generates unique request number and snapshots customer, categories, estimated weights, unit prices, and pickup data.
- Initial statuses: request `REQUESTED`, payment `UNPAID`.
- My Requests list: search, status filter, sorting, pagination.
- Request detail and status timeline.
- Customer cancellation only while `REQUESTED`, `APPROVED`, or `SCHEDULED`.
- Customer profile read/update.
- Customer payment history UI (read-only until Phase 7).

Acceptance:
- Customer cannot submit arbitrary prices/totals or assign an Operator.
- User A cannot read or cancel User B's request.
- Inactive categories/areas cannot be selected.
- Commit: `feat: implement customer collection request workflow`

### Phase 5 — Admin operations
Tasks:
- Admin overview with real database aggregation.
- Category CRUD; category image required; price/kg and active status.
- Protect categories referenced by historical requests: deactivate instead of deleting used categories.
- Service-area CRUD and active status.
- Operator account create/list/detail/update/activate/deactivate.
- Request list with request-number/customer search, status/payment filters, sorting, pagination.
- Approve/reject with reason and assign active Operator.
- Reassign only before collection starts.
- Prevent deletion of requests with collection/payment records.
- Persist in-app notifications for affected Customer and Operator.

Acceptance:
- Only Admin can access these operations.
- Historical request snapshots remain unchanged when category prices/names are updated.
- Operators cannot be assigned while inactive.
- Commit: `feat: implement admin operations and request management`

### Phase 6 — Operator collection workflow
Tasks:
- Operator dashboard with real assigned-request statistics and charts.
- Assigned requests list with server-side search/filter/pagination.
- Request detail includes Customer contact and pickup information needed for collection.
- Operator can only access their own assigned requests.
- Confirm date/time and move request to `SCHEDULED`.
- Record actual kg per selected category, optional proof image, notes, and collection date.
- Backend calculates final fee from actual kg × saved unit price.
- Move request to `COLLECTED`, then `AWAITING_PAYMENT` when final fee is ready.
- Operator cannot modify saved unit prices or submit arbitrary final amount.

Acceptance:
- Operator A cannot access Operator B's request by changing URL/API ID.
- Actual weight is validated as non-negative and within sensible configured limits.
- Final fee is computed and persisted by backend.
- Commit: `feat: implement operator scheduling and collection workflow`

### Phase 7 — Payment gateway
Tasks:
- Integrate only the selected gateway (SSLCommerz or Stripe).
- Create payment session on Express backend.
- Redirect Customer to gateway.
- Implement success, failure, and cancellation return routes.
- Verify payment server-to-server using gateway verification mechanism.
- Store transaction ID, amount, method, timestamps, gateway response references, and status safely.
- Make verification idempotent; prevent duplicate processing and multiple successful payments for one request.
- On verified success only: payment `PAID`, request `PAID`.
- Failed/cancelled attempts must not mark the request as paid.
- Allow retry for failed/cancelled attempts.
- Notify Customer and Operator as appropriate.

Acceptance:
- Frontend success redirect alone cannot mark a payment as paid.
- Duplicate callbacks do not duplicate payment records or state changes.
- Amount must match the server-side final fee.
- Commit: `feat: integrate verified collection payments`

### Phase 8 — Recycling and completion
Tasks:
- Operator recycling page for paid requests.
- Record recyclable kg, non-recyclable kg, optional active recycling center, notes, and processing status.
- Enforce recyclable + non-recyclable = actual collected kg on backend.
- Display recycling summary to Customer and Admin.
- Mark each category `PROCESSED`.
- Mark request `COMPLETED` only when all category lines are processed.
- Persist notifications.

Acceptance:
- Invalid weight totals are rejected by backend.
- Unpaid requests cannot be processed unless the business rule is explicitly changed by the project owner.
- Partial processing cannot complete a request.
- Commit: `feat: implement waste recycling and completion workflow`

### Phase 9 — AI recycling assistant
Tasks:
- Build a dedicated Express AI endpoint.
- Keep Gemini/API key on backend only.
- System instructions: answer recycling/waste questions, explain accepted categories using database-backed category data where available, guide pickup process, give waste-reduction tips.
- Do not invent customer requests, payment records, service availability, or platform statistics.
- Build chat UI with conversation messages, loading, error, retry, and multiple turns.
- Apply rate limiting and reasonable input length limits.

Acceptance:
- API key never reaches browser.
- AI clearly says when platform-specific information is unavailable.
- Error and loading states work.
- Commit: `feat: add AI-powered recycling assistant`

### Phase 10 — Analytics, search, notifications, and hardening
Tasks:
- MongoDB aggregation for:
  - Total collected waste by category.
  - Recyclable vs non-recyclable totals.
  - Monthly collection statistics.
  - Monthly revenue from verified payments only.
  - Area-wise collection statistics.
  - Recycling center performance if center data exists.
  - Request status distribution.
- Advanced search, sorting, filters, pagination on relevant Admin/Operator pages.
- Notifications list/read state per user.
- Audit sensitive state transitions where practical.
- Add rate limits, secure headers, CORS allowlist, safe error messages, input sanitization, upload validation, and database indexes.
- Test all role and ownership boundaries.

Acceptance:
- All displayed statistics come from actual database records.
- Aggregations use correct date/status/ownership filters.
- Pagination is server-side and stable.
- Commit: `feat: add analytics, notifications, and operational hardening`

### Phase 11 — QA, accessibility, and deployment readiness
Tasks:
- Test all critical flows end-to-end for Customer, Operator, Admin.
- Test mobile, tablet, desktop.
- Test empty/loading/error states.
- Test form validation and API validation.
- Test invalid token, expired token, wrong role, inactive account, and cross-user access.
- Test duplicate payment callback and invalid recycling weights.
- Fix console errors, broken links, hydration errors, and accessibility issues.
- Add README with setup, architecture, scripts, environment variables, seed process, test accounts procedure, deployment steps, and API overview.
- Verify production build for frontend and backend.
- Prepare demo credentials safely; never commit real passwords.

Acceptance:
- Frontend and backend production builds pass.
- Critical flows pass.
- `.env.example` is complete and contains no secrets.
- README and submission checklist are complete.
- Commit: `test: complete QA and prepare deployment`

---

## 6. Page and route inventory

### Public
- `/`
- `/about`
- `/services`
- `/waste-categories`
- `/waste-categories/[slug]` (or a modal if consistent with app design)
- `/login`
- `/register`
- `/privacy`
- `/terms`

### Customer
- `/dashboard`
- `/dashboard/request-pickup`
- `/dashboard/requests`
- `/dashboard/requests/[id]`
- `/dashboard/payments`
- `/dashboard/profile`
- `/dashboard/notifications`

### Operator
- `/operator/dashboard`
- `/operator/requests`
- `/operator/requests/[id]`
- `/operator/recycling`
- `/operator/notifications`
- `/operator/profile`

### Admin
- `/admin/dashboard`
- `/admin/categories`
- `/admin/operators`
- `/admin/areas`
- `/admin/requests`
- `/admin/requests/[id]`
- `/admin/analytics`
- `/admin/notifications`
- `/admin/settings` (only settings actually required by the implementation)

Do not create every page as a placeholder in the first pass. Build each page in its assigned phase and connect it to real behavior.

---

## 7. Quality gates and coding standards

- TypeScript strictness should follow the existing project configuration; do not silence errors with `any`, `@ts-ignore`, or broad lint disables.
- Prefer small reusable components and clear names.
- Avoid giant page components; separate UI, data fetching, schemas, and business logic.
- Do not duplicate API URLs or status strings throughout the codebase; centralize constants.
- Do not put secrets in frontend code or Git.
- Do not trust client-provided role, user ID, price, fee, payment status, or ownership.
- Use database transactions or atomic conditional updates for sensitive state transitions when supported by the MongoDB deployment.
- Use idempotency for payment callbacks and state-changing operations where retries are possible.
- Use server-side pagination for large lists.
- Use accessible labels, keyboard interactions, focus management, and reduced-motion support.
- Keep user-facing messages clear and friendly.
- Never fabricate production metrics, testimonials, partner logos, contact information, or live tracking.
- Do not claim a feature is complete unless its API, validation, authorization, loading/error states, and core UI flow work.

---

## 8. Instructions for the first agent run

**Do only Phase 0. Do not start implementation yet.**

1. Inspect the current repository and Git status.
2. Identify frontend/backend locations and existing stack.
3. Map the assignment requirements to current implementation.
4. Create/update:
   - `docs/PROJECT-PLAN.md`
   - `docs/ARCHITECTURE.md`
   - `.env.example` (only if missing or incomplete; never overwrite real local env files)
5. Report risks, blockers, and the exact next phase.
6. Commit Phase 0 as `docs: document project architecture and delivery plan` only after reviewing the staged diff.
7. Stop and wait for the user's next instruction before starting Phase 1.

**Important:** If the user later says “continue”, perform only the next incomplete phase, not the entire remaining project at once.


---

## 9. Updated visual direction — Nature-inspired illustrated world

**This section overrides any conflicting generic SaaS visual suggestions above.** The user's supplied World Environment Day poster is the primary visual reference for the public-facing website. The target is a warm, illustrated environmental world — not a generic green SaaS template.

### Art direction
- Use a friendly **flat vector illustration** style with bold, simple silhouettes and clean geometric forms.
- Build a recognizable natural environment: large leafy tree canopies, trunks, shrubs, grass, flowers, hills, recycling bins, collection vehicles, people sorting waste, and community gardening.
- Use organic, flowing shapes rather than rigid abstract blobs.
- Illustrations should tell a story about people taking care of their environment. Show diverse everyday activities such as separating waste, handing over recyclable materials, planting, cleaning public spaces, and collecting waste responsibly.
- Keep people and objects stylized and consistent across the site. Use a coherent illustration family; do not mix unrelated stock photos, 3D renders, emoji art, and vector styles.
- Use clean outlines only when they improve clarity. Prefer solid color shapes, subtle details, and layered depth.
- Avoid AI-looking random decorative artwork, overly detailed scenes, photorealistic hero images, glossy 3D, glassmorphism, and generic gradient blobs.

### Color palette
Use the supplied poster's visual mood as the guide. Suggested design tokens:
- `--forest: #145B36`
- `--leaf: #218B4E`
- `--green: #39A85A`
- `--light-green: #83C96B`
- `--lime: #B9D96B`
- `--mint: #DDF0D2`
- `--cream: #F7F3E9`
- `--warm-white: #FFFCF5`
- `--ink: #173B2A`
- `--muted: #647567`
- `--yellow: #F4C34E`

Use cream/warm-white as a major page background and multiple natural greens for illustration layers. Yellow is a small accent, not a dominant brand color. Keep text contrast accessible. Define tokens centrally and avoid one-off color values.

### Public homepage composition
1. **Navbar:** simple and calm, with a compact illustrated leaf/recycling brand mark, clear navigation, and one strong primary CTA. Keep it readable over both cream and illustrated hero backgrounds.
2. **Hero:** create a wide, landscape-style illustrated scene inspired by the user's reference image. The illustration should feel like one continuous environment, with trees and foliage framing the composition and people actively caring for the environment. Place a large, bold headline in a clear negative-space area, with concise supporting copy and two clear CTAs. Ensure text never overlaps busy illustration details.
3. **Category section:** use illustrated category tiles for paper, plastic, glass, metal, organic, and other categories actually supported by the database. Give each category a distinct simple visual metaphor.
4. **How it works:** show the actual customer journey as a sequence of illustrated steps: choose waste categories, request a pickup, operator collects and weighs waste, then recycling/payment is completed according to the real workflow.
5. **Why this matters / impact:** use a friendly illustrated community or landscape scene, accompanied only by real platform data. Never fabricate environmental impact numbers.
6. **Services and service areas:** use map/area visuals or small environmental illustrations only where they clarify the service.
7. **Testimonials:** only show real approved testimonials. If none exist, omit the section or use a non-testimonial trust section.
8. **FAQ and final CTA:** maintain the warm illustrated visual language, clear content hierarchy, and accessible controls.
9. **Footer:** forest-green or deep-green surface with clear links and restrained decorative foliage.

### Illustration implementation
- Prefer original SVG illustrations or a consistent licensed illustration set. SVGs should be optimized, responsive, accessible, and stored in a clearly organized asset folder.
- If using CSS-created scenery, keep it maintainable and avoid hundreds of decorative DOM elements.
- Use `next/image` for raster artwork where appropriate. Use SVG for crisp vector artwork and simple decorative scenes.
- Do not hotlink random images. Record the source and license for third-party assets.
- Do not use the user's reference poster as a website background or copy its logo, watermark, text, or exact composition. Recreate the general visual language with original platform-specific artwork.
- If an illustration asset is not available, create a clean, intentional placeholder component and document the asset needed. Do not silently substitute unrelated stock photography.
- Keep illustration file names descriptive, e.g. `hero-community-recycling.svg`, `category-plastic.svg`, `how-it-works-pickup.svg`.

### Typography and layout
- Use a friendly, highly readable sans-serif font such as Inter, Manrope, or Nunito Sans, subject to existing project setup.
- Headlines should be bold and confident, with short line lengths and strong hierarchy.
- Use spacious layouts, warm backgrounds, soft section transitions, and natural asymmetry.
- Rounded corners may be used moderately on cards and buttons, but avoid making every element a pill.
- Use simple borders and restrained shadows. Let the illustrations and typography create the visual identity.

### Dashboard visual direction
The dashboards must remain efficient operational software, not poster-like pages:
- Use the same brand palette, typography, and small illustrated accents.
- Keep dashboards predominantly warm-white/cream surfaces with forest-green navigation and clear data tables.
- Use restrained illustrations only in empty states, onboarding, and selected page headers.
- Prioritize readable tables, filters, forms, status timelines, charts, and task actions.
- Do not place large decorative scenes behind data or reduce the density needed for real operations.
- Customer dashboard may feel friendlier and more illustrated; Operator and Admin dashboards should be more utilitarian while remaining visually consistent.

### Responsive and motion requirements
- Recompose the hero illustration for mobile; do not simply shrink a wide desktop poster until text becomes unreadable.
- Keep headline and CTAs visible without covering important people or objects.
- Use small, purposeful motion such as gently moving leaves or a subtle illustration reveal. No constant distracting animation.
- Respect `prefers-reduced-motion`.
- Check contrast and legibility over every illustrated background.

### Updated visual acceptance checklist
- The homepage clearly looks like an environmental illustration-led brand, not a generic SaaS template.
- The hero uses an original wide vector environmental scene with clear headline negative space.
- Category and process illustrations share one coherent style.
- Cream and natural green are the dominant colors; yellow is a restrained accent.
- Dashboard data remains clear, usable, and accessible.
- Mobile layout has a deliberate composition.
- No copied branding, watermark, text, or exact artwork from the supplied reference image.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

IMPORTANT GIT COMMIT CONVENTION:

Use simple, descriptive Git commit messages.

Never use conventional commit prefixes such as:
- feat:
- fix:
- chore:
- docs:
- style:
- perf:
- refactor:
- test:

Write commit messages in plain English that directly describe what was added, implemented, updated, or fixed.

Examples:
- setup project foundation
- build environmental homepage
- add animated recycling hero
- implement customer dashboard
- implement user authentication
- fix mobile navigation issue
- improve responsive layout

Keep every commit message short, meaningful, and specific to the actual changes.

Apply this convention to every future phase and commit.
