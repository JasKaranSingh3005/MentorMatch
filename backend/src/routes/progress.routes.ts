import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { Goal, Milestone, ProgressUpdate, MentorshipPlan } from '../models';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import { Response, NextFunction } from 'express';

const router = Router();

router.get('/goals', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user!.role === 'student') filter.student = req.user!.userId;
    else if (req.query.studentId) filter.student = req.query.studentId;
    const goals = await Goal.find(filter).sort({ createdAt: -1 });
    sendSuccess(res, goals);
  } catch (err) {
    next(err);
  }
});

router.post('/goals', authenticate, authorize('student'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const goal = await Goal.create({ ...req.body, student: req.user!.userId });
    sendSuccess(res, goal, 'Goal created', 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/goals/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const goal = await Goal.findById(req.params.id);
    if (!goal) {
      sendError(res, 'Goal not found', 404);
      return;
    }
    if (req.user!.role === 'student' && goal.student.toString() !== req.user!.userId) {
      sendError(res, 'Forbidden', 403);
      return;
    }
    Object.assign(goal, req.body);
    await goal.save();
    sendSuccess(res, goal, 'Goal updated');
  } catch (err) {
    next(err);
  }
});

router.get('/milestones', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user!.role === 'student') filter.student = req.user!.userId;
    else if (req.query.studentId) filter.student = req.query.studentId;
    if (req.query.planId) filter.plan = req.query.planId;
    const milestones = await Milestone.find(filter).sort({ targetWeek: 1 });
    sendSuccess(res, milestones);
  } catch (err) {
    next(err);
  }
});

router.patch('/milestones/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const milestone = await Milestone.findById(req.params.id);
    if (!milestone) {
      sendError(res, 'Milestone not found', 404);
      return;
    }
    if (req.user!.role === 'student' && milestone.student.toString() !== req.user!.userId) {
      sendError(res, 'Forbidden', 403);
      return;
    }
    if (req.body.status === 'completed') {
      milestone.status = 'completed';
      milestone.completedAt = new Date();
    }
    if (req.body.evidence) milestone.evidence = req.body.evidence;
    if (req.body.mentorFeedback && req.user!.role === 'mentor') {
      milestone.mentorFeedback = req.body.mentorFeedback;
    }
    await milestone.save();
    sendSuccess(res, milestone, 'Milestone updated');
  } catch (err) {
    next(err);
  }
});

router.get('/updates', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user!.role === 'student') filter.student = req.user!.userId;
    else if (req.query.studentId) filter.student = req.query.studentId;
    const updates = await ProgressUpdate.find(filter).sort({ createdAt: -1 }).limit(50);
    sendSuccess(res, updates);
  } catch (err) {
    next(err);
  }
});

router.post('/updates', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const studentId =
      req.user!.role === 'student' ? req.user!.userId : req.body.student;
    if (!studentId) {
      sendError(res, 'student is required', 400);
      return;
    }
    const update = await ProgressUpdate.create({
      ...req.body,
      student: studentId,
      author: req.user!.userId,
    });
    sendSuccess(res, update, 'Progress update created', 201);
  } catch (err) {
    next(err);
  }
});

router.get('/summary', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const studentId =
      req.user!.role === 'student' ? req.user!.userId : (req.query.studentId as string);
    if (!studentId) {
      sendError(res, 'studentId required for non-students', 400);
      return;
    }
    const [goals, milestones, updates] = await Promise.all([
      Goal.find({ student: studentId }),
      Milestone.find({ student: studentId }),
      ProgressUpdate.find({ student: studentId }).sort({ createdAt: -1 }).limit(10),
    ]);
    const goalsCompleted = goals.filter((g) => g.status === 'completed').length;
    const milestonesCompleted = milestones.filter((m) => m.status === 'completed').length;
    const overall =
      goals.length + milestones.length === 0
        ? 0
        : Math.round(
            ((goalsCompleted + milestonesCompleted) / (goals.length + milestones.length)) * 100
          );
    sendSuccess(res, {
      overallProgress: overall,
      goalsTotal: goals.length,
      goalsCompleted,
      milestonesTotal: milestones.length,
      milestonesCompleted,
      recentUpdates: updates,
    });
  } catch (err) {
    next(err);
  }
});


router.post('/sync-milestones', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const studentId =
      req.user!.role === 'student' ? req.user!.userId : (req.body.studentId as string);
    if (!studentId) {
      sendError(res, 'studentId required', 400);
      return;
    }
    if (req.user!.role === 'student' && studentId !== req.user!.userId) {
      sendError(res, 'Forbidden', 403);
      return;
    }

    const plans = await MentorshipPlan.find({
      student: studentId,
      status: { $in: ['published', 'in_progress'] },
    });

    let created = 0;
    for (const plan of plans) {
      const existing = await Milestone.countDocuments({ plan: plan._id });
      if (existing > 0) continue;
      const list = Array.isArray(plan.content?.milestones) ? plan.content.milestones : [];
      for (const m of list) {
        await Milestone.create({
          plan: plan._id,
          student: studentId,
          title: m.title || 'Milestone',
          description: m.description || '',
          targetWeek: m.targetWeek,
          criteria: m.criteria || '',
          status: 'pending',
        });
        created += 1;
      }
    }

    const milestones = await Milestone.find({ student: studentId }).sort({ targetWeek: 1 });
    sendSuccess(res, { created, milestones }, created ? `Created ${created} milestones` : 'Milestones already in sync');
  } catch (err) {
    next(err);
  }
});


export default router;
