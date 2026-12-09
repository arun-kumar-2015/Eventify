# Eventify — Smart Event Management & Registration Platform

Eventify is a full-stack SaaS web application built with the MERN stack (MongoDB, Express.js, React.js, Node.js) that empowers organizations to create events, design custom no-code event landing pages, configure dynamic registration forms, manage free ticket categories with capacity limits, publish shareable event URLs, collect participant registrations with QR tickets & email confirmations, and analyze/export participant data.

---

## Technology Stack & Architectural Choices

| Layer | Technology | Reason for Choice |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite | Fast HMR development, modular component architecture, optimized production bundles |
| **Styling** | Tailwind CSS | Utility-first design system enabling clean, responsive Linear/Stripe-inspired SaaS UI |
| **Routing** | React Router DOM v6 | Declarative nested routing with protected organization & admin route guards |
| **Analytics** | Recharts | Responsive SVG bar and area charts for ticket category and timeline analytics |
| **Icons** | Lucide React | Lightweight, crisp, consistent iconography across dashboards and builders |
| **Backend** | Node.js + Express.js | High-throughput REST APIs with modular controller/route/middleware separation |
| **Database** | MongoDB Atlas + Mongoose ODM | Flexible document schemas ideal for dynamic registration forms and custom landing page sections, paired with atomic updates for seat capacity |
| **Auth & Security** | JWT + bcrypt + Helmet | Stateless token auth, salted bcrypt password hashing (`cost=12`), HTTP security headers, strict server-side ownership isolation |
| **Media Uploads** | Multer + Cloudinary | Streamed cloud image hosting with automatic local disk fallback (`/uploads`) when Cloudinary env vars are omitted |
| **Emails & QR** | Nodemailer + `qrcode` | Automated HTML confirmation emails with embedded QR passes + downloadable PNG QR tickets |

---

## Project Structure

```text
Eventify/
├── backend/
│   ├── config/          # DB connection, Cloudinary, Nodemailer transport
│   ├── controllers/     # Route handlers for auth, org, events, builders, tickets, public, participants, admin
│   ├── middleware/      # JWT auth, role guards, ownership verification, multer upload, error handling
│   ├── models/          # Mongoose schemas (8 collections)
│   ├── routes/          # Modular Express route files
│   ├── services/        # Upload service, QR code generator, email dispatcher
│   ├── tests/           # End-to-end API & security integration tests
│   ├── utils/           # AppError, default templates, dynamic form validator, seed script
│   ├── app.js           # Express app configuration
│   └── server.js        # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI, EventCard, LandingPageBuilder, RegistrationFormBuilder, TicketManager, LandingPageRenderer
│   │   ├── context/     # AuthContext, ToastContext
│   │   ├── layouts/     # DashboardLayout, AdminLayout
│   │   ├── pages/       # Auth, Org Dashboard, Event Studio, Public Event, Confirmation Ticket, Admin Console
│   │   ├── services/    # Axios API client & asset URL resolver
│   │   └── App.jsx
│   └── vercel.json      # SPA rewrite configuration for Vercel
├── .env.example
├── .gitignore
└── README.md
```

---

## Database Schema & ER Diagram

All 8 collections are modeled in `backend/models/`:
1. **Organizations** — organization profile, contact details, logo, `isActive` status
2. **Users** — organization login credentials (bcrypt hashed), `organizationId` reference
3. **Admins** — isolated platform administrator accounts (`role: 'admin'`)
4. **Events** — event metadata, unique public `slug`, lifecycle `status`, capacity & registration window
5. **LandingPages** — theme configuration, gallery images, ordered array of 10 customizable sections
6. **RegistrationForms** — ordered dynamic field definitions across 9 supported input types
7. **TicketCategories** — free pass categories (`price: 0`), `totalQuantity`, atomic `registeredCount`
8. **Registrations** — unique `registrationId`, participant details, dynamic `responses`, `submittedFields`, `qrToken`

```mermaid
erDiagram
    Organizations ||--o{ Users : "employs"
    Organizations ||--o{ Events : "owns"
    Events ||--|| LandingPages : "has"
    Events ||--|| RegistrationForms : "configures"
    Events ||--o{ TicketCategories : "offers"
    Events ||--o{ Registrations : "collects"
    TicketCategories ||--o{ Registrations : "allocates"
    Admins {
        ObjectId _id
        string email
        string password
        string role
    }
```

---

## Local Setup & Installation

### Prerequisites
- Node.js v18+ (tested on Node.js v22.14.0)
- MongoDB Atlas cluster URI (or local MongoDB instance)

### 1. Clone & Configure Environment Variables
```bash
git clone <your-repo-url>
cd Eventify
```

Copy `.env.example` values into `backend/.env` and `frontend/.env`:

**`backend/.env`**:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/eventify?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Optional in local dev (falls back to local /uploads disk storage if empty)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional in local dev (falls back to Nodemailer JSON transport if empty)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Eventify <noreply@eventify.app>"

# Seed credentials
ADMIN_NAME=Platform Admin
ADMIN_EMAIL=admin@eventify.app
ADMIN_PASSWORD=Admin@Eventify2026!
```

**`frontend/.env`**:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies & Seed Database
```bash
# Backend
cd backend
npm install
npm run seed   # Creates default Admin and a sample published event under NovaTech Community

# Frontend (in a new terminal)
cd frontend
npm install
```

### 3. Run Locally
```bash
# Terminal 1: Start Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Start Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### 4. Run Automated Backend Acceptance & Security Tests
The backend includes an automated test suite (`backend/tests/acceptance.test.js`) using `mongodb-memory-server` and `supertest` verifying authentication, organization isolation, landing page builder, dynamic form validation, concurrent ticket capacity locking, CSV export, and admin privilege enforcement:
```bash
cd backend
npm test
```

---

## Test Credentials (Created by `npm run seed`)

### Organization Account
- **Login URL:** `/login`
- **Email:** `hello@novatech.org`
- **Password:** `Password@123`
- **Sample Published Event URL:** `/event/techfest-2027`

### Platform Administrator Account
- **Login URL:** `/admin/login`
- **Email:** `admin@eventify.app`
- **Password:** `Admin@Eventify2026!`

---

## Deployment Guide (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas**: Create a free M0 cluster, whitelist Render outbound IPs (`0.0.0.0/0`), and copy the `MONGODB_URI` connection string. The backend enforces `dbName: 'eventify'` automatically via `MONGODB_DB_NAME`.
2. **Backend on Render**:
   - A ready-to-use `render.yaml` blueprint is included at the repository root (Root Directory: `backend`, Build: `npm install`, Start: `npm start`, Health Check: `/api/health`).
   - Configure `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, Cloudinary, and SMTP variables in Render's Environment tab.
3. **Frontend on Vercel**:
   - Import the repo pointing to `frontend/` as Root Directory.
   - Framework Preset: `Vite` (Build: `npm run build`, Output: `dist`).
   - Set `VITE_API_URL=https://your-backend.onrender.com/api`.
   - `frontend/vercel.json` handles client-side React Router rewrites automatically.

---

## REST API Documentation

All protected routes require `Authorization: Bearer <token>`.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register organization + owner user (`multipart/form-data` with optional `logo` image)
- `POST /api/auth/login` — Organization login (returns JWT + organization profile)
- `POST /api/auth/admin/login` — Isolated administrator login (returns admin JWT)
- `GET /api/auth/me` — Verify session and return current user/organization or admin
- `POST /api/auth/logout` — Logout endpoint

### Organization (`/api/organizations`)
- `GET /api/organizations/dashboard` — Organization stats (`totalEvents`, `activeEvents`, `totalRegistrations`), upcoming/past events, recent registrations
- `GET /api/organizations/profile` — Get organization profile
- `PUT /api/organizations/profile` — Update organization profile & logo
- `GET /api/organizations/participants` — List participants across org events (supports `search`, `eventId`, `ticketCategoryId`, `startDate`, `endDate`, `page`)
- `GET /api/organizations/participants/export` — Download CSV export of filtered participants

### Events, Builders, Tickets & Event Participants (`/api/events`)
Every `:id` / `:eventId` route enforces `verifyEventOwnership` on the backend.
- `GET /api/events` — List events owned by the authenticated organization
- `POST /api/events` — Create event (multipart `banner` & `logo`), auto-initializing default Landing Page, Registration Form, and starter General Pass
- `GET /api/events/:id` — Get event + landing page + registration form + ticket categories
- `PUT /api/events/:id` — Update event details & media
- `PATCH /api/events/:id/status` — Change status (`draft`, `published`, `closed`, `cancelled`)
- `DELETE /api/events/:id` — Delete event and cascade-clean associated records
- `GET / PUT /api/events/:eventId/landing-page` — Fetch or save Landing Page theme, template, gallery, and ordered sections
- `GET / PUT /api/events/:eventId/registration-form` — Fetch or save dynamic form fields
- `GET / POST /api/events/:eventId/tickets` — List or create free ticket categories (`price: 0`)
- `PUT / DELETE /api/events/:eventId/tickets/:ticketId` — Update or delete ticket category
- `PUT /api/events/:eventId/tickets/settings` — Update `maxRegistrationLimit`, `registrationStartDate`, `registrationEndDate`
- `GET /api/events/:eventId/participants` — Search/filter participants + category & timeline analytics
- `GET /api/events/:eventId/participants/export` — Download RFC-4180 CSV with dynamic form columns
- `GET /api/participants/:id` — Get complete participant submission & QR code (org-scoped)
- `POST /api/uploads/image` — Upload image to Cloudinary or local `/uploads` fallback

### Public Event & Registration (`/api/public`)
- `GET /api/public/events` — List published events from active organizations
- `GET /api/public/events/:slug` — Public event landing page, form schema, ticket categories & remaining seats
- `POST /api/public/events/:slug/register` — Dynamic validation, duplicate email check, atomic capacity reservation, QR pass + email dispatch
- `GET /api/public/registrations/:registrationId` — Retrieve confirmation details & QR pass

### Platform Admin (`/api/admin`, requires Admin JWT)
- `GET /api/admin/stats` — Total/active organizations, total/published events, total registrations
- `GET /api/admin/organizations` — List/search all organizations with counts
- `GET /api/admin/organizations/:id` — Organization details & hosted events
- `PATCH /api/admin/organizations/:id/status` — Activate or deactivate organization
- `GET /api/admin/events` — List/search all platform events
- `PATCH /api/admin/events/:id/takedown` — Take down or restore events

---

## 3–5 Minute Demo Video Script

1. **0:00–0:40 | Organization Signup & Dashboard:** Visit `/register`, sign up an organization with logo upload, and land on `/dashboard` showing live database statistics.
2. **0:40–1:25 | 4-Step Event Creation:** Click **Quick Create Event**, complete Basic Details, Location, Organizer Info, and upload a Banner in Step 4.
3. **1:25–2:20 | Landing Page Builder:** In the Event Workspace, switch templates (`Conference Bold`), change colors/fonts, edit the Hero heading, add/reorder sections with Move Up/Down, preview Desktop & Mobile views, and click **Save Landing Page**.
4. **2:20–2:55 | Dynamic Form Builder & Tickets:** Open **Registration Form**, add a custom required Dropdown/Checkbox field and save. Open **Tickets & Capacity**, create a free `VIP Pass` with limited quantity, and click **Publish Event**.
5. **2:55–3:45 | Unauthenticated Visitor Registration & QR Ticket:** Open `/event/<slug>` in an incognito/logged-out window, select `VIP Pass`, submit the dynamic form, view the confirmation screen with Registration ID & QR code, and download the PNG ticket.
6. **3:45–4:30 | Participant Management, CSV Export & Admin Console:** Log back in as the organization, search/filter participants, inspect submitted responses, export CSV, then log into `/admin/login` to demonstrate platform-wide oversight.

---

## Feature Checklist & Status

### Completed Features
- **Module 1 (Auth & Security):** Organization signup (with logo upload), login, logout, bcrypt password hashing, JWT authentication, protected routes, strict backend organization ownership isolation (`verifyEventOwnership`).
- **Module 2 (Organization Dashboard):** Real-time statistics from MongoDB (Total Events, Active Events, Total Registrations), Upcoming Events, Past Events, Recent Registrations, Quick Create Event CTA, Profile & Logo Settings.
- **Module 3 (Event Creation):** 4-step wizard (Basic Details, Location/Mode, Organizer Contact, Banner & Logo Media Uploads), edit, cancel, and delete events.
- **Module 4 (Landing Page Builder):** Live split-pane/full/mobile preview editor supporting all 10 section types (Hero, About, Highlights, Schedule, Speakers, Sponsors, Venue, FAQs, Contact, Registration), add/edit/delete/enable-disable/move-up/move-down sections, custom color palette, font selector, button styles, banner & gallery image uploads.
- **Module 5 (Dynamic Registration Form Builder):** 11 default example fields plus full CRUD to add/remove/reorder/edit fields across all 9 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), mandatory/optional toggles, custom options, and both client-side and server-side validation.
- **Module 6 (Ticket Categories & Capacity):** Multiple free (`price: 0`) ticket categories, event-level registration cap, registration start/end date windows, live remaining seat display, atomic MongoDB seat reservation preventing concurrent overbooking.
- **Module 7 (Publishing & Public Event Link):** Unique readable `/event/:slug`, publish/unpublish/close/cancel lifecycle, public access without login, unpublished/taken-down protection.
- **Module 8 (Participant Registration, Email & QR Ticket):** End-to-end public registration, unique `EVT-YYYY-XXXXXX` ID, duplicate email prevention, confirmation page, Nodemailer email confirmation, and downloadable PNG QR ticket pass.
- **Module 9 (Event Management Dashboard & CSV Export):** Event statistics, Recharts category breakdown & registrations-over-time charts, searchable & filterable participant tables (name, email, phone, ticket category, date range), full submission inspector modal, RFC-4180 CSV export.
- **Module 10 (Admin Panel):** Separate `/admin/login` & `Admins` collection, platform overview stats, activate/deactivate organizations, view all events, take down/restore reported events, backend-enforced admin authorization.
- **Module 11 (UI/UX):** Responsive SaaS design across desktop, tablet, and mobile with loading states, empty states, toast notifications, validation errors, and confirmation dialogs.

### External / Manual Submission Steps (Not Executed in Local Sandbox)
- **Live Hosting Deployment (Vercel / Render / MongoDB Atlas):** Deployment config (`vercel.json`, `.env.example`, CORS & production start scripts) is ready; requires connecting your live MongoDB Atlas, Render, and Vercel accounts.
- **Demo Video:** Requires recording a 3–5 minute screen walkthrough of the running application.

### Assumptions & Notes
- If `CLOUDINARY_*` environment variables are not set during local development, image uploads automatically fall back to local disk storage under `backend/uploads/` served via `/uploads`. For ephemeral cloud hosts like Render, configure Cloudinary credentials in production.
- If `SMTP_*` environment variables are not set during local development, Nodemailer falls back to `jsonTransport` so registrations succeed without failing on missing mail server credentials.
