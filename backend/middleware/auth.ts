import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { dbRepository } from '../services/dbRepository';

export const JWT_SECRET = process.env.JWT_SECRET || 'vetrivazhi_secure_jwt_secret_key_2026_production_grade_token';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

export const protect = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if ((req as any).cookies && (req as any).cookies.vetrivazhi_session) {
    token = (req as any).cookies.vetrivazhi_session;
  }

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access denied. Please log in to access this resource.'
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    const user = await dbRepository.users.findById(decoded.id);

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
      return;
    }

    const safeUser = { ...user };
    if (safeUser.toObject) {
      safeUser.passwordHash = undefined;
    } else {
      delete safeUser.passwordHash;
    }

    const userIdStr = (user._id || user.id || decoded.id)?.toString();
    safeUser.id = userIdStr;
    safeUser._id = userIdStr;
    safeUser.role = user.role || decoded.role || 'user';

    req.user = safeUser;

    // Non-blocking activity tracking for real DAU/WAU/MAU (throttled to avoid DB churn)
    const now = new Date();
    const lastActiveMs = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
    if (!lastActiveMs || now.getTime() - lastActiveMs > 5 * 60 * 1000) {
      dbRepository.users.updateById(userIdStr, { lastActiveAt: now }).catch(() => {});
      dbRepository.userActivities.record(userIdStr, 'session_active', now).catch(() => {});
    }

    next();
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please log in again.'
    });
  }
};

export const optionalProtect = async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
  let token: string | undefined;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if ((req as any).cookies && (req as any).cookies.vetrivazhi_session) {
    token = (req as any).cookies.vetrivazhi_session;
  }

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; role: string };
    const user = await dbRepository.users.findById(decoded.id);
    if (user) {
      const safeUser = { ...user };
      if (safeUser.toObject) {
        safeUser.passwordHash = undefined;
      } else {
        delete safeUser.passwordHash;
      }
      const userIdStr = (user._id || user.id || decoded.id)?.toString();
      safeUser.id = userIdStr;
      safeUser._id = userIdStr;
      safeUser.role = user.role || decoded.role || 'user';
      req.user = safeUser;
    }
  } catch {
    // Guest fallback on invalid/expired optional token
  }
  next();
};

export const adminOnly = (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> | void => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Access forbidden. Administrator privileges are required.'
    });
    return;
  }
  next();
};
