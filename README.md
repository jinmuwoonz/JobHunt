# JobHunt — Full-Stack Job Board & Recruitment Platform

[![Python](https://img.shields.io/badge/Python-3.8%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)](https://getbootstrap.com/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)

A full-stack **Flask + React** job board and hiring management platform featuring **role-based portals** for job seekers, employers, and administrators, document-backed account verification, resume/application tracking, real-time notifications, and **MySQL stored procedures and triggers** for transactional integrity and audit logging.

> *"Connecting talent with opportunity through clean design, verified accounts, and an organized hiring workflow."*

---

## Application Preview

### Landing Hero
![JobHunt Landing Hero](docs/screenshots/home-hero.png)

### Job Discovery, Applicant Tracking & Employer Portal

| Explore & Filter Jobs | Job Details & Employer Info |
| :---: | :---: |
| ![Explore & Filter Jobs](docs/screenshots/explore-jobs.png) | ![Job Details & Employer Info](docs/screenshots/job-details.png) |

| My Applications & Live Notifications | Employer Dashboard |
| :---: | :---: |
| ![My Applications & Live Notifications](docs/screenshots/my-applications.png) | ![Employer Dashboard](docs/screenshots/employer-dashboard.png) |

### Admin Console
![JobHunt Admin Console](docs/screenshots/admin-console.png)

### About & Team
![JobHunt About & Team](docs/screenshots/about-team.png)

---

## Key Capabilities

### Job Seekers (Applicants)
* **Job Discovery & Filtering (`ExploreJobs`, `JobDetails`):** Browse open job listings, search by job title or company, filter by employment type (*Full-time*, *Part-time*, *Contract*, *Internship*, *Remote*), and inspect full job descriptions, requirements, salary ranges, and employer info.
* **Resume & Application Submission (`ApplicationForm`):** Apply to open listings with uploaded resume documents and cover letters, with duplicate-application protection and re-application checks.
* **Application Tracking (`MyApplications`):** Monitor application statuses (*Pending*, *Accepted*, *Rejected*, *Withdrawn*), withdraw active applications, and soft-delete past entries.
* **Applicant Profile & Notifications (`Profile`, `Navbar`):** Manage skills, education, work experience, bio, location, and profile picture uploads, paired with an in-app notification feed for welcome messages, rejections (with employer feedback), and removed job postings.

### Employers
* **Employer Dashboard (`EmployerDashboard`):** Real-time overview cards displaying total posted jobs, active listings, received applications, pending reviews, recent applications, and active job shortcuts.
* **Job Posting Management (`PostJobForm`, `MyPostedJobs`):** Create, edit, open/close, and delete job postings with validation on salary ranges, employment types, and requirements.
* **Applicant Review Workflow (`ViewApplicants`):** Inspect candidate profiles, view uploaded resumes and cover letters, filter applications by date, and accept or reject candidates with feedback reasons.
* **Business Profile & Account Lifecycle (`EmployerProfile`):** Manage company title, description, website, year founded, position title, profile picture, and safe account deletion checks (preventing deletion while open jobs remain).

### Administration & Database Integrity
* **Admin Verification Console (`AdminConsole`):** Dedicated administrator portal with user statistics, applicant/employer tabs, search and date-range filters, verification document review, and user status approval (*Pending*, *Verified*, *Rejected*).
* **Role-Based Access Control (`decorators.py`):** Route-level guards (`applicant_required`, `employer_required`, `verified_required`, and `admin_required`) backed by `Flask-Login` session management.
* **MySQL Stored Procedures & Triggers (`jobhunt_triggers_storedproc_script.sql`):**
  * `create_user` & `process_user_approval` — atomic multi-table user creation and audited admin status transitions.
  * `insert_jobaudit_update` & `insert_jobaudit_delete` — automatic before/after audit logging of job edits, status changes, and deletions into `jobaudit`.
  * `insert_notification_to_applicants` & `insert_rejected_notification_to_applicant` — automatic applicant notifications when a job is deleted or an application is rejected.
  * `decrement_no_applicants` — automatic applicant counter synchronization upon application removal.

---

## Architecture Diagram

```mermaid
flowchart TD
    APPLICANT["Job Seekers & Visitors (Explore, Apply, Track, Profile)"]
    EMPLOYER["Employers (Dashboard, Post Jobs, Review Applicants)"]
    ADMIN_USER["Administrators (Account Verification & Audit Logs)"]

    subgraph REACT["React 19 SPA (Bootstrap 5 + Framer Motion + React Router)"]
        UI["Role-Aware Views & Components (client/src/components)"]
    end

    subgraph FLASK["Flask 3.1 REST API (Blueprints + Service Layer)"]
        ROUTES["API Blueprints (/api/auth, /api/jobs, /api/dashboard, /api/profile, /api/admin, /api/notifications)"]
        GUARDS["Auth & Role Decorators (Flask-Login, verified_required, role guards)"]
        SERVICES["Domain Services (auth, jobs, dashboard, my_applications, profile, notification, admin)"]
    end

    DB["MySQL 8.0+ Database (10 Tables + Stored Procedures + Audit/Notification Triggers)"]
    STORAGE["Local Upload Storage (Resumes, Profile Pictures & Verification Docs)"]

    APPLICANT --> UI
    EMPLOYER --> UI
    ADMIN_USER --> UI
    UI -->|"REST / JSON + Session Cookies"| ROUTES
    ROUTES --> GUARDS
    GUARDS --> SERVICES
    SERVICES --> DB
    SERVICES --> STORAGE
```

---

## Core Domain Model

| Model / Table | Responsibility |
| :--- | :--- |
| `User` (`user`) | Base account record (`first_name`, `middle_name`, `last_name`, `email`, `phone_number`, `hashed_password`, `verification_doc`, `user_type` `A`/`E`, `status` `Pending`/`Verified`/`Rejected`). |
| `Applicant` (`applicant`) | Extended job seeker profile (`about`, `skills`, `location`, `education`, `experiences`) linked 1:1 with `user`. |
| `Employer` (`employer`) | Extended company profile (`business_title`, `business_description`, `business_website`, `year_founded`, `position_title`) linked 1:1 with `user`. |
| `JobType` (`jobtype`) | Employment classifications (*Full-time*, *Part-time*, *Contract*, *Internship*, *Remote*). |
| `Job` (`job`) | Employer job listings (`title`, `description`, `requirements`, `location`, `employment_type`, `salary_range`, `status`, `no_of_applicants`). |
| `JobApplication` (`jobapplication`) | Candidate submissions (`job_id`, `applicant_id`, `status`, `resume_file`, `cover_letter`, `reason`, soft-delete flags). |
| `Notification` (`notification`) | In-app alerts (`Welcome`, `Job`, `Applicant`, `Application`) with read state and timestamps. |
| `Admin` (`admin`) | Administrator credentials linked to performed user verification audits. |
| `JobAudit` (`jobaudit`) | Trigger-populated history of job updates, status transitions, and deletions. |
| `UserStatusAudit` (`userstatusaudit`) | Stored-procedure-populated audit trail of admin approval and rejection actions. |

---

## Repository Structure

```text
JobHunt/
├── .env.example                                       # Environment template (Flask + MySQL + upload paths)
├── README.md                                          # Project documentation & visual showcase
├── config.py                                          # Flask & SQLAlchemy environment configuration
├── requirements.txt                                   # Python 3.8+ & Flask 3.1 dependencies
├── run.py                                             # Application entry point
├── app/
│   ├── __init__.py                                    # App factory, CORS, SQLAlchemy, Migrate & LoginManager setup
│   ├── decorators.py                                  # Role & verification route guards
│   ├── forms.py                                       # Form helpers & validation
│   ├── models.py                                      # SQLAlchemy ORM models (10 domain & audit tables)
│   ├── utils.py                                       # Secure upload naming & user name helpers
│   ├── routes/                                        # Flask API blueprints (auth, jobs, dashboard, profile, admin, notification, my_applications, home)
│   ├── services/                                      # Business logic & file-handling service layer
│   ├── sql_script/
│   │   └── jobhunt_triggers_storedproc_script.sql     # Seed job types, stored procedures & MySQL triggers
│   └── static/uploads/                                # Local upload targets (profilepics, resumes, verificationdocs)
├── client/
│   ├── package.json                                   # React 19, Bootstrap 5, Framer Motion & React Router dependencies
│   └── src/
│       ├── App.js                                     # Client routing, session checks & role guards
│       ├── assets/images/                             # Pixel-art team avatars
│       └── components/                                # Landing, ExploreJobs, JobDetails, Profile, EmployerDashboard, AdminConsole, About, etc.
├── docs/
│   └── screenshots/                                   # Application screenshots for documentation
└── migrations/                                        # Alembic / Flask-Migrate schema migration history
```

---

## How to Run Locally

### Prerequisites
* **Python 3.8+**
* **Node.js 16+** and **npm**
* **MySQL 8.0+**

### 1. Clone the Repository
```bash
git clone https://github.com/jinmuwoonz/JobHunt.git
cd JobHunt
```

### 2. Set Up the Backend (Flask)
Create and activate a virtual environment, then install Python dependencies:

```powershell
# Windows (PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Update `.env` with your local secret key and MySQL credentials:
```ini
FLASK_APP=run.py
FLASK_ENV=development
DEBUG=True

SECRET_KEY=your-secret-key-here
DATABASE_URL=mysql+pymysql://username:password@localhost/jobhunt_db

UPLOAD_PROFILE_PICS=app/static/uploads/profilepics
UPLOAD_FOLDER_RESUME=app/static/uploads/resumes
UPLOAD_VERIFICATION_DOCS=app/static/uploads/verificationdocs
```

### 4. Initialize the Database, Migrations & SQL Script
Create the `jobhunt_db` schema in MySQL:
```sql
CREATE DATABASE jobhunt_db;
```

Apply all database migrations:
```bash
flask db upgrade
```

Run the SQL script to seed `jobtype` records and install the stored procedures and triggers:
```bash
mysql -u your_username -p jobhunt_db < app/sql_script/jobhunt_triggers_storedproc_script.sql
```

*(Optional)* Insert an administrator account so you can access the Admin Console:
```sql
INSERT INTO jobhunt_db.admin (username, password) VALUES ('admin', 'admin123');
```

### 5. Set Up the Frontend (React)
In a **second terminal**:
```bash
cd client
npm install
```

### 6. Start Both Servers
* **Terminal 1 (Flask Backend — `http://127.0.0.1:5000`):**
  ```bash
  python run.py
  ```
* **Terminal 2 (React Frontend — `http://localhost:3000`):**
  ```bash
  cd client
  npm start
  ```

The React dev server automatically proxies API calls to `http://127.0.0.1:5000`.

---

## Authors

Built by **Daniel Atega**, **Bobby Daga**, **Mark Reyes**, and **Rhon Marino**.
