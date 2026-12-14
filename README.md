# MentorMatch

AI-assisted career mentorship platform: hybrid mentor matching, personalized plans, real-time collaboration, progress tracking, and role-based dashboards for students, mentors, and admins.

| Layer | Stack |
|-------|--------|
| Frontend | React, TypeScript, Vite, Tailwind, TanStack Query, Zustand, Recharts, Socket.IO Client |
| Backend | Node.js, Express, TypeScript, Mongoose, JWT, Zod, Socket.IO |
| Database | MongoDB (local or [Atlas](https://www.mongodb.com/atlas)) |
| AI | OpenAI (optional) + deterministic fallbacks |
| Deploy | **Frontend → [Vercel](https://vercel.com)** · **Backend → [Render](https://render.com)** (free tiers) |

---

## Demo accounts (after seed)

| Role | Email | Password |
|------|--------|----------|
| Student | `student@demo.com` | `Demo1234!` |
| Mentor | `mentor@demo.com` | `Demo1234!` |
| Admin | `admin@demo.com` | `Demo1234!` |

---

## Local development

### Prerequisites
- Node.js 18+
- MongoDB (local, Docker, or Atlas)

### 1. Clone & env
```bash
git clone https://github.com/YOUR_USERNAME/MentorMatch.git
cd MentorMatch
cp .env.example .env
# Edit .env: set MONGODB_URI, JWT secrets; optionally OPENAI_API_KEY
```

### 2. Backend
```bash
cd backend
npm install
npm run seed    # once — creates demo users + sample data
npm run dev     # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev     # http://localhost:5173  (proxies /api → backend)
```

Docker Compose (Mongo + services) is available via `docker-compose.yml` for local stacks.

---

## Production deploy (Vercel + Render)

### A. MongoDB Atlas
1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Database Access → user + password.
3. Network Access → allow `0.0.0.0/0` (or Render IPs if you prefer).
4. Connect → Drivers → copy URI, replace password, use DB name `mentormatch`.

### B. Backend on Render
1. [Render Dashboard](https://dashboard.render.com) → **New → Web Service**.
2. Connect the GitHub repo `MentorMatch`.
3. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance:** Free
4. **Environment** (Environment tab):

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` (Render sets this; optional override) |
| `MONGODB_URI` | your Atlas URI |
| `JWT_ACCESS_SECRET` | long random string |
| `JWT_REFRESH_SECRET` | long random string |
| `JWT_ACCESS_EXPIRES` | `15m` |
| `JWT_REFRESH_EXPIRES` | `7d` |
| `CLIENT_URL` | your Vercel URL (e.g. `https://mentor-match.vercel.app`) |
| `CORS_ORIGIN` | same Vercel URL (comma-separate if multiple, include `http://localhost:5173` if needed) |
| `OPENAI_API_KEY` | your key (optional) |
| `OPENAI_MODEL` | `gpt-4o-mini` |

5. Deploy. Note the service URL, e.g. `https://mentormatch-api.onrender.com`.
6. Health check: `GET https://YOUR-RENDER-URL/api/health`
7. Seed once (optional, from your machine against Atlas):
   ```bash
   cd backend
   MONGODB_URI="mongodb+srv://..." npm run seed
   ```

**Note:** Free Render services sleep after ~15 minutes of inactivity. The first request after sleep can take 30–60s. Socket.IO will reconnect when the API wakes.

### C. Frontend on Vercel
1. [Vercel](https://vercel.com) → **Add New Project** → import `MentorMatch`.
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `dist`
3. **Environment Variables:**

| Key | Value |
|-----|--------|
| `VITE_API_URL` | `https://YOUR-RENDER-URL/api` |

4. Deploy. After the first deploy, copy the Vercel URL and update Render’s `CLIENT_URL` and `CORS_ORIGIN` if you hadn’t set them yet, then redeploy the API.

### D. Order of operations (recommended)
1. Atlas ready  
2. Push repo to GitHub  
3. Deploy backend on Render + env vars  
4. Seed database  
5. Deploy frontend on Vercel with `VITE_API_URL`  
6. Confirm CORS / `CLIENT_URL` on Render match the Vercel domain  

---

## Project layout

```
MentorMatch/
├── backend/          Express API + Socket.IO + seed
├── frontend/         React (Vite) SPA
├── .env.example      Template for local + production keys
├── docker-compose.yml
├── render.yaml       Optional Render Blueprint
└── README.md
```

---

## Scripts

**Backend**
- `npm run dev` — watch mode
- `npm run build` / `npm start` — production
- `npm run seed` — demo data
- `npm test` — Jest

**Frontend**
- `npm run dev` / `npm run build` / `npm run preview`
- `npm run typecheck`

---

## Security notes
- Never commit `.env` or real JWT / Mongo / OpenAI secrets.
- Rotate JWT secrets if they were ever shared.
- Prefer strong unique passwords for Atlas and demo accounts in public demos.

## License
Private use / portfolio — adjust as needed for your GitHub license choice.
