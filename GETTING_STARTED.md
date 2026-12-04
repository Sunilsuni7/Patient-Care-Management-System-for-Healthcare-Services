# 🚀 Complete Startup Guide - Admin & Doctor Management System

Welcome! This guide walks you through setting up and using the complete admin and doctor management system.

---

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Backend Setup](#backend-setup)
3. [Frontend Setup](#frontend-setup)
4. [Running the Application](#running-the-application)
5. [User Roles & Login](#user-roles--login)
6. [Complete Workflows](#complete-workflows)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Make sure you have the following installed:
- **Node.js** (v14 or higher): [Download](https://nodejs.org/)
- **MongoDB** (Community Edition): [Download](https://www.mongodb.com/try/download/community)
- **Git** (optional): [Download](https://git-scm.com/)
- **Code Editor** (VS Code recommended): [Download](https://code.visualstudio.com/)

### Verify Installation
```bash
node -v          # Should show v14.0.0 or higher
npm -v           # Should show 6.0.0 or higher
mongod --version # Should show MongoDB version
```

---

## Backend Setup

### Step 1: Navigate to Backend Directory
```bash
cd "infosys project/backend"
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Create Environment File
Create a `.env` file in the backend directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/healthcare
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345
NODE_ENV=development
ADMIN_EMAIL=admin@email.com
ADMIN_PASSWORD=password123
ADMIN_NAME=System Administrator
```

**Important:** Change `JWT_SECRET` and `ADMIN_PASSWORD` in production!

### Step 4: Start MongoDB
Open a new terminal and start MongoDB:
```bash
mongod
```

You should see: `waiting for connections on port 27017`

### Step 5: Create Initial Admin Account
```bash
node scripts/create_admin.js
```

**Expected Output:**
```
✓ Connected to MongoDB
✓ Admin account created successfully!

--- Admin Credentials ---
Email: admin@email.com
Password: password123
Name: System Administrator
Role: admin
```

### Step 6: Start Backend Server
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

**Expected Output:**
```
✓ Database connection established
✓ API listening on port 5000
```

---

## Frontend Setup

### Step 1: Navigate to Frontend Directory
Open a **new terminal** and run:
```bash
cd "infosys project"
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start Frontend Development Server
```bash
npm run dev
```

**Expected Output:**
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## Running the Application

### Verify All Services are Running

Open three terminals and ensure all are running:

**Terminal 1 - MongoDB:**
```bash
mongod
```
✓ Should show: `waiting for connections on port 27017`

**Terminal 2 - Backend:**
```bash
cd "infosys project/backend"
npm start
```
✓ Should show: `API listening on port 5000`

**Terminal 3 - Frontend:**
```bash
cd "infosys project"
npm run dev
```
✓ Should show: `Local: http://localhost:5173/`

### Access the Application
Open your browser and go to: **http://localhost:5173**

You should see the HealthCare homepage with login options.

---

## User Roles & Login

The system has **three main user roles**:

### 1. Admin 👨‍💼
- Creates and manages doctor accounts
- Controls the doctor database
- **Login URL:** `/admin/login`
- **Default Credentials:**
  - Email: `admin@email.com`
  - Password: `password123`

### 2. Doctor 👨‍⚕️
- Views assigned appointments
- Updates appointment status
- Views patient information
- **Login URL:** `/doctor/login`
- **Status:** Created by admin, must change password on first login

### 3. Patient 👤
- Searches for doctors
- Books appointments
- Manages their appointments
- **Login URL:** `/patient/login`
- **Registration URL:** `/patient/register`

---

## Complete Workflows

### 🔄 Workflow 1: Admin Creates a Doctor

**Step 1:** Login as Admin
1. Go to http://localhost:5173/admin/login
2. Email: `admin@email.com`
3. Password: `password123`
4. Click "Sign In"

**Step 2:** Add New Doctor
1. Click "Add Doctor" in navigation
2. Or go to `/admin/add-doctor`
3. Fill in the form:
   - **Full Name:** Dr. Sarah Johnson
   - **Email:** sarah.johnson@hospital.com
   - **Specialty:** Cardiology
   - **Phone:** +1-555-123-4567
   - **Experience:** 8 years
   - **License Number:** MD123456
4. Click "Create Doctor Account"

**Step 3:** Share Credentials with Doctor
- System displays temporary password: `X9k2Temp1!`
- Share with doctor securely (email, message, etc.)
- Doctor's email: `sarah.johnson@hospital.com`
- Temporary password: `X9k2Temp1!`

**Step 4:** Admin Dashboard
- View all created doctors
- Search doctors by name/email/specialty
- Edit or delete doctors as needed

---

### 🔐 Workflow 2: Doctor First Login & Password Change

**Step 1:** Doctor Receives Credentials
- Email: sarah.johnson@hospital.com
- Temporary Password: X9k2Temp1!

**Step 2:** Doctor Logs In
1. Go to http://localhost:5173/doctor/login
2. Email: `sarah.johnson@hospital.com`
3. Password: `X9k2Temp1!`
4. Click "Sign In"

**Step 3:** Change Password (Mandatory)
- Modal appears: "First Login - Password Reset Required"
- **Current Password:** X9k2Temp1! (the temporary password)
- **New Password:** Create a strong password
- **Confirm Password:** Repeat new password
- Click "Change Password"
- Success! Doctor is redirected to dashboard

**Step 4:** Doctor Dashboard
- View today's appointments
- Check pending confirmations
- Access appointment management

---

### 📅 Workflow 3: Patient Books Appointment with Doctor

**Step 1:** Patient Login/Register
1. Go to http://localhost:5173/patient/register
2. Fill in: Name, Email, Password, Health Info
3. Click "Register" or login if already registered

**Step 2:** Find and Book Doctor
1. Click "Find Doctors" in navigation
2. Browse available doctors (including newly created Dr. Sarah Johnson)
3. Click on doctor's name to view details
4. Click "Book Appointment"
5. Select date and time
6. Fill appointment details
7. Click "Book Now"

**Step 3:** View Appointment
- Patient can view appointment in "My Appointments"
- Status shows "Pending" initially
- Waits for doctor confirmation

---

### ✅ Workflow 4: Doctor Manages Appointments

**Step 1:** Doctor Dashboard
1. Doctor logs in at `/doctor/login`
2. Dashboard shows appointment statistics:
   - Today's Appointments
   - Pending Confirmations
   - Completed Appointments

**Step 2:** Manage Appointments
1. Click "My Appointments" in navigation
2. View all appointments
3. Filter by status (Pending, Confirmed, Completed, Cancelled)
4. Click on appointment to view details
5. Update status:
   - "Pending" → "Confirmed"
   - "Confirmed" → "Completed"
   - Any → "Cancelled"

**Step 3:** Patient Gets Update
- Patient can see updated appointment status in real-time
- Confirmed appointments appear on their calendar

---

## Troubleshooting

### ❌ "Cannot connect to MongoDB"
**Problem:** Backend can't connect to MongoDB
```
MongoError: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution:**
1. Make sure MongoDB is running: `mongod`
2. Verify `MONGODB_URI` in `.env`: `mongodb://localhost:27017/healthcare`
3. Check port 27017 is not blocked by firewall

---

### ❌ "Admin account already exists"
**Problem:** Script shows admin already created

**Solution:**
- If you want to reset, delete the database and restart MongoDB:
  ```bash
  # Stop MongoDB, then delete data directory and restart
  # Or run: node scripts/create_admin.js again (it will skip)
  ```

---

### ❌ "Failed to create doctor" (400 error)
**Problem:** Admin form submission fails

**Solution:**
1. Ensure all **required fields** are filled:
   - Name ✓
   - Email ✓
   - Specialty ✓
2. Check email is not already in use
3. Verify backend is running on port 5000
4. Check browser console (F12) for detailed error

---

### ❌ "Doctor can't login with temporary password"
**Problem:** Temporary password doesn't work

**Solution:**
1. Copy password exactly from admin dashboard
2. No extra spaces or characters
3. Email must match exactly
4. If many attempts failed, delete and recreate doctor

---

### ❌ "API connection refused"
**Problem:** Frontend can't reach backend
```
Failed to fetch: http://localhost:5000/api/...
```

**Solution:**
1. Verify backend is running: `npm start` in `/backend`
2. Backend should show: `API listening on port 5000`
3. Check Vite proxy is configured in `vite.config.js`
4. Clear browser cache and reload page

---

### ❌ "Blank page or white screen"
**Problem:** Frontend not loading properly

**Solution:**
1. Open browser console (F12)
2. Check for JavaScript errors
3. Clear browser cache: Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
4. Restart development server: Stop `npm run dev` and restart

---

### ❌ "CORS errors"
**Problem:** Backend blocks frontend requests
```
Access to XMLHttpRequest blocked by CORS policy
```

**Solution:**
Backend CORS is already configured for:
- `http://localhost:5173` (development)
- `http://localhost:5174` (alternative)

If still getting errors:
1. Verify backend is running
2. Check console for exact error
3. Ensure vite proxy config is in `vite.config.js`

---

## 🔒 Security Checklist

Before going to production:

- [ ] Change admin password from default
- [ ] Change JWT_SECRET in `.env`
- [ ] Use HTTPS instead of HTTP
- [ ] Enable MongoDB authentication
- [ ] Implement rate limiting on API endpoints
- [ ] Add input validation on all forms
- [ ] Enable CORS properly for production domain
- [ ] Use environment variables for sensitive data
- [ ] Add audit logging for admin actions
- [ ] Set up backups for MongoDB

---

## 📚 Additional Resources

- [Admin Setup Guide](./ADMIN_SETUP.md) - Detailed admin features
- [API Documentation](./backend/README.md) - API endpoints
- [MongoDB Documentation](https://docs.mongodb.com/) - Database docs
- [React Documentation](https://react.dev/) - Frontend framework

---

## 🎯 Next Steps

After successfully running the application:

1. ✅ Create a few test doctors
2. ✅ Test doctor login and password change
3. ✅ Book test appointments as patient
4. ✅ Confirm appointments as doctor
5. ✅ Explore all features

---

## 💬 Need Help?

If you encounter any issues:
1. Check the Troubleshooting section above
2. Review console logs (F12 in browser)
3. Check backend logs in terminal
4. Verify all services are running
5. Try stopping and restarting services

---

**Happy coding! 🎉**
