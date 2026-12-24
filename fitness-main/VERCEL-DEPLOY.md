# FitTrack: local setup and deploy (MongoDB)

FitTrack is a React + Vite frontend with an Express API. The API routes are served at `/api/*`, both locally and on Vercel. Data is stored in MongoDB, and each user signs in to see only their own records.

## 1. Local setup

1. Install dependencies: `npm install`
2. Create `.env` from the template: `cp .env.example .env`
3. Fill in `.env`:
   - `MONGODB_URI` (or `MONGODB_USERNAME`, `MONGODB_PASSWORD`, `MONGODB_HOST`)
   - `MONGODB_DB=fittrack`
   - `JWT_SECRET`, a long random string (`openssl rand -hex 32`)
4. In MongoDB Atlas, open **Network Access** and allow your current IP address (or `0.0.0.0/0` for development only).
5. Run `npm run dev`, then open http://localhost:5173.

The database and collections are created automatically on first write. There is no seed step.

## 2. Deploy to Vercel

1. Push the project to the GitHub repository connected to Vercel.
2. In **Project Settings → Environment Variables**, add for Production and Preview:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `MONGODB_DB` (optional, defaults to `fittrack`)
3. Redeploy.
4. Check `https://<your-domain>/api/health`. It should return `{"ok":true}`.

Make sure Atlas Network Access allows Vercel's connections. Vercel's IP addresses change, so use `0.0.0.0/0` or a Vercel-compatible setup, and protect the database user with a strong password.

## Data and security

- Passwords are hashed with bcrypt. Login tokens expire after 30 days.
- Every data route is scoped to the signed-in user.
- **Export Data** (Settings) downloads all of your records as JSON. **Delete Account** removes them permanently.
- Rotate any database password that has been shared in chat, email, or screenshots, and update `MONGODB_URI` everywhere it is used.
