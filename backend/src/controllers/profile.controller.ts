import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { StudentProfile, MentorProfile, User } from '../models';
import { sendSuccess, sendError } from '../utils/response';

export class ProfileController {
  async getStudentProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId || req.user?.userId;
      const profile = await StudentProfile.findOne({ user: userId }).populate(
        'user',
        'firstName lastName email avatar role'
      );
      if (!profile) {
        sendError(res, 'Student profile not found', 404);
        return;
      }
      sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  async updateStudentProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'student' && req.user.role !== 'admin')) {
        sendError(res, 'Forbidden', 403);
        return;
      }
      const userId = req.user.role === 'admin' && req.params.userId ? req.params.userId : req.user.userId;
      const allowed = [
        'education',
        'skills',
        'skillLevels',
        'interests',
        'careerGoals',
        'preferredIndustry',
        'experience',
        'skillGaps',
        'preferredMentorshipStyle',
        'learningGoals',
        'bio',
        'location',
        'linkedinUrl',
        'githubUrl',
        'availability',
      ];
      const updates: Record<string, unknown> = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) updates[key] = req.body[key];
      }
      const profile = await StudentProfile.findOneAndUpdate({ user: userId }, updates, {
        new: true,
        runValidators: true,
      }).populate('user', 'firstName lastName email avatar');
      if (!profile) {
        sendError(res, 'Profile not found', 404);
        return;
      }
      sendSuccess(res, profile, 'Profile updated');
    } catch (err) {
      next(err);
    }
  }

  async getMentorProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.params.userId || req.user?.userId;
      const profile = await MentorProfile.findOne({ user: userId }).populate(
        'user',
        'firstName lastName email avatar role'
      );
      if (!profile) {
        sendError(res, 'Mentor profile not found', 404);
        return;
      }
      sendSuccess(res, profile);
    } catch (err) {
      next(err);
    }
  }

  async updateMentorProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'mentor' && req.user.role !== 'admin')) {
        sendError(res, 'Forbidden', 403);
        return;
      }
      const userId = req.user.role === 'admin' && req.params.userId ? req.params.userId : req.user.userId;
      const allowed = [
        'title',
        'company',
        'expertise',
        'skills',
        'industry',
        'specialization',
        'experienceYears',
        'bio',
        'mentorshipPreferences',
        'availability',
        'maxMentees',
        'linkedinUrl',
        'website',
        'location',
        'languages',
      ];
      const updates: Record<string, unknown> = {};
      for (const key of allowed) {
        if (req.body[key] !== undefined) updates[key] = req.body[key];
      }
      const profile = await MentorProfile.findOneAndUpdate({ user: userId }, updates, {
        new: true,
        runValidators: true,
      }).populate('user', 'firstName lastName email avatar');
      if (!profile) {
        sendError(res, 'Profile not found', 404);
        return;
      }
      sendSuccess(res, profile, 'Profile updated');
    } catch (err) {
      next(err);
    }
  }

  async listMentors(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
      const limit = Math.min(50, parseInt(String(req.query.limit || '12'), 10));
      const skip = (page - 1) * limit;
      const filter: Record<string, unknown> = { 'availability.status': { $ne: 'unavailable' } };
      if (req.query.industry) filter.industry = req.query.industry;
      if (req.query.skill) filter.skills = req.query.skill;

      const [items, total] = await Promise.all([
        MentorProfile.find(filter)
          .populate('user', 'firstName lastName avatar')
          .sort({ rating: -1, experienceYears: -1 })
          .skip(skip)
          .limit(limit),
        MentorProfile.countDocuments(filter),
      ]);

      sendSuccess(res, items, undefined, 200, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err) {
      next(err);
    }
  }
}

export const profileController = new ProfileController();
