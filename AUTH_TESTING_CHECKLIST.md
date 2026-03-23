# ✅ Authentication Testing Checklist

Use this checklist to verify that both Google Login and Admin Login are working correctly.

---

## 🟢 Pre-Requisites

Before you start testing, ensure you have:

- [ ] Node.js installed (v16 or higher)
- [ ] npm or yarn installed
- [ ] `.env.local` file with Supabase credentials
- [ ] Modern web browser (Chrome, Firefox, Safari, Edge)
- [ ] Google account with university email (@du.ac.in domain)
- [ ] Admin account credentials

---

## 🚀 Setup & Launch

### Terminal Steps

- [ ] **Step 1:** Open terminal and navigate to project
  ```bash
  cd /home/shashi/Desktop/CodeManthan-6ef840969aba3161cf66ca208f0e5a49c6d8bc7f./CodeManthan-6ef840969aba3161cf66ca208f0e5a49c6d8bc7f
  ```

- [ ] **Step 2:** Install dependencies
  ```bash
  npm install
  ```

- [ ] **Step 3:** Start dev server
  ```bash
  npm run dev
  ```

- [ ] **Step 4:** Verify server is running
  - See "✓ Ready" message
  - See "Local: http://localhost:3000"
  - No error messages

---

## 🔐 Google Login Testing

### Access Login Page

- [ ] Open browser to: **http://localhost:3000/login**
- [ ] Page loads without errors
- [ ] See "Student Access" heading
- [ ] See "Sign in with Google" button (white button with Google logo)

### Test Google Login Flow

- [ ] Click "Sign in with Google" button
- [ ] Redirected to Google login page
- [ ] Login with university email (@du.ac.in)
- [ ] Approve permissions (if prompted)
- [ ] Browser redirects back to application
- [ ] Logged in successfully (see user profile/menu)

### Verify Session

- [ ] Open DevTools (F12)
- [ ] Go to Application → Cookies
- [ ] Look for `sb-*` cookies (Supabase session)
- [ ] Session cookies should exist after login
- [ ] Refresh page (F5)
- [ ] Still logged in (session persists)

---

## 👨‍💼 Admin Login Testing

### Access Admin Portal

- [ ] Go to: **http://localhost:3000/login**
- [ ] Scroll down to "Admin Portal" section
- [ ] See email input field
- [ ] See password input field
- [ ] See "Login as Admin" button (dark button)

### Test Admin Login

- [ ] Enter Email: `admin@du.ac.in`
- [ ] Enter Password: (your admin password)
- [ ] Click "Login as Admin" button
- [ ] Redirected to home page
- [ ] Logged in successfully

### Test Admin Restriction

- [ ] Go to login page again
- [ ] Scroll to Admin Portal
- [ ] Try different email: `teacher@du.ac.in`
- [ ] Enter any password
- [ ] Click "Login as Admin"
- [ ] Should see error: *"Manual login is restricted to administrators"*
- [ ] NOT logged in

---

## 🔒 Domain Validation Testing

### Test Valid Domains

For each valid domain, test Google Sign-In:

- [ ] Test: `student@ce.du.ac.in` (Computer Engineering)
  - [ ] Login successful
  - [ ] Redirected to home

- [ ] Test: `student@ece.du.ac.in` (Electronics & Communication)
  - [ ] Login successful
  - [ ] Redirected to home

- [ ] Test: `student@ee.du.ac.in` (Electrical Engineering)
  - [ ] Login successful
  - [ ] Redirected to home

- [ ] Test: `student@fot.du.ac.in` (Faculty of Technology)
  - [ ] Login successful
  - [ ] Redirected to home

- [ ] Test: `admin@du.ac.in` (Admin domain)
  - [ ] Login successful
  - [ ] Redirected to home

### Test Invalid Domains

For each invalid domain, test Google Sign-In:

- [ ] Test: `student@gmail.com`
  - [ ] Redirected to login page
  - [ ] See error message about invalid domain
  - [ ] Signed out (no session)

- [ ] Test: `student@other.du.ac.in` (non-approved subdomain)
  - [ ] Redirected to login page
  - [ ] See error message
  - [ ] Signed out

---

## 🔌 API & Endpoint Testing

### Test OAuth Callback

- [ ] Go to: **http://localhost:3000/api/auth/callback**
- [ ] Should redirect to login page (307 Temporary Redirect)
- [ ] No error page displayed
- [ ] Behavior: Correct (expects OAuth code parameter)

### Check Environment

- [ ] Verify `.env.local` exists in project root
- [ ] Contains `NEXT_PUBLIC_SUPABASE_URL`
- [ ] Contains `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] Both values are non-empty

---

## 🧪 UI/UX Testing

### Login Page Elements

- [ ] Page title: "Student Access"
- [ ] Description: "Please use your university Google account to sign in."
- [ ] Google button is white with Google logo
- [ ] "Admin Portal" divider is visible
- [ ] Admin form has email field
- [ ] Admin form has password field
- [ ] Admin button is dark colored
- [ ] "Back to home" link at bottom

### Error Messages

- [ ] Invalid domain error is clear and helpful
- [ ] Error appears in red banner
- [ ] Error auto-hides on retry
- [ ] No console errors in browser DevTools

### Responsive Design

- [ ] Login page works on desktop
- [ ] Login page works on mobile (if testing)
- [ ] Elements are centered
- [ ] No horizontal scroll needed
- [ ] Buttons are clickable on mobile

---

## 🔧 Browser DevTools Testing

### Check Console

- [ ] Open DevTools (F12)
- [ ] Go to Console tab
- [ ] No red error messages
- [ ] No auth-related warnings
- [ ] Login flows without console errors

### Network Tab

- [ ] Go to Network tab
- [ ] Click "Sign in with Google"
- [ ] See request to Google OAuth
- [ ] See callback request to `/api/auth/callback`
- [ ] See successful responses (200 status codes)
- [ ] No failed requests (4xx or 5xx)

### Storage/Cookies

- [ ] Go to Application tab
- [ ] Check Cookies section
- [ ] After login: `sb-*` cookies exist
- [ ] After logout: `sb-*` cookies removed
- [ ] Session is properly managed

---

## 🚪 Logout Testing

- [ ] While logged in, find logout button
- [ ] Click logout
- [ ] Redirected to login page
- [ ] Cannot access protected pages
- [ ] Session cleared from cookies

---

## 📊 Final Verification

### Overall Status Check

- [ ] Google Login: ✅ Working
- [ ] Admin Login: ✅ Working
- [ ] Domain Validation: ✅ Working
- [ ] Error Messages: ✅ Displaying correctly
- [ ] Session Management: ✅ Persisting
- [ ] No Console Errors: ✅ Clean
- [ ] No Network Errors: ✅ All requests successful
- [ ] UI/UX: ✅ Responsive and clean

---

## 🎯 Conclusion

Once all items are checked:

**✅ Authentication System is Fully Operational**

---

## 📝 Notes & Observations

Use this space to document any issues or observations:

```
Issue 1:
Resolution:

Issue 2:
Resolution:

Notes:
```

---

## 🔗 Useful Links

- **Home Page:** http://localhost:3000
- **Login Page:** http://localhost:3000/login
- **Source Code:** `src/app/login/page.tsx`
- **Auth Actions:** `src/app/actions/auth.ts`
- **Callback:** `src/app/api/auth/callback/route.ts`

---

**Date Tested:** _______________

**Tested By:** _______________

**Status:** ☐ PASS | ☐ FAIL
