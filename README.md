# 🇮🇳 Bharat E-Grievance System (Jan Samadhaan)

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.3-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-green?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.18-gray?style=for-the-badge&logo=express)](https://expressjs.com/)
[![Google Gemini AI](https://img.shields.io/badge/Google_Gemini-1.5_%2F_2.0_Flash-orange?style=for-the-badge&logo=google)](https://ai.google.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_%2F_Embedded-brightgreen?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

> **Jan Samadhaan (भारत ई-शिकायत प्रणाली)** is an AI-powered, production-grade civic tech platform that bridges the gap between Indian citizens and municipal authorities. Built with **Node.js, Express.js, React 19, Next.js 16**, and **Google Gemini AI**, it eliminates bureaucratic inertia with multilingual voice reporting, automated hazard triage, spatial duplicate prevention, and open government transparency.

---

## 🌟 Key Architectural Innovations

### 1. 🤖 Dual-Engine AI Triage & Tactical Action Plans
- **Google Gemini AI (1.5 / 2.0 Flash) & Local NLP Engine**: Analyzes complaints in natural language, automatically detects life-threatening hazards (e.g. fallen live wires, gas leaks, road collapse), scores priority from **P1 (Emergency - 2h SLA)** to **P10 (Low - 7d SLA)**, and routes them to the correct municipal department.
- **Official Decision Support (DSS)**: Generates a concrete 1-2 sentence tactical action plan and recommended emergency gear for municipal field crews.
- **Self-Healing Fallback**: If internet connectivity is interrupted or API quotas are exceeded, the high-precision Local Bilingual NLP Classifier immediately takes over with zero downtime.

### 2. 🎙️ Multilingual Voice Reporting (13 Indian Languages)
- Real-time in-browser speech recognition and audio waveform visualization supporting **Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, and English**.
- Automatic translation converts dialectal submissions into structured English reports for official processing while keeping the original submission intact.

### 3. 📍 Spatial Clustering & Haversine Duplicate Prevention
- Pinned incident geolocation with reverse geocoding.
- **Haversine Distance Algorithm** scans nearby ward records within a 50m radius.
- **Citizen Endorsement System**: Citizens can 1-click upvote and endorse an existing nearby issue, boosting its municipal urgency without creating duplicate paperwork.

### 4. 🗺️ Interactive Live Civic Map
- Real-time city-wide visualization of active and resolved issues.
- Color-coded severity pins (**Red = P1/P2 Emergency**, **Yellow = In Progress**, **Green = Resolved**).
- Filter by municipal sector (Power, Water, Sanitation, Public Works, Health) and status.

### 5. 🏛️ Official Command Center & Accountability
- **Real-Time SLA Countdown Clocks**: Pulsing emergency badges when issues approach or breach mandated resolution deadlines.
- **Department Re-routing Audit Trail**: Department heads can transfer misrouted cases with formal reasoning, recorded permanently in the transfer ledger.
- **Proof-of-Resolution Verification**: Requires officials to submit corrective action notes and photographic resolution proof before marking cases closed.
- **1-Click CSV Export**: Instant municipal report generation for administrative reviews.

### 6. 📊 Public Transparency & Leaderboard
- Public government accountability portal showcasing municipal performance.
- Department ranking leaderboard sorted by completion rates and SLA compliance.
- Verified citizen satisfaction ratings (1 to 5 stars with commentary).

### 7. 💾 Self-Healing Dual-Mode Database
- **Cloud & Local**: Seamlessly connects to MongoDB Atlas or local daemon when configured.
- **Zero-Config Hackathon Mode**: Automatically spins up **`MongoMemoryServer`** if Atlas credentials fail or network is offline, pre-seeding realistic complaints and officials so judges and recruiters can run and evaluate the application instantly.

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph Client ["Next.js 16 + React 19 Frontend (Port 3000)"]
        Hero["Hero & Metric Counters"]
        Wizard["Grievance Wizard (Voice + Map + Media)"]
        CivicMap["Interactive Civic Issues Map"]
        Transparency["Public Transparency Leaderboard"]
        Tracking["Resolution Stepper & Rating Widget"]
        OfficialPortal["Official Command Center & DSS"]
    end

    subgraph Server ["Express.js API Engine (Port 5000)"]
        Gateway["REST API Gateway & Morgan Logging"]
        Auth["Citizen OTP & Official JWT Auth"]
        ComplaintEngine["Grievance Controller & Exporter"]
        AIEngine["Gemini AI + Bilingual Local NLP Classifier"]
        GeoEngine["Haversine Duplicate Detection"]
        SLAEngine["Dynamic SLA Escalation Engine"]
        MailHub["Unified Email Transport (SMTP / Resend / Mock)"]
    end

    subgraph Data ["Resilient Storage"]
        Atlas["MongoDB Atlas (Primary)"]
        MemDB["MongoMemoryServer (Embedded Failover)"]
    end

    Client <-->|REST / Multipart API| Gateway
    Gateway --> Auth
    Gateway --> ComplaintEngine
    ComplaintEngine --> AIEngine
    ComplaintEngine --> GeoEngine
    ComplaintEngine --> SLAEngine
    ComplaintEngine --> MailHub
    Auth & ComplaintEngine --> Atlas
    Auth & ComplaintEngine -.->|Failover| MemDB
```

---

## ⚡ Quick Start (1-Command Launch)

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Installation & Run

1. **Clone the repository**:
   ```bash
   git clone https://github.com/NishantJha958/jansamadhaan.git
   cd jansamadhaan
   ```

2. **Launch Both Frontend & Backend with 1 Command**:
   ```bash
   npm run dev
   ```

   - **Citizen Portal**: [http://localhost:3000](http://localhost:3000)
   - **Official Command Center**: [http://localhost:3000/official](http://localhost:3000/official)
   - **Backend API Server**: [http://localhost:5000](http://localhost:5000)
   - **Health & Diagnostic Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

*(The server will automatically detect database availability and self-heal with embedded MongoDB if no cluster is configured.)*

---

## 🔑 Pre-Seeded Demo Credentials

For quick evaluation during hackathons and recruitment demos, one-click demo buttons are provided on the login page:

| Role | Username / Email | Password | Department |
| :--- | :--- | :--- | :--- |
| **System Administrator** | `admin@gov.in` | `Admin@123` | General Administration (All Sectors) |
| **Water Supply Manager** | `water.official` | `Water@123` | Water Supply & Sewage Dept |
| **Power Dept Manager** | `power.official` | `Power@123` | Power & Electrical Dept |
| **Public Works Manager** | `roads.official` | `Roads@123` | Roads & Infrastructure Dept |
| **Sanitation Manager** | `sanitation.official` | `Sanit@123` | Sanitation & Waste Dept |
| **Health Dept Manager** | `health.official` | `Health@123` | Health & Medical Services Dept |
| **Demo Citizen Login** | Any phone (e.g. `9876543210`) | OTP: `123456` | Citizen Portal |

---

## 🌐 API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server uptime, database mode, and AI service diagnostics |
| `POST` | `/api/citizen/send-otp` | Generate and dispatch 6-digit verification code |
| `POST` | `/api/citizen/verify-otp` | Authenticate citizen phone via OTP (Universal demo: `123456`) |
| `POST` | `/api/submit_complaint` | File grievance with photo/video, geo-tagging, and AI triage |
| `GET` | `/api/complaints` | Retrieve grievances (filterable by department, status, priority) |
| `GET` | `/api/complaint/:id` | Full incident dossier with transfer history and SLA status |
| `POST` | `/api/complaint/:id/update` | Update workflow status, forward department, or attach resolution proof |
| `POST` | `/api/complaint/:id/upvote` | Citizen endorsement / priority booster |
| `POST` | `/api/check_duplicates` | Spatial scan for nearby grievances within radius (Haversine) |
| `GET` | `/api/public/map-complaints` | Geotagged feed for the interactive civic heatmap |
| `GET` | `/api/analytics/dashboard` | City-wide performance metrics, department leaderboard, and ratings |
| `GET` | `/api/complaints/export/csv` | Download complete municipal records in CSV format |

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, Vanilla CSS Custom Design System, Leaflet Maps, React Hot Toast
- **Backend**: Node.js, Express.js, Mongoose ODM, Multer (Media Storage), Morgan (Logging), Node-Cron, BcryptJS, JWT
- **AI & ML**: Google Gemini 1.5/2.0 Flash API, Local Bilingual Heuristic NLP Classifier
- **Notifications**: Multi-transport layer (Nodemailer Gmail SMTP + Resend API with Console Mock fallback)
- **Database**: MongoDB Atlas (Cloud) / Local MongoDB / MongoMemoryServer (Embedded Auto-Failover)

---

## 🚀 Deployment Instructions

### Deploy Frontend (Vercel)
1. Import `jan-samadhaan-client` into [Vercel](https://vercel.com).
2. Set Environment Variable:
   - `NEXT_PUBLIC_API_URL`: Your deployed backend URL (e.g., `https://jan-samadhaan-api.onrender.com/api`).
3. Deploy!

### Deploy Backend (Render / Railway)
1. Deploy `jan-samadhaan-server` as a Web Service on [Render](https://render.com) or [Railway](https://railway.app).
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set Environment Variables:
   - `PORT`: `5000`
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `GEMINI_API_KEY`: Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)
   - `JWT_SECRET`: Random 32+ character secret
   - `SENDER_EMAIL` & `SENDER_PASSWORD`: Gmail App Password (optional for live email)

---

## 🤝 Contributing & License

Contributions are welcome! Please feel free to submit issues or pull requests.
Licensed under the [MIT License](LICENSE).
