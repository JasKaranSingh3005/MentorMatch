import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { StudentProfile, MentorshipPlan } from '../models';
import { aiService } from '../services/ai/ai.service';
import { sendSuccess, sendError } from '../utils/response';

export class CareerController {
  async chat(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'Unauthorized', 401);
        return;
      }
      const { messages } = req.body;
      if (!Array.isArray(messages) || !messages.length) {
        sendError(res, 'messages array is required', 400);
        return;
      }

      let profileSummary = `User role: ${req.user.role}`;
      let planSummary = '';

      if (req.user.role === 'student') {
        const profile = await StudentProfile.findOne({ user: req.user.userId });
        if (profile) {
          profileSummary = `Skills: ${(profile.skills || []).join(', ')}; Goals: ${(profile.careerGoals || []).join(', ')}; Interests: ${(profile.interests || []).join(', ')}; Gaps: ${(profile.skillGaps || []).join(', ')}`;
        }
        const plan = await MentorshipPlan.findOne({
          student: req.user.userId,
          status: { $in: ['published', 'in_progress'] },
        }).sort({ updatedAt: -1 });
        if (plan) {
          planSummary = `Objective: ${plan.content.careerObjective}; Gaps: ${(plan.content.identifiedSkillGaps || []).join(', ')}`;
        }
      }

      const reply = await aiService.careerAssistant(messages, { profileSummary, planSummary });
      sendSuccess(res, {
        reply,
        aiEnabled: aiService.isEnabled,
        disclaimer: 'AI-generated guidance. Not a substitute for professional career counseling.',
      });
    } catch (err) {
      next(err);
    }
  }
}

export const careerController = new CareerController();
