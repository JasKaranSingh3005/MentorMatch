import mongoose, { Document, Schema, Types } from 'mongoose';
import { MentorshipPlanContent } from '../types';

export type PlanStatus = 'draft' | 'published' | 'in_progress' | 'completed' | 'archived';

export interface IMentorshipPlan extends Document {
  request: Types.ObjectId;
  student: Types.ObjectId;
  mentor: Types.ObjectId;
  content: MentorshipPlanContent;
  status: PlanStatus;
  version: number;
  publishedAt?: Date;
  mentorNotes?: string;
  studentNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const mentorshipPlanSchema = new Schema<IMentorshipPlan>(
  {
    request: {
      type: Schema.Types.ObjectId,
      ref: 'MentorshipRequest',
      required: true,
      index: true,
    },
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mentor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Mixed avoids nested cast errors from AI-shaped payloads
    content: {
      type: Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'in_progress', 'completed', 'archived'],
      default: 'draft',
      index: true,
    },
    version: { type: Number, default: 1 },
    publishedAt: Date,
    mentorNotes: String,
    studentNotes: String,
  },
  { timestamps: true }
);

export const MentorshipPlan = mongoose.model<IMentorshipPlan>('MentorshipPlan', mentorshipPlanSchema);
