<![CDATA[# TutorCross — EdTech Platform

> **Gamified AI-powered e-learning platform** with role-based dashboards for students, production/referral partners, and administrators.  
> Live domain: `wisdomtower.tech`

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Data Models](#data-models)
- [API Route Map](#api-route-map)
- [Role-Based Access Control](#role-based-access-control)
- [Frontend Components](#frontend-components)
- [Testing](#testing)
- [Production Deployment](#production-deployment)
- [Logging & Monitoring](#logging--monitoring)
- [Support & Contact](#support--contact)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                       wisdomtower.tech (HTTPS)                      │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   ┌─────────────────────┐          ┌──────────────────────────┐    │
│   │   React / Vite SPA  │  ◄────►  │  Django REST Framework   │    │
│   │   (Tailwind CSS)    │  Token   │  Token Authentication    │    │
│   │                     │  Auth    │                          │    │
│   │  • App.jsx          │          │  • edu_app/views.py      │    │
│   │  • AdminDashboard   │          │  • authentication/       │    │
│   │  • ProductionDash   │          │  • ai_services.py        │    │
│   │  • SignupView       │          │                          │    │
│   └─────────────────────┘          └────────────┬─────────────┘    │
│                                                  │                  │
│                              ┌───────────────────┼──────────┐      │
│                              │                   │          │      │
│                         ┌────▼────┐    ┌────────▼───┐  ┌───▼───┐  │
│                         │ SQLite  │    │  Gemini AI  │  │Telegram│  │
│                         │ / PgSQL │    │  (google-   │  │  Bot   │  │
│                         │         │    │   genai)    │  │  API   │  │
│                         └─────────┘    └────────────┘  └───────┘  │
│                                                                     │
│   Render (Gunicorn + WhiteNoise)                                   │
└─────────────────────────────────────────────────────────────────────┘
```

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 4, Tailwind CSS 3, Lucide React icons |
| **Backend** | Django 4.2, Django REST Framework 3.14 |
| **Database** | SQLite (dev) / PostgreSQL (prod via `dj-database-url`) |
| **AI** | Google Gemini API (`google-genai`) |
| **Auth** | DRF Token Authentication + Session Authentication |
| **Static Assets** | WhiteNoise with compressed manifest |
| **WSGI Server** | Gunicorn |
| **Hosting** | Render |

---

## Project Structure

```
edu tech/
├── manage.py                       # Django management script
├── Procfile                        # Render deployment (Gunicorn)
├── requirements.txt                # Python dependencies
├── db.sqlite3                      # Local development database
│
├── elearning_project/              # Django project config
│   ├── settings.py                 # Settings (DB, auth, logging, CORS)
│   ├── urls.py                     # Root URL config + health check + error handlers
│   └── wsgi.py                     # WSGI entrypoint
│
├── tutor_cross/                    # Production WSGI adapter
│   └── wsgi.py                     # Gunicorn-targeted WSGI
│
├── edu_app/                        # Core application
│   ├── models.py                   # CustomUser, Subject, Chapter, Question, Badge, etc.
│   ├── views.py                    # All API views (student, admin, production)
│   ├── serializers.py              # DRF serializers
│   ├── urls.py                     # App-level URL routing
│   ├── admin.py                    # Django admin registration
│   ├── ai_services.py             # Gemini AI integration (Socratic chat, diagnostics)
│   ├── forms.py                    # Django forms
│   ├── tests.py                    # 47-test regression suite
│   └── templates/                  # Server-rendered HTML templates
│
├── authentication/                 # Auth module
│   ├── views.py                    # ManualRegisterView, LoginView
│   ├── serializers.py              # Registration + login serializers
│   └── urls.py                     # /api/auth/ routes
│
├── frontend/                       # React SPA
│   ├── package.json                # Node dependencies & scripts
│   ├── vite.config.js              # Vite configuration
│   ├── tailwind.config.js          # Tailwind CSS configuration
│   └── src/
│       ├── main.jsx                # React DOM entry
│       ├── index.css               # Global styles
│       ├── App.jsx                 # Main router, auth, role-based layout
│       ├── SignupView.jsx          # Student registration with demographics
│       ├── StudyDashboard.jsx      # Subject/chapter dashboard for students
│       ├── ChapterDetail.jsx       # Chapter content viewer
│       ├── ChapterHubModal.jsx     # Chapter hub modal (lessons, quiz, notes)
│       ├── QuizView.jsx            # Quiz interface with grading
│       ├── ReceiptUploadModal.jsx  # Payment receipt upload form
│       ├── FloatingAITutor.jsx     # AI tutor floating widget
│       ├── AdminDashboard.jsx      # Master admin control panel
│       └── ProductionDashboard.jsx # Influencer/partner referral dashboard
│
├── static/                         # Static assets (images, CSS)
├── templates/                      # Global Django templates
└── media/                          # User-uploaded files (receipts, notes)
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |
| Git | 2.x |

---

## Local Development Setup

### 1. Clone & Virtual Environment

```bash
git clone <repo-url> "edu tech"
cd "edu tech"

# Create and activate virtual environment
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS/Linux
source .venv/bin/activate
```

### 2. Install Backend Dependencies

```bash
pip install -r requirements.txt
```

### 3. Environment File

Create a `.env` file in the project root:

```env
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
GEMINI_API_KEY=your-gemini-api-key
```

### 4. Database Setup

```bash
python manage.py migrate
python manage.py createsuperuser    # Create an admin account
```

### 5. Run Django Backend

```bash
python manage.py runserver
# Starts at http://127.0.0.1:8000
```

### 6. Install & Run Frontend

```bash
cd frontend
npm install
npm run dev
# Starts at http://localhost:5173
```

### 7. Access the App

| URL | Purpose |
|---|---|
| `http://localhost:5173` | React frontend (development) |
| `http://127.0.0.1:8000` | Django backend / template views |
| `http://127.0.0.1:8000/admin/` | Django admin panel |
| `http://127.0.0.1:8000/health/` | Health check endpoint |

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SECRET_KEY` | Yes | Insecure dev key | Django secret key — **must change for production** |
| `DEBUG` | No | `False` | Set to `True` for local development |
| `ALLOWED_HOSTS` | No | `wisdomtower.tech,...` | Comma-separated list of allowed hostnames |
| `DATABASE_URL` | No | `sqlite:///db.sqlite3` | PostgreSQL connection string for production |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key for AI tutoring features |

---

## Data Models

### `CustomUser` (extends `AbstractUser`)

| Field | Type | Description |
|---|---|---|
| `age` | IntegerField | Student age |
| `school_name` | CharField | School or university name |
| `region` | CharField | Geographic region |
| `is_vip` | BooleanField | Unlocked on payment approval |
| `grade_tier` | CharField | `Grade 12`, `Freshman`, or `Remedial` |
| `discovery_channels` | JSONField | How the user found the platform |
| `gender` | CharField | User gender |
| `referral_code` | CharField | Auto-generated unique code (e.g., `TC-USERNAME-123`) |
| `referred_by_code` | CharField | Referral code used during registration |
| `telegram_handle` | CharField | Telegram username for payment comms |
| `role` | CharField | `student`, `production`, or `admin` |
| `referral_clicks` | IntegerField | Click count on user's referral link |

### Other Models

| Model | Purpose |
|---|---|
| `ReferralPartner` | Named production partners with custom referral codes |
| `Subject` | Academic subjects (e.g., "Mathematics", "Biology") |
| `Chapter` | Ordered chapters within a subject (content, video, notes) |
| `Question` | MCQ questions with 4 options per chapter |
| `Badge` | Achievement badges awarded at XP thresholds |
| `UserProgress` | XP, level, streak, completed chapters, unlocked badges |
| `QuizAttempt` | Quiz score history per user per chapter |
| `TransactionReceipt` | Payment receipts with approval workflow (`PENDING`→`APPROVED`/`REJECTED`) |

### Signals

| Signal | Trigger | Action |
|---|---|---|
| `pre_save` on `CustomUser` | Before any user save | Auto-generates unique `referral_code` if empty |
| `post_save` on `CustomUser` | After any user save | Creates `UserProgress` record if missing |
| `save` on `TransactionReceipt` | When status changes to `APPROVED` | Sets `user.is_vip = True` |

---

## API Route Map

### Authentication (`/api/auth/`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register/manual/` | Public | Register a new user with demographics |
| `POST` | `/api/auth/login/` | Public | Login (username or email) → returns token |

**Register Request Body:**
```json
{
  "username": "student1",
  "password": "SecurePass123!",
  "first_name": "Abebe",
  "age": 18,
  "school_name": "Addis Ababa University",
  "email": "student@example.com",
  "grade_tier": "Freshman",
  "region": "Addis Ababa",
  "gender": "Male",
  "discovery_channels": ["YouTube", "Friend"],
  "referred_by_code": "TC-PARTNER-001",
  "telegram_handle": "@student1"
}
```

**Login/Register Response:**
```json
{
  "token": "abc123...",
  "user": {
    "id": 1,
    "username": "student1",
    "is_vip": false,
    "is_staff": false,
    "role": "student",
    "referral_code": "TC-STUDENT1-482",
    ...
  }
}
```

---

### Student Endpoints (Token Required)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/subjects/` | List all subjects |
| `GET` | `/api/subjects/<id>/` | Subject detail with chapters |
| `GET` | `/api/chapters/<id>/` | Chapter content, video, notes |
| `GET` | `/api/chapters/<id>/quiz/` | Get random quiz questions for chapter |
| `POST` | `/api/chapters/<id>/quiz/` | Submit quiz answers → grading + XP |
| `GET` | `/api/profile/` | User profile, progress, badges, streak |
| `POST` | `/api/transaction/submit/` | Submit payment reference number |
| `POST` | `/api/transaction/upload/` | Upload payment screenshot |
| `GET` | `/api/transaction/status/` | Check payment approval status |
| `POST` | `/api/ai/diagnostic/` | AI-powered exam diagnostic analysis |
| `POST` | `/api/ai/socratic-chat/` | Socratic AI tutor conversation |

---

### Admin Endpoints (Staff Only — `is_staff=True`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/dashboard/` | Consolidated admin metrics (demographics, transactions, referrals) |
| `GET` | `/api/admin/receipts/` | List all pending transaction receipts |
| `POST` | `/api/admin/receipts/<id>/approve/` | Approve receipt → user becomes VIP |
| `POST` | `/api/admin/receipts/<id>/reject/` | Reject receipt |
| `POST` | `/api/admin/subjects/` | Create a new subject |
| `POST` | `/api/admin/chapters/` | Create a new chapter |
| `POST` | `/api/admin/questions/` | Create a new quiz question |
| `POST` | `/api/admin/generate-explanation/` | AI-generate explanation for a question |
| `GET` | `/api/admin/referral-analytics/` | Production partner referral performance |
| `GET` | `/api/admin/demographics-analytics/` | Student demographic breakdown |
| `POST` | `/api/admin/simulate-telegram-payment/` | Simulate a Telegram payment for testing |

---

### Production Partner Endpoints (`role='production'`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/production/metrics/` | Partner's referral metrics + referred student list |

---

### Referral Tracking (Public)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/referral/click/?code=<CODE>` | Increment click counter for referral code |

---

### System

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health/` | Public | Returns `{"status": "healthy", "database": "available"}` |

---

## Role-Based Access Control

```
┌──────────────────────────────────────────────────────────┐
│                    Login (POST /api/auth/login/)          │
│                    Returns { token, user }                │
└────────────────────────┬─────────────────────────────────┘
                         │
          ┌──────────────┼───────────────────┐
          │              │                   │
    ┌─────▼─────┐  ┌─────▼──────┐   ┌───────▼────────┐
    │  Student   │  │ Production │   │     Admin      │
    │ role=      │  │ role=      │   │ is_staff=True  │
    │ 'student'  │  │'production'│   │ role='admin'   │
    └─────┬──────┘  └─────┬──────┘   └───────┬────────┘
          │               │                  │
    ┌─────▼──────┐  ┌─────▼──────┐   ┌──────▼─────────┐
    │ App.jsx    │  │ Production │   │ AdminDashboard │
    │ (Syllabus, │  │ Dashboard  │   │ (Content CMS,  │
    │  AI Lab,   │  │ (Referral  │   │  Demographics, │
    │  Quizzes,  │  │  metrics,  │   │  Transactions, │
    │  Payments) │  │  students) │   │  Referrals)    │
    └────────────┘  └────────────┘   └────────────────┘
```

### Permission Classes

| Class | Guards | Used On |
|---|---|---|
| `IsAdminUser` (DRF built-in) | `is_staff == True` | All `/api/admin/*` endpoints |
| `IsStudentUserOrAdmin` | `role == 'student'` or `is_staff` | Student content endpoints |
| `IsAuthenticated` (DRF built-in) | Any logged-in user | Profile, transactions |

### Frontend Routing Logic (`App.jsx`)

1. If `user.is_staff === true` → renders `<AdminDashboard />` exclusively
2. If `user.role === 'production'` → renders `<ProductionDashboard />` exclusively
3. Otherwise → renders student layout (Syllabus, AI Lab, Leaderboard, Profile)

---

## Frontend Components

| Component | File | Purpose |
|---|---|---|
| `App` | `App.jsx` | Main router, auth state, role-based layout, navigation |
| `SignupView` | `SignupView.jsx` | Dynamic registration form with grade tier conditional fields |
| `StudyDashboard` | `StudyDashboard.jsx` | Subject listing with progress cards |
| `ChapterDetail` | `ChapterDetail.jsx` | Chapter content viewer |
| `ChapterHubModal` | `ChapterHubModal.jsx` | Full modal for lessons, notes, quiz launcher |
| `QuizView` | `QuizView.jsx` | Interactive MCQ quiz with instant grading |
| `ReceiptUploadModal` | `ReceiptUploadModal.jsx` | Payment receipt upload with Telegram bot link |
| `FloatingAITutor` | `FloatingAITutor.jsx` | Persistent AI tutor chat widget |
| `AdminDashboard` | `AdminDashboard.jsx` | Admin control panel (CMS, analytics, approvals) |
| `ProductionDashboard` | `ProductionDashboard.jsx` | Partner referral analytics dashboard |

---

## Testing

### Run the Full Test Suite

```bash
python manage.py test
# or with verbosity
python manage.py test --verbosity 2
```

### Test Coverage (47 Tests)

| Test Class | Count | Scope |
|---|---|---|
| `AdminDashboardExclusiveCapabilitiesTests` | 5 | Admin dashboard API, demographics, referrals, Telegram sim |
| `AnalyticsFlowTests` | 2 | Profile aggregation, quiz attempt logging |
| `LeaderboardFlowTests` | 2 | Leaderboard ranking, auth guards |
| `LessonFlowTests` | 3 | Lesson rendering, empty notes, auth redirect |
| `ProductionDeploymentHealthCheckTests` | 1 | `/health/` endpoint verification |
| `ProductionTeamReferralAnalyticsTests` | 4 | Partner metrics, role restrictions, click tracking |
| `ProfileAndBadgesFlowTests` | 2 | Profile data, badge unlocks |
| `QuizFlowTests` | 4 | Quiz loading, grading, level-up, auth guard |
| `RegistrationFlowTests` | 3 | Registration success, validation, form GET |
| `SearchFlowTests` | 3 | Subject/chapter search, no results |
| `StreakFlowTests` | 4 | Consecutive streak, first login, reset, same-day |
| `StudentOnboardingReferralCaptureTests` | 1 | Demographics capture + referral linking |
| `SubjectDetailFlowTests` | 3 | Subject detail, 404, auth redirect |
| `TransactionReceiptFlowTests` | 10 | Payment CRUD, approval→VIP, AI endpoints, admin panel |

---

## Production Deployment

### Render Configuration

1. **Create a Web Service** on Render connected to your GitHub repository.

2. **Build Command:**
   ```bash
   pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate
   ```

3. **Start Command** (from `Procfile`):
   ```
   web: gunicorn tutor_cross.wsgi:application --log-file -
   ```

4. **Environment Variables** (set in Render dashboard):

   | Key | Value |
   |---|---|
   | `SECRET_KEY` | Generate with `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"` |
   | `DATABASE_URL` | PostgreSQL connection string (provided by Render) |
   | `DEBUG` | `False` |
   | `ALLOWED_HOSTS` | `wisdomtower.tech,www.wisdomtower.tech,<service>.onrender.com` |
   | `GEMINI_API_KEY` | Your Google Gemini API key |
   | `PYTHON_VERSION` | `3.11.6` |

5. **Custom Domain:** Add `wisdomtower.tech` in Render → Settings → Custom Domains. Configure DNS:
   - `A` record pointing to Render's IP
   - `CNAME` for `www` pointing to `<service>.onrender.com`

### Frontend Build for Production

```bash
cd frontend
npm run build
# Output: frontend/dist/
```

The built React assets should be served by your domain or integrated via Django's static file pipeline.

### Static Files Pipeline

```
WhiteNoise (middleware) → CompressedManifestStaticFilesStorage
├── Serves /static/ assets with cache headers
├── Gzip + Brotli compression
└── Content-addressed filenames for cache busting
```

> **Note:** During test runs, `CompressedManifestStaticFilesStorage` is bypassed (via `'test' not in sys.argv` check in `settings.py`) to avoid manifest errors when assets haven't been collected.

---

## Logging & Monitoring

### Structured Logging

All log output follows this format for easy parsing in Render's log stream:

```
[2026-08-10 14:00:00] ERROR edu_app views.handle_approve:271 — Receipt approval failed
```

| Logger | Level | Purpose |
|---|---|---|
| `django` | INFO | General Django activity |
| `django.request` | ERROR | Unhandled request exceptions |
| `django.security` | WARNING | CSRF failures, suspicious requests |
| `edu_app` | INFO | Application events (quiz grading, approvals) |
| `authentication` | INFO | Login/register activity |

### Security Headers (Production)

When `DEBUG=False`, the following are active:

- `X-Frame-Options: DENY` — clickjacking protection
- `X-Content-Type-Options: nosniff` — MIME sniffing prevention
- `X-XSS-Protection: 1; mode=block` — XSS filter
- CSRF and session cookies set to `Secure` (HTTPS only)

### Error Handling

| Endpoint | Response |
|---|---|
| Any 404 | Dark-mode "Lost in Space?" page with dashboard link |
| Any 500 | Dark-mode "System Outage" page — no stack traces exposed |
| `/health/` | `{"status": "healthy", "database": "available"}` (200) or `{"status": "unhealthy"}` (503) |

---

## Support & Contact

| Channel | Link |
|---|---|
| **Telegram Bot** | [@eduflow_pay_bot](https://t.me/eduflow_pay_bot) |
| **Payment Support** | Contact via Telegram bot for transaction approvals |
| **Platform** | [wisdomtower.tech](https://wisdomtower.tech) |

---

## License

All rights reserved © 2026 TutorCross EdTech Platform.
]]>
