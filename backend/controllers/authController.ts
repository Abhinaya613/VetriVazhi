import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbRepository } from '../services/dbRepository';
import { JWT_SECRET } from '../middleware/auth';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../../src/utils/subscriptionOptions';

const generateToken = (id: string, role: string, rememberMe = false): string => {
  return jwt.sign({ id, role }, JWT_SECRET, { expiresIn: rememberMe ? '30d' : '1d' });
};

const sanitizeUser = (user: any) => {
  const safe = user.toObject ? user.toObject() : { ...user };
  delete safe.passwordHash;
  if (safe._id) {
    safe._id = safe._id.toString();
  }
  if (safe.role === 'admin') {
    return {
      _id: safe._id,
      username: safe.username || 'admin',
      name: safe.name || 'Administrator',
      role: 'admin',
      lastLoginAt: safe.lastLoginAt,
      lastActiveAt: safe.lastActiveAt,
      loginCount: safe.loginCount,
      createdAt: safe.createdAt,
      updatedAt: safe.updatedAt
    };
  }
  return safe;
};

const setAuthCookie = (res: Response, token: string, rememberMe = false): void => {
  const cookieOptions: any = {
    httpOnly: true,
    secure: true, // Always true for HTTPS / modern environments
    sameSite: 'none' as const, // Required for iframe embedded preview
    path: '/'
  };
  if (rememberMe) {
    cookieOptions.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
  }
  res.cookie('vetrivazhi_session', token, cookieOptions);
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ success: false, message: 'Please enter your full name (at least 2 characters).' });
      return;
    }

    const cleanEmail = (email || '').toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      return;
    }

    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (!cleanPhone || phoneDigits.length < 10 || phoneDigits.length > 15) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid mobile number (at least 10 digits).'
      });
      return;
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({ success: false, message: 'Passwords do not match. Please verify your password confirmation.' });
      return;
    }

    const existingUser = await dbRepository.users.findByEmail(cleanEmail);
    if (existingUser) {
      res.status(400).json({ success: false, message: 'An account with this email address already exists. Please sign in instead.' });
      return;
    }

    const initialBeneficiaries = Array.isArray(req.body.beneficiaryCategories)
      ? Array.from(new Set(req.body.beneficiaryCategories.map((c: any) => String(c).trim()).filter(Boolean)))
      : [];

    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await dbRepository.users.create({
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
      role: 'user',
      interests: [],
      selectedCategories: [],
      selectedExams: [],
      beneficiaryCategories: initialBeneficiaries,
      notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
      lastLoginAt: now,
      lastActiveAt: now,
      loginCount: 1,
      privacyConsent: req.body.privacyConsent !== false,
      privacyConsentAt: now
    });

    await dbRepository.userActivities.record(newUser._id.toString(), 'register', now).catch(() => {});
    await dbRepository.userActivities.record(newUser._id.toString(), 'login', now).catch(() => {});

    const token = generateToken(newUser._id.toString(), newUser.role, true);
    setAuthCookie(res, token, true);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully. Welcome to VetriVazhi!',
      token,
      user: sanitizeUser(newUser)
    });
  } catch (error: any) {
    console.error('[AuthController.register] Error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration. Please try again.' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, rememberMe = false } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Please provide both email address and password.' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await dbRepository.users.findByEmail(cleanEmail);
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email address or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ success: false, message: 'Invalid email address or password.' });
      return;
    }

    const now = new Date();
    const nextLoginCount = (typeof user.loginCount === 'number' ? user.loginCount : 0) + 1;
    const updatedUser =
      (await dbRepository.users.updateById(user._id.toString(), {
        lastLoginAt: now,
        lastActiveAt: now,
        loginCount: nextLoginCount
      })) || user;

    await dbRepository.userActivities.record(user._id.toString(), 'login', now).catch(() => {});

    const isRemember = Boolean(rememberMe);
    const token = generateToken(user._id.toString(), user.role, isRemember);
    setAuthCookie(res, token, isRemember);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: sanitizeUser(updatedUser)
    });
  } catch (error: any) {
    console.error('[AuthController.login] Error:', error);
    res.status(500).json({ success: false, message: 'Server error during login. Please try again.' });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    res.clearCookie('vetrivazhi_session', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/'
    });
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error: any) {
    console.error('[AuthController.logout] Error:', error);
    res.status(500).json({ success: false, message: 'Error during logout.' });
  }
};

export const getMe = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Not authenticated.' });
      return;
    }
    const user = await dbRepository.users.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }
    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (error: any) {
    console.error('[AuthController.getMe] Error:', error);
    res.status(500).json({ success: false, message: 'Error fetching user profile.' });
  }
};

export const adminLogin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || typeof username !== 'string' || !username.trim() || !password || typeof password !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Admin username and password are required.'
      });
      return;
    }

    const cleanUsername = username.toLowerCase().trim();
    const adminUser = await dbRepository.users.findAdminByUsername(cleanUsername);

    if (!adminUser || adminUser.role !== 'admin') {
      res.status(401).json({
        success: false,
        message: 'Invalid admin username or password.'
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, adminUser.passwordHash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid admin username or password.'
      });
      return;
    }

    const now = new Date();
    const nextLoginCount = (typeof adminUser.loginCount === 'number' ? adminUser.loginCount : 0) + 1;
    const updatedAdmin =
      (await dbRepository.users.updateById(adminUser._id.toString(), {
        lastLoginAt: now,
        lastActiveAt: now,
        loginCount: nextLoginCount
      })) || adminUser;

    await dbRepository.userActivities.record(adminUser._id.toString(), 'login', now).catch(() => {});
    await dbRepository.auditLogs
      .create({
        action: 'ADMIN_LOGIN',
        adminId: adminUser._id.toString(),
        adminEmail: adminUser.username || 'admin',
        details: `Administrator "${adminUser.username || 'admin'}" signed in via Admin Portal`
      })
      .catch(() => {});

    const token = generateToken(adminUser._id.toString(), 'admin', false);
    setAuthCookie(res, token, false);

    res.status(200).json({
      success: true,
      message: 'Administrator authenticated successfully.',
      token,
      user: sanitizeUser(updatedAdmin)
    });
  } catch (error: any) {
    console.error('[AuthController.adminLogin] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during admin authentication.'
    });
  }
};

export const adminLogout = async (req: Request, res: Response): Promise<void> => {
  try {
    res.clearCookie('vetrivazhi_session', {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/'
    });
    res.status(200).json({ success: true, message: 'Admin logged out successfully.' });
  } catch (error: any) {
    console.error('[AuthController.adminLogout] Error:', error);
    res.status(500).json({ success: false, message: 'Error during admin logout.' });
  }
};

export const getAdminMe = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId || req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Administrator privileges are required.' });
      return;
    }
    const adminUser = await dbRepository.users.findById(userId);
    if (!adminUser || adminUser.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Administrator account not found.' });
      return;
    }
    res.status(200).json({ success: true, user: sanitizeUser(adminUser) });
  } catch (error: any) {
    console.error('[AuthController.getAdminMe] Error:', error);
    res.status(500).json({ success: false, message: 'Error verifying administrator session.' });
  }
};
