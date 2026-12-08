# EventDesk — Event Management & Registration Platform

EventDesk is a full-stack multi-tenant event management and registration platform built with the **MERN stack** (MongoDB, Express.js, React, Node.js). Organizations can register, create events, design custom public landing pages without writing code, configure dynamic participant registration forms, manage free ticket categories, publish shareable event URLs, and track attendees from a unified dashboard.

---

## Tech Stack & Design Rationale

| Layer | Technology | Why It Was Chosen |
| :--- | :--- | :--- |
| **Database** | MongoDB + Mongoose | Each event stores a customizable landing page layout (ordered section blocks and theme config) and a dynamic registration form schema (variable fields, options, and validation rules). Document modeling avoids complex EAV joins while preserving strict indexes for uniqueness and tenant isolation. |
| **Backend** | Node.js + Express.js | Clean `routes -> controllers -> models -> utils` layering with JWT authentication, Zod request validation, Multer file uploads, Nodemailer email confirmations, and QR code pass generation. |
| **Frontend** | React 18 (Vite) + Tailwind CSS | Fast SPA workflow with shared rendering components (`LandingPageRenderer` and `DynamicFormRenderer`) so the live builder preview matches the public event page identically. |

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ REGISTRATION : receives
    ORGANIZATION ||--o{ REGISTRATION : manages

    ORGANIZATION {
        ObjectId _id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
    }

    EVENT {
        ObjectId _id PK
        ObjectId organizationId FK
        string title
        string slug UK
        string category
        date date
        string startTime
        string endTime
        string mode
        string venue
        string status
        date registrationStartDate
        date registrationEndDate
        number maxCapacity
        number totalRegistered
        array ticketCategories
        object landingPage
        array formFields
        boolean isTakenDown
    }

    REGISTRATION {
        ObjectId _id PK
        string registrationId UK
        ObjectId eventId FK
        ObjectId organizationId FK
        ObjectId ticketCategoryId
        string ticketCategoryName
        string participantName
        string participantEmail
        string participantPhone
        array responses
        boolean checkedIn
    }
```

---

## Local Setup

### Prerequisites
- Node.js `v18+` (tested on `v22.17.0`)
- MongoDB running locally on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string

### 1. Configure & Start Backend
```bash
cd server
cp .env.example .env
# Update MONGODB_URI and JWT_SECRET in server/.env as needed
npm install
npm run seed    # Optional: populates a demo organization, published event, and sample attendees
npm run dev
```
The API runs on `http://localhost:5000`.

### 2. Configure & Start Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and proxies `/api` and `/uploads` requests to `http://localhost:5000`.

### 3. Run Backend Integration Tests
```bash
cd server
npm test
```

---

## Test Credentials

After running `npm run seed` in `server/`:

- **Organization Account**:
  - Email: `events@campusinnovators.org`
  - Password: `Demo@12345`
  - Seeded Public Event URL: `/event/techfest-2027`
- **Platform Admin Panel** (`/admin/login`):
  - Email: `admin@eventdesk.io` (configured via `ADMIN_EMAIL` in `server/.env`)
  - Password: `Admin@12345` (configured via `ADMIN_PASSWORD` in `server/.env`)

---

## Features Checklist

### Core Modules (1–9)
- [x] **1. Organization Registration & Authentication**: Sign-up with logo upload/URL, login, logout, bcrypt password hashing, JWT auth, and server-side tenant isolation (`organizationId` enforced on all queries).
- [x] **2. Organization Dashboard**: KPI totals (total events, active published events, total registrations), upcoming & past events lists, recent registrations feed, and quick create action.
- [x] **3. Event Creation**: Step-by-step wizard for basic details, schedule, venue/online mode, organizer contact info, banner & logo uploads.
- [x] **4. Landing Page Builder**: Live preview alongside editor, customizable colors & fonts, hero headline/subtitle/banner/highlights, 7 section types (*About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact*), add/remove/toggle/reorder sections.
- [x] **5. Dynamic Registration Form Builder**: Add/remove/reorder fields, mandatory/optional toggle, 9 core field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), custom options, and shared client + server validation.
- [x] **6. Ticket Categories & Capacity**: Multiple free ticket categories per event, per-category limits, overall capacity limit, registration start/end dates, live remaining seats, and automatic closure when sold out or expired.
- [x] **7. Publishing & Public Link**: Auto-generated unique readable slug (`/event/:slug`), publish/unpublish/close/cancel actions, public page accessible without login.
- [x] **8. Participant Registration**: Atomic seat deduction preventing overbooking, duplicate email prevention per event, unique `REG-...` ID generation, confirmation screen, and Nodemailer confirmation email (falls back to server console preview when SMTP credentials are not provided).
- [x] **9. Event Management Dashboard**: Per-event totals, category breakdown, participant search (name/email/phone/ID), filters (ticket category, registration date range), full response viewer modal, check-in toggle, CSV export, and event editing/deletion.

### Bonus Features Implemented
- [x] **2 Landing Page Templates**: *Modern* (full-bleed hero) and *Classic* (centered editorial layout).
- [x] **Drag-and-Drop Section Reordering** in addition to up/down buttons.
- [x] **Promotional Video Link & Event Gallery Images** support.
- [x] **Custom Form Validation Rules** (`minLength`, `maxLength`, numeric `min`/`max`) + **File Upload Field** type.
- [x] **Downloadable / Printable QR Code Ticket Pass** on registration confirmation and `/ticket/:registrationId`.
- [x] **Registrations-Over-Time Bar Chart** in the Event Analytics tab.
- [x] **Platform Admin Panel** (`/admin/login` and `/admin`) to view platform stats, activate/deactivate organizations, and take down/restore events.
- [x] **Automated API Integration Tests** (`server/tests/api.test.js`).

### Known Limitations & Assumptions
- **File Storage**: Uploaded files are stored on local disk under `server/uploads/`. On ephemeral cloud hosts (such as free-tier Render), uploaded files reset on container restart unless switched to persistent disk or object storage (e.g. Cloudinary/S3). Image URLs can also be pasted directly as a fallback.
- **Email Delivery**: If `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are omitted in `server/.env`, registration succeeds and logs an email preview line to the backend console instead of failing.
- **Duplicate Registrations**: Enforced per `(eventId, participantEmail)` so one email cannot consume multiple seats on the same event.

---

## Deployment Guide (Render + Vercel)

1. **Database**: Provision a free cluster on MongoDB Atlas and copy the connection string.
2. **Backend (Render)**:
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `SMTP_*` keys.
3. **Frontend (Vercel)**:
   - Root directory: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_API_URL` set to your Render backend URL (e.g., `https://eventdesk-api.onrender.com`).
   - `client/vercel.json` is preconfigured so SPA routes like `/event/:slug` resolve cleanly on direct page loads.

