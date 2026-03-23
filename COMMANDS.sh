#!/bin/bash

# ============================================================================
# CodeManthan - Quick Terminal Commands
# ============================================================================
# Copy and paste these commands in your terminal to run the application

echo "🚀 CodeManthan Setup & Run Guide"
echo "=================================="
echo ""

# STEP 1: Navigate to project
echo "STEP 1: Navigate to project directory"
echo "$ cd /home/shashi/Desktop/CodeManthan-6ef840969aba3161cf66ca208f0e5a49c6d8bc7f./CodeManthan-6ef840969aba3161cf66ca208f0e5a49c6d8bc7f"
echo ""

# STEP 2: Install dependencies
echo "STEP 2: Install dependencies"
echo "$ npm install"
echo ""
echo "⏳ This may take 2-5 minutes on first run..."
echo ""

# STEP 3: Start dev server
echo "STEP 3: Start development server"
echo "$ npm run dev"
echo ""
echo "✓ You should see:"
echo "  - Local:         http://localhost:3000"
echo "  - Environments: .env.local"
echo ""

# STEP 4: Open in browser
echo "STEP 4: Open in browser"
echo "🌐 Visit one of these URLs:"
echo "   - http://localhost:3000           (Home page)"
echo "   - http://localhost:3000/login     (Login page)"
echo ""

# Quick Commands
echo "=================================="
echo "📋 QUICK COMMANDS"
echo "=================================="
echo ""
echo "Start dev server:"
echo "  npm run dev"
echo ""
echo "Stop server:"
echo "  Ctrl+C (in terminal)"
echo ""
echo "Kill if stuck:"
echo "  pkill -f 'npm run dev'"
echo ""
echo "Use different port:"
echo "  PORT=3001 npm run dev"
echo ""
echo "Build for production:"
echo "  npm run build"
echo ""
echo "Run production build:"
echo "  npm start"
echo ""
echo "Check for lint errors:"
echo "  npm run lint"
echo ""

# Testing
echo "=================================="
echo "✅ TESTING AUTHENTICATION"
echo "=================================="
echo ""
echo "1️⃣ Google Login Test:"
echo "   - Go to http://localhost:3000/login"
echo "   - Click 'Sign in with Google'"
echo "   - Use a @du.ac.in email"
echo ""
echo "2️⃣ Admin Login Test:"
echo "   - Go to http://localhost:3000/login"
echo "   - Scroll to 'Admin Portal'"
echo "   - Email: admin@du.ac.in"
echo "   - Password: (your admin password)"
echo ""
echo "3️⃣ Domain Validation Test:"
echo "   - Try logging in with gmail.com"
echo "   - Should see error message"
echo "   - Should redirect to login"
echo ""

# Troubleshooting
echo "=================================="
echo "🔧 TROUBLESHOOTING"
echo "=================================="
echo ""
echo "Port 3000 already in use?"
echo "  lsof -ti:3000 | xargs kill -9"
echo ""
echo "Modules missing?"
echo "  rm -rf node_modules && npm install"
echo ""
echo "Stuck? Kill everything:"
echo "  pkill -f node"
echo "  pkill -f npm"
echo ""

# Final steps
echo "=================================="
echo "✨ YOU'RE READY!"
echo "=================================="
echo ""
echo "Next: Copy-paste the Step 3 command in a new terminal"
echo ""
