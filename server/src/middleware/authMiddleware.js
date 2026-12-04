import jwt from 'jsonwebtoken';
import User from '../models/user.js';

const createAuthError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};





export const protectUser = async (req, res, next) => {
  try {
    const token = req.cookies?.visionhub_user_token;

    if (!token) {
      throw createAuthError(401, 'Please sign in to continue.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.sub);

    if (!user || decoded.role !== 'user' || user.role !== 'user') {
      throw createAuthError(401, 'Invalid user session.');
    }

    if (user.isBlocked) {
      throw createAuthError(403, 'Your account has been blocked.');
    }

    if (!user.isEmailVerified) {
      throw createAuthError(403, 'Please verify your email to continue.');
    }

    req.user = user;
    return next();
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
      error.message = 'Your session is invalid or has expired. Please sign in again.';
    }
    return next(error);
  }
};

export const protectAdmin = async (req, res, next) => {
  try {
    const token = req.cookies?.visionhub_admin_token;

    if (!token) {
      throw createAuthError(401, 'Please sign in to continue.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await User.findById(decoded.sub);

    if (!admin || decoded.role !== 'admin' || admin.role !== 'admin') {
      throw createAuthError(403, 'Admin access required.');
    }

    if (admin.isBlocked) {
      throw createAuthError(403, 'Your account has been blocked.');
    }

    req.user = admin;
    return next();
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
      error.message = 'Your session is invalid or has expired. Please sign in again.';
    }
    return next(error);
  }
};


export const protectAnyUser = async (req, res, next) => {
    try {
        const userToken = req.cookies?.visionhub_user_token;
        const adminToken = req.cookies?.visionhub_admin_token;

        if (adminToken) {
            const decoded = jwt.verify(adminToken, process.env.JWT_SECRET);
            const admin = await User.findById(decoded.sub);

            if (!admin || decoded.role !== 'admin' || admin.role !== 'admin' || admin.isBlocked) {
                throw createAuthError(403, 'Admin access denied.');
            }

            req.user = admin;
            return next();
        }

        if (userToken) {
            const decoded = jwt.verify(userToken, process.env.JWT_SECRET);
            const user = await User.findById(decoded.sub);

            if (!user || decoded.role !== 'user' || user.role !== 'user') {
                throw createAuthError(401, 'Invalid user session.');
            }

            if (user.isBlocked || !user.isEmailVerified) {
                throw createAuthError(403, 'User access denied.');
            }

            req.user = user;
            return next();
        }

        throw createAuthError(401, 'Please sign in to continue.');

    } catch (error) {
        if (!error.statusCode) {
            error.statusCode = 401;
            error.message = 'Your session is invalid or has expired.';
        }

        return next(error);
    }
};