# Graduation Invitation — Võ Văn Tuấn (HCM-UTE Class of 2026)

Personalized digital graduation invitation with per-guest links, live countdown, Google Calendar & Maps integration, RSVP confirmation, and a public Guestbook powered by Google Sheets.

## 1. Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:5173/invitation/friend-a` (or any slug in `src/data/invitationData.js`).

## 2. Customize Guests, Photos & Ceremony Details
Edit `src/data/invitationData.js`:
- Update `GRADUATION_CONFIG` for exact ceremony time, arrival notes, or personal photos (`portraitPhotoUrl`, `campusPhotoUrl` placed inside `public/images/`).
- Add each guest in `GUESTS` with a unique `slug`. Their personal link will be:
  `https://<your-domain>.vercel.app/invitation/<slug>`
- You can also create quick ad-hoc links without editing code:
  `https://<your-domain>.vercel.app/?name=Minh%20Anh&group=friends`

> **Tip:** To open the **Guest Links** quick-copy toolbar on your live Vercel site, append `?demo=1` to the URL (it is hidden from regular guests by default).

## 3. Connect Google Sheets for RSVP & Public Wishes
1. Create a new Google Sheet (e.g., `Graduation RSVP & Wishes 2027`).
2. Go to **Extensions → Apps Script**.
3. Copy the entire contents of `google-apps-script/Code.gs` into `Code.gs` and save.
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).
6. For local testing, create `.env.local`:
   ```env
   VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/.../exec
   ```
7. On **Vercel**, add `VITE_GOOGLE_SCRIPT_URL` in **Project Settings → Environment Variables**, then redeploy.

## 4. Deploy to Vercel via GitHub
1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your GitHub repository → click **Deploy**.
3. `vercel.json` is already configured so all `/invitation/:slug` links work without 404 errors.
