# TalentBridge-AI

AI-powered dual-sided recruitment and career guidance platform.

TalentBridge-AI connects students/job seekers with recruiters using Google Gemini for intelligent resume analysis, skill-gap detection, job-specific candidate evaluation, and career guidance. It features role-based access (Student, Recruiter, Admin), private CV storage, and a secure Supabase backend.

## Features

### Student Portal
- Resume upload (PDF) and AI-powered analysis
- Match score, soft/technical skills breakdown, skill gaps & recommendations
- ATS compatibility estimate
- Job browsing and applications
- AI Career Assistant (Gemini chatbot)
- Profile management and application tracking

### Recruiter Portal
- Company profile
- Job posting and management
- Candidate applications pipeline
- AI candidate evaluation (job-specific match score + ATS score)
- Evaluation history stored in `recruiter_evaluations`
- Shortlist / status management

### Admin Portal
- Recruiter approval / rejection workflow
- User and recruiter management
- Dashboard overview

### Security & Infrastructure
- Role-based access control (`requireStudent`, `requireRecruiter`, `requireAdmin`)
- Supabase Auth + Row Level Security (RLS)
- Private Supabase Storage for CVs
- Cloudflare Turnstile CAPTCHA
- JWT session handling
- Column-level privileges and secure triggers

## Tech Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript, Chart.js, Font Awesome
- **Backend**: Node.js + Express.js
- **Database / Auth / Storage**: Supabase (PostgreSQL + Auth + Storage)
- **AI**: Google Gemini (`gemini-2.5-flash`)
- **File Handling**: Multer + pdf-parse
- **Other**: CORS, dotenv, Cloudflare Turnstile

## Prerequisites

- Node.js (v18 or higher recommended)
- npm
- A Supabase project
- A Google AI Studio / Gemini API key
- Cloudflare Turnstile site key & secret key (for CAPTCHA)

## Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/TalentBridge-AI.git
cd TalentBridge-AI
2. Install dependencies
Bash
npm install
3. Environment Variables
Create a .env file in the root directory:

Properties
# Server
PORT=3000

# Supabase
SUPABASE_URL=your_supabase_project_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_or_publishable_key
SUPABASE_SECRET_KEY=your_supabase_service_role_or_secret_key
# (Some setups use SUPABASE_SERVICE_ROLE_KEY instead of SUPABASE_SECRET_KEY)

# Google Gemini
GEMINI_API_KEY=your_gemini_api_key

# Cloudflare Turnstile (optional but recommended)
TURNSTILE_SECRET_KEY=your_turnstile_secret_key
Important: Never commit the .env file. It is already listed in .gitignore.

4. Supabase Setup (Summary)
You need the following in your Supabase project:

Tables (with RLS enabled):

profiles
resumes
analyses
jobs
applications
recruiter_evaluations
Storage:

Private bucket named resumes (10 MB limit, PDF/DOC/DOCX allowed)
Auth:

Email/Password provider enabled
Email confirmation enabled
(Optional) Cloudflare Turnstile configured in Supabase Auth settings
Functions / Triggers (already used in the project):

handle_new_user
Role protection triggers
Recruiter visibility helper functions (can_recruiter_view_applicant, can_recruiter_view_resume)
5. Run the application
Bash
npm start
# or
node server.js
Open: [localhost](http://localhost:3000/)

Project Structure (Key Files)
Text
TalentBridge-AI/
├── public/                  # Frontend
│   ├── index.html / student-dashboard.html
│   ├── assessment.html
│   ├── login.html, register-*.html, forgot-password.html
│   ├── recruiter-dashboard.html
│   ├── admin-dashboard.html
│   ├── style.css, auth.css, admin.css
│   ├── script.js, recruiter.js, admin.js
│   └── ...
├── config/
│   └── supabase.js
├── server.js                # Express backend + all API routes
├── .env                     # Local secrets (not committed)
├── package.json
└── README.md
API Overview (High Level)
POST /api/register/student
POST /api/register/recruiter
POST /api/login
POST /api/forgot-password
Student routes (protected by requireStudent)
Recruiter routes including evaluation (protected by requireRecruiter)
Admin routes for recruiter approval (protected by requireAdmin)
Resume analysis endpoints using Gemini
Notes for Developers
Frontend sends the Supabase access token in the Authorization: Bearer <token> header.
Static files are served by Express from the public/ folder.
Student AI analysis results are stored in analyses.
Recruiter job-specific evaluations are stored in recruiter_evaluations.
Recruiters must be approved by an Admin before accessing recruiter features.
License
This project is intended for educational / internship purposes.

Disclaimer: Replace all placeholder values with your own credentials. Never expose real API keys or service-role keys in the repository.