const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

function createToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  const userData = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    age: user.age,
    gender: user.gender,
    bloodGroup: user.bloodGroup,
    address: user.address,
  };

  // Include doctor-specific fields if user is a doctor
  if (user.role === 'doctor') {
    userData.specialty = user.specialty;
    userData.experience = user.experience;
    userData.licenseNumber = user.licenseNumber;
    userData.isPasswordChanged = user.isPasswordChanged;
  }

  return userData;
}

router.post('/register-patient', async (req, res, next) => {
  try {
    const { name, email, password, phone, age, gender, bloodGroup, address } = req.body;
    const user = await User.create({ name, email, password, phone, age, gender, bloodGroup, address, role: 'patient' });
    res.status(201).json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Invalid email or password' });
    if (role && user.role !== role) return res.status(403).json({ message: `This account is not a ${role} account` });
    res.json({ token: createToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

/**
 * POST /api/auth/change-password
 * Change password for authenticated user (especially for doctors on first login)
 */
router.post('/change-password', protect, async (req, res, next) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // Validation
    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: 'Old password, new password, and confirm password are required',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Get user with password field
    const user = await User.findById(req.user._id).select('+password');

    // Verify old password
    if (!(await user.comparePassword(oldPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Update password and mark as changed
    user.password = newPassword;
    user.isPasswordChanged = true;
    await user.save();

    res.json({
      message: 'Password changed successfully',
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;