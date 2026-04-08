# LearnLift - Student Development System

Production-style MERN stack application for BIT engineering students preparing for placements.

## Tech Stack

- Frontend: React + Vite + Material UI + Recharts
- Backend: Node.js + Express.js
- Database: MongoDB Atlas (Mongoose)
- Auth: Firebase Google Authentication with role-based email restrictions

## Role Access Rules

- Student: only emails ending with `@bitsathy.ac.in`
- Faculty: only `harinijagadeesh17@gmail.com`
- Credits Team: only `nalinijagadeesh15@gmail.com`

## Project Structure

```text
LearnLift/
  client/
    src/
      components/
      context/
      hooks/
      pages/
      services/
      utils/
  server/
    src/
      config/
      controllers/
      middlewares/
      models/
      routes/
      seed/
      utils/
```

## Backend Setup

1. Open terminal in `server` folder.
2. Install dependencies:

```bash
npm install
```

3. Create `.env` from `.env.example` and fill values:

```env
PORT=5000
# TODO: Replace with your MongoDB Atlas connection string
MONGO_URI=your-mongodb-connection-string
CLIENT_URL=http://localhost:5173
# TODO: Add your Firebase Admin service account JSON (raw JSON string or base64 encoded JSON)
FIREBASE_SERVICE_ACCOUNT_JSON=your_firebase_admin_service_account_json
```

4. Start backend server:

```bash
npm run dev
```

## Frontend Setup

1. Open terminal in `client` folder.
2. Install dependencies:

```bash
npm install
```

3. Create `.env` from `.env.example`.
4. Fill Firebase values:

```env
VITE_API_BASE_URL=http://localhost:5000/api
# TODO: Add your Firebase config here
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

5. Start frontend:

```bash
npm run dev
```

## API Overview

### Student APIs

- `GET /api/student/skills`
- `POST /api/student/select-skill`
- `GET /api/student/assessments`
- `POST /api/student/submit-assessment`
- `POST /api/student/submit-certification`
- `POST /api/student/submit-internship`
- `POST /api/student/submit-project`
- `GET /api/student/dashboard`

### Faculty APIs

- `POST /api/faculty/questions`
- `GET /api/faculty/questions`
- `POST /api/faculty/create-assessment`
- `GET /api/faculty/student-progress`
- `POST /api/faculty/skills`
- `GET /api/faculty/skills`
- `PATCH /api/faculty/skills/:skillId`
- `DELETE /api/faculty/skills/:skillId`

### Credits Team APIs

- `GET /api/credits/pending-submissions`
- `POST /api/credits/approve-submission`
- `POST /api/credits/reject-submission`
- `GET /api/credits/analytics`

## Initial Setup After Running

1. **Faculty** should login first and:
   - Add questions to the question bank
   - Create assessments for different skill levels
   
2. **Faculty can also add and manage skills** from Question Management page (skills are stored in `Skill` collection with `name`, `category`, and `resources` array)

3. **Students** can then:
   - Select skills from available skills
   - Take assessments
   - Submit certifications/internships
   
4. **Credits Team** reviews and approves student submissions

## Notes

- Backend auth is hardened with Firebase Admin token verification in `server/src/middlewares/authMiddleware.js`.
- Protected API requests must include:
  - `Authorization: Bearer <Firebase ID token>`
  - `x-user-role: student|faculty|credits_team`
- Skills must be added before students can select them.

## Demo Checklist

- Start backend: `npm run dev` inside `server`
- Start frontend: `npm start` inside `client`
- Verify backend health: `GET http://localhost:5000/api/health`
- Login as Faculty and create at least one skill
- Add questions (MCQ with at least two options)
- Create one Level 1 assessment linked to the skill
- Login as Student and select one or more skills
- Submit one assessment attempt and verify credits behavior
- Submit one certification and one internship/project proof
- Login as Credits Team and approve/reject submissions
- Verify student total credits update in dashboard
- Run backend tests: `npm test` inside `server`
