# TracciaSpese: Expense Tracker

A phone app for recording daily expenses, sorting them into categories, searching them and seeing where your money goes.

| Part | Folder | Tech |
|------|--------|------|
| Phone app (frontend) | `mobile/` | React Native + Expo (Expo Router) |
| API (backend) | `backend/` | Python, FastAPI, SQLAlchemy |
| Database | `database/schema.sql` | PostgreSQL on Supabase |

## Run it (GitHub Codespaces)

**Terminal 1: backend**
```
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
Then in the **Ports** tab, right-click port **8000** > Port Visibility > **Public**.

**Terminal 2: app**
```
cd mobile
npm install
npx expo start --web
```
Open port **8081** in the browser.

The app's backend address is set in `mobile/src/config.js`.

## Features
- Sign up / log in (secure password hashing and JWT tokens)
- Add, edit and delete expenses
- 10 default categories plus your own custom ones
- Dashboard: weekly and monthly totals, a category chart and recent expenses
- Search engine: full-text search across descriptions, shops and categories, with filters for amount, date and category
- Budget planner: enter income, savings goal and bills, get a weekly or monthly plan with live progress and alerts
- Bill scanning: photo of a bill is read by OCR (RapidOCR) and fills in amount, date, shop and category
- Colour palette: teal, pink, raspberry, sage and green

## Open it on your phone
1. Install **Expo Go** (Play Store / App Store).
2. In the `mobile` folder run: `npx expo start --tunnel` and scan the QR code with Expo Go (Android) or the Camera app (iPhone).
3. Keep the backend running with port 8000 set to **Public**.
