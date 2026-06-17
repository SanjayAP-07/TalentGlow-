# TalentGlow - AI Interview Preparation System

A premium, full-stack AI-driven web application that allows students and job seekers to practice technical and HR mock interviews using Google Gemini API. It features detailed scores, granular feedback, dynamic speech recognition/synthesis, and an ATS resume compatibility parser.

---

## 📂 Project Architecture

```text
Quiz Application/
├── backend/
│   ├── app.py                 # Flask server initialization & DB setup
│   ├── models.py              # SQLAlchemy database models (MySQL/SQLite)
│   ├── routes.py              # Auth, AI Mock Interviews, Resume Parser, Admin APIs
│   ├── requirements.txt       # Backend Python dependencies
│   └── .env                   # Environment configurations (Gemini API key, DB configs)
├── database/
│   └── schema.sql             # SQL DB schema & domains inserts
└── frontend/
    ├── index.html             # Client mount template
    ├── package.json           # Frontend Node dependencies
    ├── tailwind.config.js     # Tailwind CSS theme configurations
    ├── postcss.config.js      # PostCSS processor configurations
    └── src/
        ├── main.jsx           # App wrapper mounting
        ├── App.jsx            # Router and Route Protection configuration
        ├── App.css            # Custom layout overrides
        ├── index.css          # Tailwind and global variables configurations
        ├── components/
        │   └── Navbar.jsx     # Responsive header navigation with dark mode
        ├── context/
        │   └── AuthContext.jsx# Authentication session & API state provider
        └── pages/
            ├── Login.jsx      # Login and Password Reset interface
            ├── Register.jsx   # Account registration page
            ├── Dashboard.jsx  # Candidate statistics, custom SVG skill charts, history logs
            ├── InterviewSetup.jsx # Configure domain stream, difficulty, and interview mode
            ├── MockInterview.jsx # Question space, timer, STT (voice capture) and TTS
            ├── InterviewReport.jsx# Overall results dashboard and question breakdowns
            ├── ResumeAnalyzer.jsx # PDF resume parser & ATS match rating
            ├── History.jsx    # Candidate's historical practices directory
            └── AdminDashboard.jsx # Admin management center (Users deletion, Questions injection)
```

---

## 🛠️ Installation & Setup Guide

### Prerequisites
- Python 3.8+ installed.
- Node.js (v18 or higher) and npm installed.
- MySQL Server running locally.

---

### 1. Database Setup

1. Open your MySQL client and run the SQL commands defined in the schema file:
   ```sql
   SOURCE database/schema.sql;
   ```
   *Note: If MySQL is not running on your machine, the Flask backend will automatically configure and use a local SQLite database (`backend/fallback_interview.db`) so the application remains immediately runnable.*

---

### 2. Backend Configuration

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   - **Windows (PowerShell):**
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS/Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables in `backend/.env`:
   - Open `backend/.env` and insert your **Google Gemini API Key**:
     ```env
     FLASK_APP=app.py
     FLASK_ENV=development
     JWT_SECRET_KEY=super-secret-key
     GEMINI_API_KEY=YOUR_GEMINI_API_KEY
     DB_HOST=localhost
     DB_USER=root
     DB_PASSWORD=
     DB_NAME=ai_interview
     ```
5. Run the Flask server:
   ```bash
   python app.py
   ```
   The backend will boot up at `http://localhost:5000` and automatically populate initial domain values and default test accounts:
   - **Admin Account:** `admin@interview.com` / `adminpassword`
   - **User Account:** `user@interview.com` / `userpassword`

---

### 3. Frontend Configuration

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   The application will be live at `http://localhost:5173` (or check console details).

---

## 🌐 API Endpoints Checklist

| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---|
| **POST** | `/api/register` | Register new user accounts | No |
| **POST** | `/api/login` | Authenticate and retrieve JWT token | No |
| **GET** | `/api/profile` | Retrieve aggregate candidate dashboard stats | Yes |
| **GET** | `/api/domains` | Fetch available domain streams | No |
| **POST** | `/api/start-interview` | Start a practice session (generates questions) | Yes |
| **POST** | `/api/submit-answer` | Submit and evaluate response dynamically | Yes |
| **GET** | `/api/results/<id>` | Fetch detailed report of an interview | Yes |
| **POST** | `/api/upload-resume` | Extract and analyze PDF resume formatting/skills | Yes |
| **GET** | `/api/history` | List all previous practices for the user | Yes |
| **GET** | `/api/admin/users` | List all users (Admin only) | Yes |
| **DELETE**| `/api/admin/users/<id>`| Remove user and clear associated tables (Admin only) | Yes |
| **POST** | `/api/admin/questions`| Manually seed standard questions (Admin only) | Yes |
| **GET** | `/api/admin/stats` | View global platform metrics (Admin only) | Yes |

---

## 🚀 Key Features Walkthrough

1. **Dashboard & Skill Analytics**: Display metrics cards and dynamic progression bar graphs representing scores across different domains.
2. **Setup Room & Selected Modes**: Pick difficulty levels and switch between Standard, Voice AI (Text-to-Speech question reading and Speech-to-Text response capturing), or Dynamic Follow-up Mode (AI generates tailored questions sequentially based on previous responses).
3. **AI Evaluations & Scoring**: Gemini computes a score (out of 10), lists detailed candidate strengths/weaknesses, and designs suggested answers.
4. **ATS Resume Scanner**: Read PDF structure, highlight missing skill sets, measure layout ATS compatibility, and advice improvement changes.
5. **Admin Controls Console**: Manage platform usage, add standardized mock questions, and remove users.
