# Quick Reference - Commands & URLs

## 🚀 Start Services

### Terminal 1: MongoDB
```bash
mongod
```

### Terminal 2: Backend
```bash
cd "infosys project/backend"
npm start
```

### Terminal 3: Frontend
```bash
cd "infosys project"
npm run dev
```

---

## 🌐 URLs & Logins

| Role | Login URL | Email | Password |
|------|-----------|-------|----------|
| **Admin** | http://localhost:5173/admin/login | admin@email.com | password123 |
| **Doctor** | http://localhost:5173/doctor/login | *Created by admin* | *Temporary* |
| **Patient** | http://localhost:5173/patient/login | *Self registered* | *User choice* |

---

## 🎯 Key Pages

### Admin
- Dashboard: `http://localhost:5173/admin/dashboard`
- Add Doctor: `http://localhost:5173/admin/add-doctor`

### Doctor
- Dashboard: `http://localhost:5173/doctor/dashboard`
- Appointments: `http://localhost:5173/doctor/appointments`

### Patient
- Dashboard: `http://localhost:5173/patient/dashboard`
- Find Doctors: `http://localhost:5173/doctors`
- My Appointments: `http://localhost:5173/patient/appointments`

---

## 📡 Important API Endpoints

### Admin
```
POST /api/admin/create-doctor          # Create doctor
GET  /api/admin/doctors                # List all doctors
GET  /api/admin/doctors/:id            # Get doctor details
PUT  /api/admin/doctors/:id            # Update doctor
DELETE /api/admin/doctors/:id          # Delete doctor
```

### Auth
```
POST /api/auth/login                   # Login
POST /api/auth/change-password         # Change password
GET  /api/auth/me                      # Get current user
POST /api/auth/register-patient        # Register patient
```

### Appointments
```
GET    /api/appointments               # List appointments
POST   /api/appointments               # Create appointment
GET    /api/appointments/:id           # Get details
PATCH  /api/appointments/:id           # Update status
DELETE /api/appointments/:id           # Cancel
```

---

## 🔧 Setup Commands

### First Time Setup
```bash
# Backend
cd backend
npm install
node scripts/create_admin.js
npm start

# Frontend (new terminal)
cd ..
npm install
npm run dev
```

### Create Admin User
```bash
cd backend
node scripts/create_admin.js
```

### Reset Database (MongoDB)
```bash
# Stop mongod, then:
# Delete MongoDB data directory and restart mongod
# Then run: node scripts/create_admin.js
```

---

## 📋 Sample Doctor Creation

**Use in AdminAddDoctor form:**
```
Name: Dr. Sarah Johnson
Email: sarah.johnson@hospital.com
Specialty: Cardiology
Phone: +1-555-123-4567
Experience: 8
License: MD123456
```

---

## ✅ Health Checks

### Check MongoDB
```bash
mongod
# Should show: "waiting for connections on port 27017"
```

### Check Backend
```bash
# Should respond with:
curl http://localhost:5000/api/health
# {"status":"ok"}
```

### Check Frontend
```
# Open browser to: http://localhost:5173
# Should load the homepage
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Cannot connect to MongoDB" | Make sure `mongod` is running |
| "API connection refused" | Backend not running on :5000 |
| "Blank page" | Clear cache (Ctrl+Shift+Del), reload |
| "Admin already exists" | Email already used, try different email |
| "Cannot find module" | Run `npm install` in backend and root directories |

---

## 📁 Project Structure

```
infosys project/
├── backend/
│   ├── models/User.js (✅ Doctor fields added)
│   ├── routes/
│   │   ├── authRoutes.js (✅ Password change)
│   │   └── adminRoutes.js (✅ NEW)
│   ├── scripts/create_admin.js (✅ NEW)
│   └── server.js (✅ Admin routes added)
├── src/
│   ├── pages/admin/ (✅ NEW)
│   ├── components/common/
│   │   ├── ProtectedRoute.jsx (✅ Admin support)
│   │   └── ChangePassword.jsx (✅ NEW)
│   └── App.jsx (✅ Admin routes added)
├── vite.config.js (✅ API proxy added)
├── GETTING_STARTED.md (✅ NEW)
├── ADMIN_SETUP.md (✅ NEW)
└── IMPLEMENTATION_SUMMARY.md (✅ NEW)
```

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| GETTING_STARTED.md | Complete setup and usage guide |
| ADMIN_SETUP.md | Admin system detailed documentation |
| IMPLEMENTATION_SUMMARY.md | What was built and how |
| (This file) | Quick reference card |

---

## 🎓 Complete Workflow (5 Minutes)

1. **Start Services** (3 terminals)
   ```bash
   # T1: mongod
   # T2: cd backend && npm start
   # T3: cd .. && npm run dev
   ```

2. **Login as Admin**
   - Go to: http://localhost:5173/admin/login
   - Email: admin@email.com
   - Password: password123

3. **Create Doctor**
   - Click "Add Doctor"
   - Fill form (at least: name, email, specialty)
   - Click "Create Doctor Account"
   - Copy temporary password

4. **Doctor Login**
   - Go to: http://localhost:5173/doctor/login
   - Use created email and temporary password
   - Change password when prompted

5. **View Dashboard**
   - Doctor dashboard shows appointments
   - Patient can now book with this doctor

---

## 🎯 Success Checklist

- [ ] MongoDB running
- [ ] Backend running on :5000
- [ ] Frontend running on :5173
- [ ] Admin login works
- [ ] Doctor creation works
- [ ] Doctor can change password
- [ ] Doctor can view appointments
- [ ] Patient can book with new doctor

---

## ⚡ Pro Tips

💡 **Tip 1:** Keep all three terminals open while developing
💡 **Tip 2:** Use the same browser for testing different roles (private window for each)
💡 **Tip 3:** Check browser console (F12) when something doesn't work
💡 **Tip 4:** Backend logs show exact errors
💡 **Tip 5:** Temporary passwords are only shown once - save them!

---

**Happy coding! 🚀**

For detailed info, see GETTING_STARTED.md
