# Pixel Rangers Wiki

Vite + React 19 + Tailwind 4 · Firebase (Auth / Firestore / Storage) · Hosted on Vercel

## โครงสร้าง
- `src/` – เว็บ React
- `api/translate.ts` – แปลข้อความ (Gemini + fallback)
- `api/roblox-asset.ts` – ดึงรูป Roblox จาก Asset ID
- `firestore.rules`, `storage.rules`, `firebase.json` – กฎความปลอดภัยของ Firebase
- `vercel.json` – SPA rewrite + routing ของ API

## รันในเครื่อง
```bash
npm install
npm run dev          # เฉพาะหน้าเว็บ (ยังไม่มี /api)
npm run dev:vercel   # รวม /api (ต้องมี Vercel CLI: npm i -g vercel)
```

## Deploy
1. Push ขึ้น GitHub
2. Vercel → Add New Project → เลือก repo (Framework: Vite จะถูกตรวจจับอัตโนมัติ)
3. Environment Variables: `GEMINI_API_KEY` (ถ้าต้องการแปลด้วย Gemini)
4. Firebase Console → Authentication → Settings → **Authorized domains** → เพิ่มโดเมน `xxx.vercel.app`
5. Deploy กฎ Firebase:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,storage
   ```
   (ต้องเปิดใช้ Firebase Storage ใน Console ก่อน)
