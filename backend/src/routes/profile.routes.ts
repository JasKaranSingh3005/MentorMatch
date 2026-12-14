import { Router } from 'express';
import { profileController } from '../controllers/profile.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/mentors', authenticate, (req, res, next) => profileController.listMentors(req, res, next));
router.get('/students/me', authenticate, authorize('student', 'admin'), (req, res, next) =>
  profileController.getStudentProfile(req, res, next)
);
router.put('/students/me', authenticate, authorize('student', 'admin'), (req, res, next) =>
  profileController.updateStudentProfile(req, res, next)
);
router.get('/students/:userId', authenticate, (req, res, next) =>
  profileController.getStudentProfile(req, res, next)
);
router.get('/mentors/me', authenticate, authorize('mentor', 'admin'), (req, res, next) =>
  profileController.getMentorProfile(req, res, next)
);
router.put('/mentors/me', authenticate, authorize('mentor', 'admin'), (req, res, next) =>
  profileController.updateMentorProfile(req, res, next)
);
router.get('/mentors/:userId', authenticate, (req, res, next) =>
  profileController.getMentorProfile(req, res, next)
);

export default router;
