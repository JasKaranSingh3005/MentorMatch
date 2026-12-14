import { Router, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { Feedback } from '../models';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.to) filter.to = req.query.to;
    else if (req.query.mine === 'received') filter.to = req.user!.userId;
    else if (req.query.mine === 'given') filter.from = req.user!.userId;
    else {
      filter.$or = [{ from: req.user!.userId }, { to: req.user!.userId }];
    }
    const list = await Feedback.find(filter)
      .populate('from', 'firstName lastName')
      .populate('to', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(50);
    sendSuccess(res, list);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { to, rating, comment, plan, isPublic } = req.body;
    if (!to || !rating) {
      sendError(res, 'to and rating are required', 400);
      return;
    }
    const r = Number(rating);
    if (r < 1 || r > 5) {
      sendError(res, 'rating must be 1-5', 400);
      return;
    }
    if (String(to) === req.user!.userId) {
      sendError(res, 'Cannot rate yourself', 400);
      return;
    }
    const feedback = await Feedback.create({
      from: req.user!.userId,
      to,
      rating: r,
      comment,
      plan,
      isPublic: isPublic !== false,
    });
    const populated = await Feedback.findById(feedback._id)
      .populate('from', 'firstName lastName')
      .populate('to', 'firstName lastName');
    sendSuccess(res, populated, 'Feedback submitted', 201);
  } catch (err) {
    next(err);
  }
});

export default router;
