import mongoose, { Document, Schema, Types } from 'mongoose';
import { MatchScoreBreakdown } from '../types';

export interface IMentorMatch extends Document {
  student: Types.ObjectId;
  mentor: Types.ObjectId;
  matchPercentage: number;
  scoreBreakdown: MatchScoreBreakdown;
  sharedSkills: string[];
  identifiedSkillGaps: string[];
  reasons: string[];
  suggestedFocus: string;
  explanation: string;
  createdAt: Date;
}

const mentorMatchSchema = new Schema<IMentorMatch>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mentor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    matchPercentage: { type: Number, required: true, min: 0, max: 100 },
    scoreBreakdown: {
      skillSimilarity: Number,
      careerInterestSimilarity: Number,
      learningGoalSimilarity: Number,
      industryRelevance: Number,
      experienceCompatibility: Number,
      availabilityCompatibility: Number,
      semanticBoost: Number,
    },
    sharedSkills: [String],
    identifiedSkillGaps: [String],
    reasons: [String],
    suggestedFocus: String,
    explanation: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

mentorMatchSchema.index({ student: 1, matchPercentage: -1 });

export const MentorMatch = mongoose.model<IMentorMatch>('MentorMatch', mentorMatchSchema);
