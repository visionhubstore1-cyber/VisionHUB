import User from '../models/user.js';
import { issueOtp, verifyOtp } from '../services/otpService.js';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';


const createHttpError = (statusCode, message, field = null) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.field = field;
  return error;
};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const registerUser = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const phone = req.body.phone?.trim() || '';
    const password = req.body.password;

    let user = await User.findOne({ email });

    if (user?.isEmailVerified) {
      throw createHttpError(
        409,
         'This email is already registered.',
        'email'
        );
    }

    if (user) {
      user.name = name;
      user.phone = phone;
      user.password = password;
      await user.save();
    } else {
      user = await User.create({
        name,
        email,
        phone,
        password,
      });
    }

    const { expiresAt } = await issueOtp({
      email,
      purpose: 'registration',
      userId: user._id,
    });

    return res.status(202).json({
      success: true,
      message: 'A verification code was sent to your email.',
      expiresAt,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyRegistrationOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const code = req.body.code;

    const otpData = await verifyOtp({
      email,
      code,
      purpose: 'registration',
    });

    if (!otpData.userId) {
      throw createHttpError(400, 'Verification could not be completed.');
    }

    const user = await User.findById(otpData.userId);

    if (!user) {
      throw createHttpError(404, 'Account not found.');
    }

    if (user.isBlocked) {
      throw createHttpError(403, 'Your account has been blocked.');
    }

    user.isEmailVerified = true;
    await user.save();

    const token = jwt.sign(
      { sub: user._id.toString(),
        role:"user"
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('visionhub_user_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Email verified and sign-in successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    return next(error);
  }
};
export const resendRegistrationOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email });

    let expiresAt = new Date(Date.now() + 3 * 60 * 1000);

    if (user && !user.isEmailVerified) {
      const otpData = await issueOtp({
        email,
        purpose: 'registration',
        userId: user._id,
      });

      expiresAt = otpData.expiresAt;
    }

    return res.status(202).json({
      success: true,
      message:
        'If an unverified account exists for this email, a new code will be sent.',
      expiresAt,
    });
  } catch (error) {
    return next(error);
  }
};
export const loginUser = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ email,role:"user" }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    if (!user.isEmailVerified) {
      throw createHttpError(403, 'Please verify your email before signing in.');
    }

    if (user.isBlocked) {
      throw createHttpError(403, 'Your account has been blocked.');
    }

    const token = jwt.sign(
      { sub: user._id.toString(),
        role:'user'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('visionhub_user_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      throw createHttpError(400, 'Google credential is required.');
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error('GOOGLE_CLIENT_ID is not configured.');
    }

    let ticket;

    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch {
      throw createHttpError(
        401,
        'Google sign-in failed. Please try again.'
      );
    }

    const googleProfile = ticket.getPayload();

    if (
      !googleProfile?.sub ||
      !googleProfile.email ||
      googleProfile.email_verified !== true
    ) {
      throw createHttpError(
        401,
        'Google account could not be verified.'
      );
    }

    const email = googleProfile.email.trim().toLowerCase();

    // First, check whether this Google account is already linked
    let user = await User.findOne({
      googleId: googleProfile.sub,
    });

    // Do not allow an admin account to use customer Google login
    if (user && user.role !== 'user') {
      throw createHttpError(
        403,
        'Google sign-in is only available for customer accounts.'
      );
    }

    // If Google ID is not linked, search by email
    if (!user) {
      const existingAccount = await User.findOne({ email });

      if (existingAccount?.role === 'admin') {
        throw createHttpError(
          403,
          'This email belongs to an admin account.'
        );
      }

      if (existingAccount?.isBlocked) {
        throw createHttpError(
          403,
          'Your account has been blocked.'
        );
      }

      if (
        existingAccount?.googleId &&
        existingAccount.googleId !== googleProfile.sub
      ) {
        throw createHttpError(
          409,
          'This email is linked to another Google account.'
        );
      }

      if (existingAccount) {
        user = existingAccount;

        user.googleId = googleProfile.sub;
        user.isEmailVerified = true;

        if (!user.profileImage && googleProfile.picture) {
          user.profileImage = googleProfile.picture.replace(
            '=s96-c',
            '=s400-c'
          );
        }

        await user.save();
      } else {
        user = await User.create({
          name: googleProfile.name || email.split('@')[0],
          email,
          role: 'user',
          googleId: googleProfile.sub,
          isEmailVerified: true,
          profileImage: googleProfile.picture
            ? googleProfile.picture.replace('=s96-c', '=s400-c')
            : '',
        });
      }
    }

    if (user.isBlocked) {
      throw createHttpError(
        403,
        'Your account has been blocked.'
      );
    }

    // Create customer JWT
    const token = jwt.sign(
      {
        sub: user._id.toString(),
        role: 'user',
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Set separate customer cookie
    res.cookie('visionhub_user_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Google sign-in successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getCurrentUser = (req, res) => {
  const user = req.user;

  return res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      role: user.role,
      googleId:user.googleId,
      profileImage: user.profileImage,
      addresses: user.addresses,
    },
  });
};




export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, dateOfBirth, gender } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    if (name !== undefined) {
        if (typeof name !== "string") {
            throw createHttpError(400, "Name must be a string.");
        }

        const normalizedName = name.trim().replace(/\s+/g, " ");

        const nameRegex = /^[A-Za-z]+(?: [A-Za-z]+)*$/;

        if (!normalizedName) {
            throw createHttpError(400, "Name is required.");
        }

        if (normalizedName.length < 2 || normalizedName.length > 30) {
            throw createHttpError(
                400,
                "Name must be between 2 and 30 characters."
            );
        }

        if (!nameRegex.test(normalizedName)) {
            throw createHttpError(
                400,
                "Name can only contain letters and spaces."
            );
        }

        user.name = normalizedName;
    }

    if (typeof phone === 'string') {
      user.phone = phone.trim();
    }

    if (dateOfBirth !== undefined) {
      user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;

      if (
        user.dateOfBirth &&
        isNaN(user.dateOfBirth.getTime())
      ) {
        throw createHttpError(400, 'Invalid date of birth.');
      }
    }

    if (gender !== undefined) {
  const normalizedGender = gender.trim();

  if (!['', 'Male', 'Female'].includes(normalizedGender)) {
    throw createHttpError(400, 'Invalid gender.');
  }

  user.gender = normalizedGender;
}

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const requestEmailChangeOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();

    if (email === req.user.email.toLowerCase()) {
      throw createHttpError(400, 'This is already your current email.');
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw createHttpError(409, 'This email is already registered.');
    }

    const { expiresAt } = await issueOtp({
      email,
      purpose: 'email-change',
      userId: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Email verification OTP sent successfully.',
      expiresAt,
    });
  } catch (error) {
    return next(error);
  }
};
export const verifyEmailChangeOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { code } = req.body;

    const otpData = await verifyOtp({
      email,
      code,
      purpose: 'email-change',
    });

    if (
      !otpData.userId ||
      otpData.userId.toString() !== req.user._id.toString()
    ) {
      throw createHttpError(403, 'Email verification request is invalid.');
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      throw createHttpError(404, 'User not found.');
    }

    const existingUser = await User.findOne({
      email,
      _id: { $ne: user._id },
    });

    if (existingUser) {
      throw createHttpError(409, 'This email is already registered.');
    }

    user.email = email;
    user.isEmailVerified = true;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Email changed successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return next(error);
  }
};



export const forgotPassword = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();

    const user = await User.findOne({ email });

    if (!user) {
      throw createHttpError(404, 'No account found with this email.');
    }

    if (user.googleId) {
      throw createHttpError(
        400,
        'Google accounts do not have a password to reset.'
      );
    }

    const {expiresAt}= await issueOtp({
      email,
      purpose: 'password-reset',
      userId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset OTP sent to your email.',
      expiresAt,
    });
  } catch (error) {
    return next(error);
  }
};

export const resendPasswordResetOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();

    const user = await User.findOne({ email });

    if (!user) {
      throw createHttpError(404, 'No account found with this email.');
    }

    if (user.googleId) {
      throw createHttpError(
        400,
        'Google accounts do not have a password to reset.'
      );
    }

    const { expiresAt } = await issueOtp({
      email,
      purpose: 'password-reset',
      userId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset OTP sent to your email.',
      expiresAt,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyPasswordResetOtp = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    const result = await verifyOtp({
      email,
      code,
      purpose: 'password-reset',
    });

    const resetToken = jwt.sign(
      {
        sub: result.userId.toString(),
        purpose: 'password-reset',
      },
      process.env.JWT_SECRET,
      { expiresIn: '4m' }
    );

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully.',
      resetToken,
    });
  } catch (error) {
    return next(error);
  }
};


export const resetPassword = async (req, res, next) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      throw createHttpError(400, 'All fields are required.');
    }

    if (newPassword.length < 8 || /\s/.test(newPassword)) {
      throw createHttpError(
        400,
        'Password must have at least 8 characters and no spaces.'
      );
    }

    let decoded;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      throw createHttpError(400, 'Reset link expired. Please verify OTP again.');
    }

    if (decoded.purpose !== 'password-reset') {
      throw createHttpError(400, 'Invalid password reset token.');
    }

    const user = await User.findById(decoded.sub).select('+password');

    if (!user || user.googleId) {
      throw createHttpError(400, 'Password reset is not available.');
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully.',
    });
  } catch (error) {
    return next(error);
  }
};


export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw createHttpError(400, 'All password fields are required.');
    }

    if (newPassword.length < 8 || /\s/.test(newPassword)) {
      throw createHttpError(
        400,
        'New password must have 8 characters, a number and a special symbol.'
      );
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!user || !user.password) {
      throw createHttpError(400, 'Password change is not available for this account.');
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      throw createHttpError(400, 'Current password is incorrect.');
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const logoutUser = async (req, res, next) => {
  try {
    res.clearCookie('visionhub_user_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};



export const loginAdmin = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const admin = await User.findOne({
      email,
      role: 'admin',
    }).select('+password');

    if (!admin || !(await admin.comparePassword(password))) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    if (admin.isBlocked) {
      throw createHttpError(403, 'Admin account is blocked.');
    }

    const token = jwt.sign(
      { sub: admin._id.toString(),
        role:"admin"
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('visionhub_admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path:'/',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getCurrentAdmin = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      admin: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const logoutAdmin = async (req, res, next) => {
  try {
    res.clearCookie('visionhub_admin_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return res.status(200).json({
      success: true,
      message: 'Admin logged out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};