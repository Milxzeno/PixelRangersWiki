# Pixel Rangers Wiki

Vite + React + Tailwind wiki, hosted on **Vercel**, database/auth/storage on **Firebase**.

## Stack
- Frontend: Vite + React 19 (`src/`)
- Database: Firebase Firestore (`firestore.rules`)
- Auth: Firebase Auth (Google sign-in)
- Image uploads: Firebase Storage (`storage.rules`, admin only)
- Serverless API (Vercel Functions, `api/`): `/api/translate`, `/api/roblox-asset/*`

## Deploy
1. Push this folder to GitHub.
2. Vercel -> Add New Project -> import the repo (framework auto-detected: Vite).
3. Environment Variables: `GEMINI_API_KEY` (optional `GEMINI_MODEL`).
4. Firebase Console -> Authentication -> Settings -> **Authorized domains** -> add your `*.vercel.app` domain (and custom domain).
5. Deploy rules once:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore,storage
   ```
   (Storage must be enabled in the Firebase Console first.)

## Local dev
```bash
npm install
npm run dev          # frontend only; /api/* needs `vercel dev`
# or
npm i -g vercel && vercel dev
```
