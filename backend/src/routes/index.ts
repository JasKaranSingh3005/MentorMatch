import { Router } from 'express';
import authRoutes from './auth.routes';
import profileRoutes from './profile.routes';
import matchingRoutes from './matching.routes';
import mentorshipRoutes from './mentorship.routes';
import careerRoutes from './career.routes';
import progressRoutes from './progress.routes';
import adminRoutes from './admin.routes';
import collaborationRoutes from './collaboration.routes';
import notificationRoutes from './notification.routes';
import feedbackRoutes from './feedback.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/matching', matchingRoutes);
router.use('/mentorship', mentorshipRoutes);
router.use('/career-assistant', careerRoutes);
router.use('/progress', progressRoutes);
router.use('/admin', adminRoutes);
router.use('/collaboration', collaborationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/feedback', feedbackRoutes);

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'MentorMatch API is healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
