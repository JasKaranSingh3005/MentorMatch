import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { authService } from '../services/auth/auth.service';
import { sendSuccess, sendError } from '../utils/response';
import { StudentProfile, MentorProfile } from '../models';

export class AuthController {
  async register(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, firstName, lastName, role } = req.body;
      const { user, tokens } = await authService.register({
        email,
        password,
        firstName,
        lastName,
        role,
      });

      // Create empty profile shell
      if (role === 'student') {
        await StudentProfile.create({ user: user._id, skills: [], interests: [], careerGoals: [], learningGoals: [] });
      } else if (role === 'mentor') {
        await MentorProfile.create({
          user: user._id,
          title: 'Mentor',
          expertise: [],
          skills: [],
          industry: [],
          experienceYears: 0,
          bio: 'Profile incomplete',
          availability: { status: 'available' },
        });
      }

      sendSuccess(
        res,
        {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            fullName: user.fullName,
          },
          ...tokens,
        },
        'Registration successful',
        201
      );
    } catch (err: any) {
      if (err.message === 'Email already registered') {
        sendError(res, err.message, 409);
        return;
      }
      next(err);
    }
  }

  async login(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const { user, tokens } = await authService.login(email, password);
      sendSuccess(res, {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          fullName: user.fullName,
          avatar: user.avatar,
        },
        ...tokens,
      }, 'Login successful');
    } catch (err: any) {
      sendError(res, err.message || 'Login failed', 401);
    }
  }

  async refresh(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const tokens = await authService.refresh(refreshToken);
      sendSuccess(res, tokens, 'Token refreshed');
    } catch (err: any) {
      sendError(res, err.message || 'Refresh failed', 401);
    }
  }

  async me(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Not authenticated', 401);
        return;
      }
      const user = await authService.getMe(req.user.userId);
      if (!user) {
        sendError(res, 'User not found', 404);
        return;
      }
      sendSuccess(res, {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        fullName: user.fullName,
        avatar: user.avatar,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
