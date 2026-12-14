import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import {
  MentorshipRequest,
  MentorshipPlan,
  StudentProfile,
  MentorProfile,
  User,
  Notification,
  Milestone,
  ProgressUpdate,
} from '../models';
import { aiService } from '../services/ai/ai.service';
import { emitToUser } from '../sockets';
import { sendSuccess, sendError } from '../utils/response';

export class MentorshipController {
  async createRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'student') {
        sendError(res, 'Only students can request mentorship', 403);
        return;
      }
      const { mentorId, message, goals, preferredFocus, matchScore } = req.body;
      if (!mentorId || !message) {
        sendError(res, 'mentorId and message are required', 400);
        return;
      }

      const existing = await MentorshipRequest.findOne({
        student: req.user.userId,
        mentor: mentorId,
        status: { $in: ['pending', 'accepted'] },
      });
      if (existing) {
        sendError(res, 'You already have an active request with this mentor', 409);
        return;
      }

      const studentProfile = await StudentProfile.findOne({ user: req.user.userId });
      const mentorProfile = await MentorProfile.findOne({ user: mentorId });

      const request = await MentorshipRequest.create({
        student: req.user.userId,
        mentor: mentorId,
        studentProfile: studentProfile?._id,
        mentorProfile: mentorProfile?._id,
        message,
        goals: goals || [],
        preferredFocus,
        matchScore,
        status: 'pending',
      });

      await Notification.create({
        user: mentorId,
        type: 'mentorship_request',
        title: 'New mentorship request',
        body: 'A student has requested mentorship from you.',
        link: `/mentor/requests`,
        data: { requestId: request._id },
      });

      sendSuccess(res, request, 'Mentorship request sent', 201);
    } catch (err) {
      next(err);
    }
  }

  async listRequests(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Unauthorized', 401);
        return;
      }
      const filter: Record<string, unknown> = {};
      if (req.user.role === 'student') filter.student = req.user.userId;
      else if (req.user.role === 'mentor') filter.mentor = req.user.userId;
      if (req.query.status) filter.status = req.query.status;

      const requests = await MentorshipRequest.find(filter)
        .populate('student', 'firstName lastName email avatar')
        .populate('mentor', 'firstName lastName email avatar')
        .sort({ createdAt: -1 });

      sendSuccess(res, requests);
    } catch (err) {
      next(err);
    }
  }

  async respondToRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'mentor') {
        sendError(res, 'Only mentors can respond to requests', 403);
        return;
      }
      const { status, responseMessage } = req.body;
      if (!['accepted', 'rejected'].includes(status)) {
        sendError(res, 'status must be accepted or rejected', 400);
        return;
      }

      const request = await MentorshipRequest.findById(req.params.id);
      if (!request) {
        sendError(res, 'Request not found', 404);
        return;
      }
      if (request.mentor.toString() !== req.user.userId) {
        sendError(res, 'Forbidden', 403);
        return;
      }
      if (request.status !== 'pending') {
        sendError(res, 'Request already processed', 400);
        return;
      }

      request.status = status;
      request.responseMessage = responseMessage;
      request.respondedAt = new Date();
      if (status === 'accepted') request.startedAt = new Date();
      await request.save();

      if (status === 'accepted') {
        const mentorProfile = await MentorProfile.findOne({ user: req.user.userId });
        if (mentorProfile) {
          mentorProfile.currentMentees = (mentorProfile.currentMentees || 0) + 1;
          await mentorProfile.save();
        }

        let plan = null;
        try {
          plan = await this.createPlanForRequest(request);
          await Notification.create({
            user: request.student,
            type: 'request_accepted',
            title: 'Mentorship request accepted',
            body: 'Your mentor accepted your request. A draft plan has been generated.',
            link: `/student/plans/${plan._id}`,
            data: { planId: plan._id, requestId: request._id },
          });
        } catch (planErr) {
          console.error('[Mentorship] Plan generation failed after accept:', planErr);
        }

        sendSuccess(
          res,
          { request, plan },
          plan ? 'Request accepted and plan generated' : 'Request accepted (plan generation deferred)'
        );
        return;
      }

      await Notification.create({
        user: request.student,
        type: 'request_rejected',
        title: 'Mentorship request declined',
        body: responseMessage || 'The mentor declined your request.',
        link: '/student/requests',
      });

      sendSuccess(res, request, 'Request rejected');
    } catch (err) {
      next(err);
    }
  }

  async getPlan(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const plan = await MentorshipPlan.findById(req.params.id)
        .populate('student', 'firstName lastName email')
        .populate('mentor', 'firstName lastName email');
      if (!plan) {
        sendError(res, 'Plan not found', 404);
        return;
      }
      if (
        req.user &&
        plan.student._id.toString() !== req.user.userId &&
        plan.mentor._id.toString() !== req.user.userId &&
        req.user.role !== 'admin'
      ) {
        sendError(res, 'Forbidden', 403);
        return;
      }
      sendSuccess(res, plan);
    } catch (err) {
      next(err);
    }
  }

  async updatePlan(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'mentor') {
        sendError(res, 'Only mentors can edit plans', 403);
        return;
      }
      const plan = await MentorshipPlan.findById(req.params.id);
      if (!plan) {
        sendError(res, 'Plan not found', 404);
        return;
      }

      const mentorId = (plan.mentor as any)?._id
        ? (plan.mentor as any)._id.toString()
        : plan.mentor.toString();
      if (mentorId !== req.user.userId) {
        sendError(res, 'You can only publish plans assigned to you', 403);
        return;
      }

      if (req.body.content && typeof req.body.content === 'object') {
        plan.content = {
          ...((plan.content as object) || {}),
          ...req.body.content,
        } as typeof plan.content;
        plan.version = (plan.version || 1) + 1;
        plan.markModified('content');
      }

      if (
        req.body.status &&
        ['draft', 'published', 'in_progress', 'completed', 'archived'].includes(req.body.status)
      ) {
        plan.status = req.body.status;
        if (req.body.status === 'published') {
          plan.publishedAt = new Date();
        }
      }
      if (req.body.mentorNotes !== undefined) plan.mentorNotes = req.body.mentorNotes;

      await plan.save();

      if (plan.status === 'published') {
        try {
          await Notification.create({
            user: plan.student,
            type: 'plan_published',
            title: 'Mentorship plan published',
            body: 'Your mentor published an updated mentorship plan.',
            link: `/student/plans/${plan._id}`,
          });
        } catch {
          // non-fatal
        }
        // Sync milestones from plan content so student can track progress
        try {
          const existingCount = await Milestone.countDocuments({ plan: plan._id });
          if (existingCount === 0 && Array.isArray(plan.content?.milestones)) {
            for (const m of plan.content.milestones) {
              await Milestone.create({
                plan: plan._id,
                student: plan.student,
                title: m.title || 'Milestone',
                description: m.description || '',
                targetWeek: m.targetWeek,
                criteria: m.criteria || '',
                status: 'pending',
              });
            }
          }
        } catch (e) {
          console.error('[Mentorship] Milestone sync failed', e);
        }
      }

      sendSuccess(res, plan, plan.status === 'published' ? 'Plan published' : 'Plan updated');
    } catch (err) {
      next(err);
    }
  }

  async listMyPlans(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Unauthorized', 401);
        return;
      }
      const filter: Record<string, unknown> = {};
      if (req.user.role === 'student') filter.student = req.user.userId;
      else if (req.user.role === 'mentor') filter.mentor = req.user.userId;

      const plans = await MentorshipPlan.find(filter)
        .populate('student', 'firstName lastName')
        .populate('mentor', 'firstName lastName')
        .sort({ updatedAt: -1 });
      sendSuccess(res, plans);
    } catch (err) {
      next(err);
    }
  }

  /** Mentor responds to student with notes / plan adjustments */
  async mentorRespondToPlan(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'mentor') {
        sendError(res, 'Only mentors can respond on plans', 403);
        return;
      }
      const plan = await MentorshipPlan.findById(req.params.id);
      if (!plan) {
        sendError(res, 'Plan not found', 404);
        return;
      }
      const mentorId = (plan.mentor as any)?._id
        ? (plan.mentor as any)._id.toString()
        : plan.mentor.toString();
      if (mentorId !== req.user.userId) {
        sendError(res, 'Forbidden', 403);
        return;
      }

      const message = (req.body.message || req.body.mentorNotes || '').trim();
      if (!message) {
        sendError(res, 'Please include a response message for the student', 400);
        return;
      }

      const prevMentor = plan.mentorNotes || '';
      const lastMentorChunk = prevMentor.split(/\n\n+/).filter(Boolean).pop() || '';
      const lastMentorText = lastMentorChunk.replace(/^\[[^\]]+\]\s*/, '').trim();
      if (lastMentorText.toLowerCase() === message.toLowerCase()) {
        sendError(res, 'You already sent this response. Try a different message.', 409);
        return;
      }

      const stamp = new Date().toISOString();
      plan.mentorNotes = prevMentor
        ? `${prevMentor}\n\n[${stamp}] ${message}`
        : `[${stamp}] ${message}`;

      if (req.body.content && typeof req.body.content === 'object') {
        plan.content = {
          ...((plan.content as object) || {}),
          ...req.body.content,
        } as typeof plan.content;
        plan.version = (plan.version || 1) + 1;
        plan.markModified('content');
      }

      if (req.body.status && ['draft', 'published', 'in_progress', 'completed', 'archived'].includes(req.body.status)) {
        plan.status = req.body.status;
        if (req.body.status === 'published') plan.publishedAt = new Date();
      }

      await plan.save();

      await ProgressUpdate.create({
        student: plan.student,
        plan: plan._id,
        type: 'mentor_feedback',
        title: 'Mentor plan response',
        content: message,
        author: req.user.userId,
      });

      const notif = await Notification.create({
        user: plan.student,
        type: 'plan_mentor_response',
        title: 'Your mentor responded to the plan',
        body: message.slice(0, 200),
        link: `/student/plans`,
        data: { planId: plan._id },
      });
      emitToUser(plan.student.toString(), 'notification', notif);

      // Mark related unread plan_update_request notifications as read for this mentor
      try {
        await Notification.updateMany(
          {
            user: req.user.userId,
            type: 'plan_update_request',
            isRead: false,
            'data.planId': plan._id,
          },
          { isRead: true }
        );
      } catch {
        // non-fatal
      }

      sendSuccess(res, plan, 'Response sent to student');
    } catch (err) {
      next(err);
    }
  }

  /** Student requests changes / submits notes on a plan */
  async studentRequestPlanUpdate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'student') {
        sendError(res, 'Only students can request plan updates', 403);
        return;
      }
      const plan = await MentorshipPlan.findById(req.params.id);
      if (!plan) {
        sendError(res, 'Plan not found', 404);
        return;
      }
      if (plan.student.toString() !== req.user.userId) {
        sendError(res, 'Forbidden', 403);
        return;
      }

      const message = (req.body.message || req.body.studentNotes || '').trim();
      if (!message) {
        sendError(res, 'Please include a message describing the update you need', 400);
        return;
      }

      // Skip exact duplicate of the latest student note (prevents spam)
      const prevStudent = plan.studentNotes || '';
      const lastStudentChunk = prevStudent.split(/\n\n+/).filter(Boolean).pop() || '';
      const lastStudentText = lastStudentChunk.replace(/^\[[^\]]+\]\s*/, '').trim();
      if (lastStudentText.toLowerCase() === message.toLowerCase()) {
        sendError(res, 'You already sent this update request. Try a different message.', 409);
        return;
      }

      plan.studentNotes = prevStudent
        ? `${prevStudent}\n\n[${new Date().toISOString()}] ${message}`
        : `[${new Date().toISOString()}] ${message}`;
      await plan.save();

      await ProgressUpdate.create({
        student: req.user.userId,
        plan: plan._id,
        type: 'self_assessment',
        title: 'Plan update request',
        content: message,
        author: req.user.userId,
      });

      const notif = await Notification.create({
        user: plan.mentor,
        type: 'plan_update_request',
        title: 'Student requested a plan update',
        body: message.slice(0, 200),
        link: `/mentor/plans`,
        data: { planId: plan._id },
      });
      emitToUser(plan.mentor.toString(), 'notification', notif);

      sendSuccess(res, plan, 'Update request sent to your mentor');
    } catch (err) {
      next(err);
    }
  }

  /**
   * Create (or return existing) draft plan for an accepted mentorship request.
   * Used after accept and via explicit "Generate plan" action.
   */
  async generatePlanForRequest(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'mentor') {
        sendError(res, 'Only mentors can generate plans', 403);
        return;
      }

      const request = await MentorshipRequest.findById(req.params.id);
      if (!request) {
        sendError(res, 'Request not found', 404);
        return;
      }
      if (request.mentor.toString() !== req.user.userId) {
        sendError(res, 'Forbidden', 403);
        return;
      }
      if (request.status !== 'accepted') {
        sendError(res, 'Request must be accepted before generating a plan', 400);
        return;
      }

      const existing = await MentorshipPlan.findOne({ request: request._id });
      if (existing) {
        sendSuccess(res, existing, 'Plan already exists');
        return;
      }

      const plan = await this.createPlanForRequest(request);
      sendSuccess(res, plan, 'Draft plan created', 201);
    } catch (err) {
      next(err);
    }
  }

  private async createPlanForRequest(request: any) {
    const student = await User.findById(request.student);
    const studentProfile = await StudentProfile.findOne({ user: request.student });
    const mentorProf = await MentorProfile.findOne({ user: request.mentor });

    const skills = studentProfile?.skills || [];
    const gaps =
      studentProfile?.skillGaps?.length
        ? studentProfile.skillGaps
        : ['Communication', 'Portfolio building', 'Interview skills'];
    const goals = studentProfile?.careerGoals || [];
    const focus =
      request.preferredFocus ||
      request.message ||
      goals[0] ||
      'Career development and skill growth';

    // Prefer AI only for plain text fields; nested structures are always local & typed
    let careerObjective = goals[0] || `Develop expertise toward: ${focus}`;
    let currentSkillAssessment = `Current skills: ${skills.slice(0, 8).join(', ') || 'to be assessed'}. Focus areas: ${gaps.slice(0, 4).join(', ')}.`;
    let interactionSchedule = 'Weekly 30–45 min 1:1; async check-ins as needed';
    let learningObjectives = [
      `Strengthen: ${gaps[0] || focus}`,
      'Build a measurable portfolio or project',
      'Improve professional communication and networking',
      'Prepare for target role interviews or applications',
    ];
    let expectedOutcomes = [
      'Clearer career direction',
      'Measurable skill improvement in priority areas',
      'At least one portfolio artifact',
      'Actionable next-step plan',
    ];
    let evaluationCriteria = [
      'Milestone completion rate',
      'Quality of submitted work',
      'Student self-assessment progress',
      'Mentor qualitative feedback',
    ];

    try {
      const planContent = await aiService.generateMentorshipPlan({
        studentName: student ? `${student.firstName} ${student.lastName}` : 'Student',
        careerGoals: goals,
        skills,
        skillGaps: gaps,
        learningGoals: studentProfile?.learningGoals || [],
        mentorExpertise: mentorProf?.expertise || [],
        mentorBio: mentorProf?.bio || '',
        preferredFocus: focus,
      });
      if (planContent && typeof planContent === 'object') {
        if (typeof planContent.careerObjective === 'string' && planContent.careerObjective.trim()) {
          careerObjective = planContent.careerObjective.trim();
        }
        if (typeof planContent.currentSkillAssessment === 'string' && planContent.currentSkillAssessment.trim()) {
          currentSkillAssessment = planContent.currentSkillAssessment.trim();
        }
        if (typeof planContent.interactionSchedule === 'string' && planContent.interactionSchedule.trim()) {
          interactionSchedule = planContent.interactionSchedule.trim();
        }
        if (Array.isArray(planContent.learningObjectives) && planContent.learningObjectives.every((x) => typeof x === 'string')) {
          learningObjectives = planContent.learningObjectives;
        }
        if (Array.isArray(planContent.expectedOutcomes) && planContent.expectedOutcomes.every((x) => typeof x === 'string')) {
          expectedOutcomes = planContent.expectedOutcomes;
        }
        if (Array.isArray(planContent.evaluationCriteria) && planContent.evaluationCriteria.every((x) => typeof x === 'string')) {
          evaluationCriteria = planContent.evaluationCriteria;
        }
        if (Array.isArray(planContent.identifiedSkillGaps) && planContent.identifiedSkillGaps.every((x) => typeof x === 'string') && planContent.identifiedSkillGaps.length) {
          // use AI gaps only if clean strings
        }
      }
    } catch (e) {
      console.error('[Mentorship] AI plan enrichment failed, using structured fallback', e);
    }

    const content = {
      careerObjective,
      currentSkillAssessment,
      identifiedSkillGaps: gaps,
      learningObjectives,
      weeklySchedule: Array.from({ length: 8 }, (_, i) => ({
        week: i + 1,
        focus: i < 2 ? 'Goals & baseline' : i < 5 ? `Skill practice: ${gaps[i % gaps.length]}` : 'Application & review',
        activities: ['Mentor check-in', 'Focused practice', 'Document progress'],
        resources: ['Mentor guidance', 'Hands-on exercise'],
      })),
      milestones: [
        { title: 'Goals confirmed', description: 'Agree objectives and metrics', targetWeek: 1, criteria: 'Written goals approved' },
        { title: 'First skill demo', description: 'Complete a small project or exercise', targetWeek: 4, criteria: 'Mentor feedback received' },
        { title: 'Portfolio piece', description: 'Shareable work sample', targetWeek: 6, criteria: 'Document reviewed' },
        { title: 'Final review', description: 'Reflect and plan next steps', targetWeek: 8, criteria: 'Exit review completed' },
      ],
      practicalAssignments: [
        { title: 'Skills self-assessment', description: 'Rate skills and prioritize gaps', dueWeek: 1 },
        { title: 'Mini project', description: `Practice a priority skill: ${gaps[0]}`, dueWeek: 4 },
        { title: 'Mock interview or presentation', description: 'Practice with mentor feedback', dueWeek: 7 },
      ],
      recommendedResources: [
        { title: 'Weekly mentor sessions', type: 'session', url: '', description: '30–45 min 1:1' },
        { title: 'Curated reading list', type: 'article', url: '', description: 'Provided by mentor' },
        { title: 'Practice exercises', type: 'tool', url: '', description: 'Hands-on drills' },
      ],
      interactionSchedule,
      expectedOutcomes,
      evaluationCriteria,
    };

    return MentorshipPlan.create({
      request: request._id,
      student: request.student,
      mentor: request.mentor,
      content,
      status: 'draft',
    });
  }

}

export const mentorshipController = new MentorshipController();
