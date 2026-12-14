import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { Notification } from '../models';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import { Response, NextFunction } from 'express';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(50, parseInt(String(req.query.limit || '20'), 10));
    const notifications = await Notification.find({ user: req.user!.userId })
      .sort({ createdAt: -1 })
      .limit(limit);
    const unread = await Notification.countDocuments({ user: req.user!.userId, isRead: false });
    sendSuccess(res, { notifications, unread });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user!.userId },
      { isRead: true },
      { new: true }
    );
    if (!n) {
      sendError(res, 'Notification not found', 404);
      return;
    }
    sendSuccess(res, n);
  } catch (err) {
    next(err);
  }
});

router.post('/read-all', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await Notification.updateMany({ user: req.user!.userId, isRead: false }, { isRead: true });
    sendSuccess(res, { ok: true }, 'All notifications marked read');
  } catch (err) {
    next(err);
  }
});

export default router;
