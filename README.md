# BriefReady 📝✨

**Turn vague client requests into structured project briefs in seconds.**

BriefReady is an AI-powered requirement analysis workspace designed specifically for freelance software engineers and small development teams. It eliminates the guesswork from client onboarding by analyzing raw text, identifying ambiguities, and generating professional clarification emails—preventing scope creep before a single line of code is written.

---

## 🚀 Features

- **Zero-Assumption AI Analysis:** Explicitly categorizes client requests into **Confirmed**, **Unclear**, and **Missing** details without hallucinating facts.
- **Split-Screen Workspace:** View the original raw client text side-by-side with the structured AI analysis.
- **Dynamic Email Generator:** Instantly generates a professional draft email to the client, with interactive controls to **Shorten**, **Lengthen**, or **Regenerate** the tone.
- **Persistent Project History:** Secure user authentication allows engineers to save, track, and revisit past client briefs.
- **Secure & Rate-Limited:** Industry-standard JWT authentication, password hashing, and API rate limiting to prevent abuse.

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **AI Engine:** Google Gemini API
- **Authentication:** JSON Web Tokens (JWT), Bcrypt

---

## 📁 Project Structure

```text
brief-ready/
├── backend/
│   ├── config/         # Database connection (PostgreSQL)
│   ├── controller/     # Business logic (Auth, Briefs)
│   ├── middleware/     # Auth guards, Rate limiters
│   ├── routes/         # API endpoint definitions
│   ├── app.js          # Express app configuration
│   └── server.js       # Server entry point
├── frontend/           # React.js application
└── README.md
