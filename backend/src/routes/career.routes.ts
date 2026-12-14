import { Router } from 'express';
import { careerController } from '../controllers/career.controller';
import { authenticate } from '../middleware/auth';
import rateLimit from 'express-rate-limit';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many AI requests, please slow down' },
});

router.post('/chat', authenticate, chatLimiter, (req, res, next) =>
  careerController.chat(req, res, next)
);

export default router;
