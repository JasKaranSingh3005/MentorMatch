import { Request } from 'express';
import { Types } from 'mongoose';

export type UserRole = 'student' | 'mentor' | 'admin';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

// Matching
export interface MatchScoreBreakdown {
  skillSimilarity: number;
  careerInterestSimilarity: number;
  learningGoalSimilarity: number;
  industryRelevance: number;
  experienceCompatibility: number;
  availabilityCompatibility: number;
  semanticBoost: number;
}

export interface MentorMatchResult {
  mentorId: string;
  mentor: {
    id: string;
    name: string;
    title?: string;
    company?: string;
    expertise: string[];
    skills: string[];
    industry: string[];
    experienceYears: number;
    bio?: string;
    avatar?: string;
    availability?: string;
  };
  matchPercentage: number;
  sharedSkills: string[];
  relevantExpertise: string[];
  compatibilityExplanation: string;
  identifiedSkillGaps: string[];
  reasons: string[];
  suggestedFocus: string;
  scoreBreakdown: MatchScoreBreakdown;
}

// Mentorship Plan
export interface MentorshipPlanContent {
  careerObjective: string;
  currentSkillAssessment: string;
  identifiedSkillGaps: string[];
  learningObjectives: string[];
  weeklySchedule: Array<{
    week: number;
    focus: string;
    activities: string[];
    resources: string[];
  }>;
  milestones: Array<{
    title: string;
    description: string;
    targetWeek: number;
    criteria: string;
  }>;
  practicalAssignments: Array<{
    title: string;
    description: string;
    dueWeek: number;
  }>;
  recommendedResources: Array<{
    title: string;
    type: string;
    url?: string;
    description?: string;
  }>;
  interactionSchedule: string;
  expectedOutcomes: string[];
  evaluationCriteria: string[];
}

export interface ProgressMetrics {
  overallProgress: number;
  milestonesCompleted: number;
  milestonesTotal: number;
  assignmentsCompleted: number;
  assignmentsTotal: number;
  goalsCompleted: number;
  goalsTotal: number;
}
