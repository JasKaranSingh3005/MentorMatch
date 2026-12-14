import { Router } from 'express';
import { matchingController } from '../controllers/matching.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, authorize('student'), (req, res, next) =>
  matchingController.getMatches(req, res, next)
);

export default router;
