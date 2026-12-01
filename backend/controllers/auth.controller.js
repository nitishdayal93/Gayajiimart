import User from '../models/user.model.js';
import generateToken from '../utils/generateToken.js';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const registerUser = async (req, res) => {
  try {
    const { name, email, mobile, password, confirmPassword } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Full name is required' });
    }

    if (!email || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }

    const cleanMobile = mobile ? mobile.trim() : '';
    if (!cleanMobile || !INDIAN_MOBILE_REGEX.test(cleanMobile)) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number. Please enter a 10-digit Indian mobile number' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must contain at least 8 characters' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    const existingEmail = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const existingMobile = await User.findOne({ mobile: cleanMobile });
    if (existingMobile) {
      return res.status(400).json({ success: false, message: 'Mobile number already registered' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: cleanMobile,
      password,
      role: 'CUSTOMER',
      status: 'active'
    });

    const token = generateToken(res, user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Register User Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error during registration' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body;

    if (!emailOrMobile || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email/mobile and password' });
    }

    const input = emailOrMobile.trim();
    const isEmail = EMAIL_REGEX.test(input);

    const user = await User.findOne(
      isEmail ? { email: input.toLowerCase() } : { mobile: input }
    ).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email/mobile or password' });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Please contact support.' });
    }

    const token = generateToken(res, user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Login User Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error during login' });
  }
};

export const adminLogin = async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body;

    if (!emailOrMobile || !password) {
      return res.status(400).json({ success: false, message: 'Please provide admin email/mobile and password' });
    }

    const input = emailOrMobile.trim();
    const isEmail = EMAIL_REGEX.test(input);

    const user = await User.findOne(
      isEmail ? { email: input.toLowerCase() } : { mobile: input }
    ).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }

    const adminRoles = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
    if (!adminRoles.includes(user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied: Not an administrator account' });
    }

    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Admin account has been blocked' });
    }

    const token = generateToken(res, user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Admin authenticated successfully',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Admin Login Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Server Error during admin login' });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, email, mobile } = req.body;

    if (name !== undefined) {
      if (!name || name.trim() === '') {
        return res.status(400).json({ success: false, message: 'Full name cannot be empty' });
      }
      user.name = name.trim();
    }

    if (email !== undefined) {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
      }
      // Duplicate email check for another user
      const existingUserWithEmail = await User.findOne({ email: cleanEmail, _id: { $ne: user._id } });
      if (existingUserWithEmail) {
        return res.status(400).json({ success: false, message: 'Email is already in use by another account' });
      }
      user.email = cleanEmail;
    }

    if (mobile !== undefined) {
      const cleanMobile = mobile.trim();
      if (!cleanMobile || !INDIAN_MOBILE_REGEX.test(cleanMobile)) {
        return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number' });
      }
      // Duplicate mobile check for another user
      const existingUserWithMobile = await User.findOne({ mobile: cleanMobile, _id: { $ne: user._id } });
      if (existingUserWithMobile) {
        return res.status(400).json({ success: false, message: 'Mobile number is already in use by another account' });
      }
      user.mobile = cleanMobile;
    }

    const updatedUser = await user.save();
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        role: updatedUser.role,
        status: updatedUser.status
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is required' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long' });
    }

    if (confirmNewPassword && newPassword !== confirmNewPassword) {
      return res.status(400).json({ success: false, message: 'New passwords do not match' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const logoutUser = async (req, res) => {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0)
  });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

export const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
