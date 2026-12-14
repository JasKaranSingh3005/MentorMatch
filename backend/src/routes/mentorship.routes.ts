import { Router } from 'express';
import { mentorshipController } from '../controllers/mentorship.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.post('/requests', authenticate, authorize('student'), (req, res, next) =>
  mentorshipController.createRequest(req, res, next)
);
router.get('/requests', authenticate, (req, res, next) =>
  mentorshipController.listRequests(req, res, next)
);
router.patch('/requests/:id', authenticate, authorize('mentor'), (req, res, next) =>
  mentorshipController.respondToRequest(req, res, next)
);
router.post(
  '/requests/:id/generate-plan',
  authenticate,
  authorize('mentor'),
  (req, res, next) => mentorshipController.generatePlanForRequest(req, res, next)
);
router.get('/plans', authenticate, (req, res, next) => mentorshipController.listMyPlans(req, res, next));
router.get('/plans/:id', authenticate, (req, res, next) => mentorshipController.getPlan(req, res, next));
router.patch('/plans/:id', authenticate, authorize('mentor'), (req, res, next) =>
  mentorshipController.updatePlan(req, res, next)
);
router.post(
  '/plans/:id/request-update',
  authenticate,
  authorize('student'),
  (req, res, next) => mentorshipController.studentRequestPlanUpdate(req, res, next)
);
router.post(
  '/plans/:id/mentor-response',
  authenticate,
  authorize('mentor'),
  (req, res, next) => mentorshipController.mentorRespondToPlan(req, res, next)
);

export default router;
