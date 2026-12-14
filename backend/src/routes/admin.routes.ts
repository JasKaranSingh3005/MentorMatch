import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { User, MentorshipRequest, MentorProfile, StudentProfile, AuditLog } from '../models';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import { Response, NextFunction } from 'express';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/users', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
    const limit = Math.min(50, parseInt(String(req.query.limit || '20'), 10));
    const filter: Record<string, unknown> = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.q) {
      filter.$or = [
        { email: new RegExp(String(req.query.q), 'i') },
        { firstName: new RegExp(String(req.query.q), 'i') },
        { lastName: new RegExp(String(req.query.q), 'i') },
      ];
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);
    sendSuccess(res, users, undefined, 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }
    if (req.body.isActive !== undefined) user.isActive = req.body.isActive;
    if (req.body.role && ['student', 'mentor', 'admin'].includes(req.body.role)) {
      user.role = req.body.role;
    }
    await user.save();
    await AuditLog.create({
      actor: req.user!.userId,
      action: 'ADMIN_USER_UPDATE',
      resource: 'User',
      resourceId: user._id.toString(),
      details: req.body,
    });
    sendSuccess(res, user, 'User updated');
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (_req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [students, mentors, admins, pendingRequests, acceptedRequests, mentorProfiles] =
      await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'mentor' }),
        User.countDocuments({ role: 'admin' }),
        MentorshipRequest.countDocuments({ status: 'pending' }),
        MentorshipRequest.countDocuments({ status: 'accepted' }),
        MentorProfile.countDocuments(),
      ]);
    sendSuccess(res, {
      users: { students, mentors, admins, total: students + mentors + admins },
      requests: { pending: pendingRequests, accepted: acceptedRequests },
      mentorsWithProfiles: mentorProfiles,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(100, parseInt(String(req.query.limit || '50'), 10));
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).populate('actor', 'email firstName lastName');
    sendSuccess(res, logs);
  } catch (err) {
    next(err);
  }
});

export default router;
