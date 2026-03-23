# 🚀 Quick Start Guide - CodeManthan

## Prerequisites
- Node.js (v16+)
- npm or yarn
- Modern web browser

## Installation & Setup

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Start Development Server
```bash
npm run dev
```

You should see:
```
✓ Ready in XXXms
- Local:         http://localhost:3000
- Network:       http://10.x.x.x:3000
```

### Step 3: Access the Application
Open your browser and go to:
- **Main Site:** http://localhost:3000
- **Login Page:** http://localhost:3000/login

---

## Testing Authentication

### Test Google Login ✅

1. Go to http://localhost:3000/login
2. Click **"Sign in with Google"** button
3. You'll be redirected to Google's login page
4. Use a university Google account (ending in @du.ac.in domain)
5. You'll be redirected back to the app if domain is valid

**Allowed Domains for Google Login:**
- `@ce.du.ac.in` (Computer Engineering)
- `@ece.du.ac.in` (Electronics & Communication)
- `@ee.du.ac.in` (Electrical Engineering)
- `@fot.du.ac.in` (Faculty of Technology)
- `@du.ac.in` (Admin/General)

### Test Admin Login ✅

1. Go to http://localhost:3000/login
2. Scroll down to **"Admin Portal"** section
3. Enter credentials:
   - **Email:** `admin@du.ac.in`
   - **Password:** (Your configured admin password)
4. Click **"Login as Admin"** button

**Note:** Only `admin@du.ac.in` can use manual login. Other emails will be rejected.

### Test Domain Validation ✅

Try logging in with a non-university email:
- Click "Sign in with Google"
- Use a Gmail account or other non-university email
- You'll see error: *"Only university emails (@du.ac.in, @ce.du.ac.in, etc.) are allowed."*
- You'll be signed out and redirected to login page

---

## Project Structure

```
src/
├── app/
│   ├── login/
│   │   └── page.tsx          ← Login page (Google + Admin forms)
│   ├── api/auth/
│   │   └── callback/route.ts ← OAuth callback & domain validation
│   └── actions/
│       └── auth.ts           ← Server-side auth logic
├── lib/
│   └── supabase/
│       ├── client.ts         ← Browser client
│       └── server.ts         ← Server client
└── components/
    └── ...                   ← UI components
```

---

## Available Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Run production server |
| `npm run lint` | Run ESLint |

---

## Troubleshooting

### Server won't start
```bash
# Kill any existing process on port 3000
lsof -ti:3000 | xargs kill -9

# Try again
npm run dev
```

### Modules not found
```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install
```

### Authentication not working
1. Check `.env.local` file exists with Supabase credentials
2. Ensure Supabase project is active
3. Verify Google OAuth is configured in Supabase
4. Check browser console (F12) for errors

### Port 3000 already in use
```bash
# Use a different port
PORT=3001 npm run dev
```

---

## Key Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/` | GET | Home page |
| `/login` | GET | Login page |
| `/api/auth/callback` | GET | OAuth callback handler |
| `/api/auth/logout` | POST | Logout action |

---

## Environment Variables

Located in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://wpkuiotbiyvsybxjzmkj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**⚠️ Important:** Never commit `.env.local` to git!

---

## Browser DevTools

### Check Authentication Status
1. Open DevTools (F12)
2. Go to **Application** → **Cookies**
3. Look for `sb-*` cookies (Supabase session)
4. Check **Console** for any auth errors

### Network Debugging
1. Open DevTools (F12)
2. Go to **Network** tab
3. Filter by XHR
4. Watch API calls during login:
   - Google OAuth initiation
   - Auth callback
   - Session exchange

---

## Next Steps

Once logged in:
- Explore the dashboard
- Upload problems (if teacher/admin)
- View contests
- Check user profile

Enjoy! 🎉
