# Admin Management System - Setup & Usage Guide

## Overview
This document provides comprehensive instructions for setting up and using the admin management system for the HealthCare application. The system allows admins to create and manage doctor accounts.

---

## Table of Contents
1. [Backend Setup](#backend-setup)
2. [Frontend Setup](#frontend-setup)
3. [Admin Workflows](#admin-workflows)
4. [API Endpoints](#api-endpoints)
5. [Troubleshooting](#troubleshooting)

---

## Backend Setup

### 1. Update Environment Variables
Ensure your `.env` file in the `backend/` directory includes:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/healthcare
JWT_SECRET=your_jwt_secret_key_here
NODE_ENV=development
ADMIN_EMAIL=admin@email.com
ADMIN_PASSWORD=password123
ADMIN_NAME=System Administrator
```

### 2. Create Initial Admin Account
Run the admin setup script to create the first admin account:

```bash
cd backend
node scripts/create_admin.js
```

**Output:**
```
✓ Connected to MongoDB
✓ Admin account created successfully!

--- Admin Credentials ---
Email: admin@email.com
Password: password123
Name: System Administrator
Role: admin
```

> **Important:** Change the admin password after first login!

### 3. Database Schema Updates
The User model has been updated with the following new fields:

```javascript
{
  // Doctor-specific fields
  specialty: String,        // Medical specialty (e.g., Cardiology)
  experience: Number,       // Years of experience
  isPasswordChanged: Boolean, // Flag for password reset on first login
  licenseNumber: String     // Medical license number
}
```

### 4. New Backend Routes
All admin routes are protected and require admin authentication.

**Base Path:** `/api/admin`

#### Create Doctor
- **Route:** `POST /api/admin/create-doctor`
- **Auth:** Required (Admin only)
- **Body:**
  ```json
  {
    "name": "Dr. John Smith",
    "email": "john@example.com",
    "specialty": "Cardiology",
    "phone": "+1234567890",
    "experience": 10,
    "licenseNumber": "LIC123456"
  }
  ```
- **Response:**
  ```json
  {
    "message": "Doctor created successfully",
    "doctor": { /* doctor details */ },
    "temporaryPassword": "ABC123Temp1!",
    "note": "The doctor must change their password on first login"
  }
  ```

#### List All Doctors
- **Route:** `GET /api/admin/doctors`
- **Auth:** Required (Admin only)
- **Response:**
  ```json
  {
    "count": 5,
    "doctors": [ /* array of doctors */ ]
  }
  ```

#### Get Doctor Details
- **Route:** `GET /api/admin/doctors/:id`
- **Auth:** Required (Admin only)

#### Update Doctor
- **Route:** `PUT /api/admin/doctors/:id`
- **Auth:** Required (Admin only)
- **Body:** Any of the doctor fields (name, specialty, phone, experience, licenseNumber)

#### Delete Doctor
- **Route:** `DELETE /api/admin/doctors/:id`
- **Auth:** Required (Admin only)

### 5. Password Management
A new endpoint has been added for authenticated users to change their password:

**Route:** `POST /api/auth/change-password`
- **Auth:** Required (All authenticated users)
- **Body:**
  ```json
  {
    "oldPassword": "tempPassword123",
    "newPassword": "newPassword123",
    "confirmPassword": "newPassword123"
  }
  ```

---

## Frontend Setup

### 1. Admin Login
- **URL:** `/admin/login`
- **Default Credentials:**
  - Email: `admin@email.com`
  - Password: `password123`

### 2. Admin Dashboard
- **URL:** `/admin/dashboard`
- **Features:**
  - View all doctors
  - Search doctors by name, email, or specialty
  - Add new doctors
  - Edit doctor information
  - Delete doctor accounts
  - View doctor statistics

### 3. Add New Doctor
- **URL:** `/admin/add-doctor`
- **Features:**
  - Form validation
  - Medical specialty dropdown (pre-populated with common specialties)
  - Automatic password generation
  - Display temporary password with copy functionality
  - Redirect to dashboard after creation

### 4. New Components Created
- `ProtectedRoute.jsx` - Updated to support admin role
- `AdminLogin.jsx` - Login page for admins
- `AdminDashboard.jsx` - Main admin dashboard
- `AdminAddDoctor.jsx` - Doctor creation form
- `ChangePassword.jsx` - Password change modal (used by doctors on first login)

### 5. Navigation Updates
The Header component has been updated to show:
- Admin login link for unauthenticated users
- Admin-specific navigation (Dashboard, Add Doctor) when logged in as admin

---

## Admin Workflows

### Workflow 1: Create a New Doctor Account

**Steps:**
1. Login to admin dashboard at `/admin/login`
2. Click "Add New Doctor" button
3. Fill in the doctor's information:
   - Full Name
   - Email Address
   - Medical Specialty (dropdown)
   - Phone Number (optional)
   - Years of Experience (optional)
   - Medical License Number (optional)
4. Click "Create Doctor Account"
5. System generates a temporary password
6. Share the temporary password with the doctor securely
7. Doctor will be prompted to change password on first login

### Workflow 2: Doctor First Login & Password Reset

**Steps:**
1. Doctor receives email with temporary credentials
2. Doctor visits `/doctor/login` and enters their email and temporary password
3. Upon login, password change modal appears (mandatory)
4. Doctor enters current temporary password
5. Doctor creates a new secure password
6. Password is confirmed and changed
7. Doctor is redirected to their dashboard
8. Can now access all appointment features

### Workflow 3: Manage Doctor Accounts

**Steps:**
1. Admin goes to `/admin/dashboard`
2. View list of all doctors with their details
3. Use search bar to find specific doctors
4. Click "Edit" to update doctor information
5. Click "Delete" to remove doctor account (confirmation required)

---

## API Endpoints Reference

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | No | Login with email, password, and role |
| GET | `/api/auth/me` | Yes | Get current user info |
| POST | `/api/auth/change-password` | Yes | Change authenticated user's password |
| POST | `/api/auth/register-patient` | No | Register new patient |

### Admin Management
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/admin/create-doctor` | Yes (Admin) | Create new doctor account |
| GET | `/api/admin/doctors` | Yes (Admin) | List all doctors |
| GET | `/api/admin/doctors/:id` | Yes (Admin) | Get specific doctor details |
| PUT | `/api/admin/doctors/:id` | Yes (Admin) | Update doctor information |
| DELETE | `/api/admin/doctors/:id` | Yes (Admin) | Delete doctor account |

---

## Troubleshooting

### Issue: "Admin account already exists"
**Solution:** An admin with that email is already registered. Use different email or delete the existing admin from database.

### Issue: "You are not authorized for this action"
**Solution:** Ensure you're logged in as an admin. Only admin users can access `/api/admin/*` routes.

### Issue: Doctor can't login with temporary password
**Solution:** Verify the temporary password is correct. Check that the doctor's email and role are correct in the database.

### Issue: Password change modal doesn't appear for doctor
**Solution:** Clear browser cache and localStorage. Reload the page. Check that `isPasswordChanged` flag is `false` in the database for the doctor.

### Issue: CORS errors when making requests
**Solution:** Ensure backend CORS is configured to accept frontend URLs:
```javascript
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174'] }));
```

### Issue: MongoDB connection failed
**Solution:** 
1. Ensure MongoDB is running: `mongod`
2. Check `MONGODB_URI` in `.env` file
3. Verify database credentials and connection string

---

## Security Recommendations

1. **Change Default Admin Password** immediately after setup
2. **Use Strong Passwords** (8+ characters, mix of letters, numbers, symbols)
3. **Never Share Tokens** with other users
4. **Rotate Admin Credentials** periodically
5. **Audit Admin Actions** - keep logs of doctor creation/deletion
6. **Use HTTPS** in production environment
7. **Implement Rate Limiting** on admin endpoints
8. **Add Two-Factor Authentication** for admin accounts (future enhancement)

---

## Future Enhancements

- [ ] Edit doctor profiles from admin dashboard
- [ ] Doctor appointment statistics in admin dashboard
- [ ] Admin activity audit logs
- [ ] Bulk doctor import (CSV)
- [ ] Two-factor authentication
- [ ] Email notifications for doctor accounts
- [ ] Admin role levels (super-admin, manager, etc.)
- [ ] Doctor performance metrics

---

## Support
For issues or questions, please refer to the main project README or contact the development team.
