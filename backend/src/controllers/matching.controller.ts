import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { matchingService } from '../services/matching/matching.service';
import { sendSuccess, sendError } from '../utils/response';

export class MatchingController {
  async getMatches(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'student') {
        sendError(res, 'Only students can request mentor matches', 403);
        return;
      }
      const topN = Math.min(10, parseInt(String(req.query.limit || '3'), 10) || 3);
      const matches = await matchingService.matchStudentToMentors(req.user.userId, topN);
      sendSuccess(res, matches, `Found ${matches.length} mentor recommendations`);
    } catch (err: any) {
      if (err.message?.includes('profile not found')) {
        sendError(res, err.message, 400);
        return;
      }
      next(err);
    }
  }
}

export const matchingController = new MatchingController();
