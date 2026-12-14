import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMilestone extends Document {
  plan: Types.ObjectId;
  student: Types.ObjectId;
  title: string;
  description?: string;
  targetWeek?: number;
  criteria?: string;
  status: 'pending' | 'in_progress' | 'completed';
  completedAt?: Date;
  evidence?: string;
  mentorFeedback?: string;
  createdAt: Date;
  updatedAt: Date;
}

const milestoneSchema = new Schema<IMilestone>(
  {
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    description: String,
    targetWeek: Number,
    criteria: String,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    completedAt: Date,
    evidence: String,
    mentorFeedback: String,
  },
  { timestamps: true }
);

export const Milestone = mongoose.model<IMilestone>('Milestone', milestoneSchema);
