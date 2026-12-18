# Pixel Rangers Wiki

Community wiki & database for Pixel Rangers — units, gear, materials, evolution trees, tier lists and promo codes.

**Stack:** React 19 · Vite · Tailwind CSS 4 · Firebase (Auth + Firestore + Storage) · Vercel (static hosting + serverless `/api`)

## Project structure

```
├── api/                    Vercel serverless functions
│   ├── translate.ts        POST /api/translate        (Gemini → Google Translate fallback)
│   ├── roblox-asset.ts     GET  /api/roblox-asset/…   (Roblox thumbnail proxy)
│   └── seo.ts              GET  /sitemap.xml, /robots.txt
├── firebase/               Firebase security rules & specs
│   ├── firestore.rules
│   ├── storage.rules
│   └── firestore.rules.test.ts, firebase-blueprint.json
├── docs/security_spec.md
├── public/assets/          Static game images (units, gear, items, icons)
├── src/                    React app (components, hooks, lib, context, data, types)
├── firebase.json, .firebaserc
├── vercel.json
└── .env.example
```

## Run locally

```bash
npm install            # or: bun install
cp .env.example .env.local   # then fill in the VITE_FIREBASE_* values
npm run dev
```

`/api/*` functions don't run under plain `vite`. To test them locally use `npx vercel dev`.

## Deploy

### 1. Firebase
1. Firebase Console → **Authentication → Sign-in method**: enable Google / Email as used by the app.
2. **Authentication → Settings → Authorized domains**: add your Vercel domain (e.g. `your-app.vercel.app`) and any custom domain.
3. **Storage**: create the default bucket (Cloud Storage requires the Blaze plan).
4. Deploy the rules:
   ```bash
   npm i -g firebase-tools
   firebase login
   npm run firebase:deploy
   ```
   `firebase.json` targets the Firestore database `ai-studio-8039ba66-8ca6-477b-8aab-fab351346bc5`. Change it (or remove `"database"` to use `(default)`) if you use another database.

### 2. GitHub
```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<you>/pixel-rangers-wiki.git
git push -u origin main
```

### 3. Vercel
1. **Add New → Project** → import the GitHub repo (framework: *Vite* is auto-detected).
2. Add the environment variables from `.env.example` (`VITE_FIREBASE_*`, optional `GEMINI_API_KEY`).
3. Deploy. Every push to `main` redeploys automatically.

## Admin
The admin account is set in `src/lib/firebase.ts` (`ADMIN_EMAIL`) and mirrored in `firebase/firestore.rules` and `firebase/storage.rules`. Change all three together.
