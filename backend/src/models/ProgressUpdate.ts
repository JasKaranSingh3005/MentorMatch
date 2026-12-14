import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IProgressUpdate extends Document {
  student: Types.ObjectId;
  plan?: Types.ObjectId;
  goal?: Types.ObjectId;
  milestone?: Types.ObjectId;
  type: 'self_assessment' | 'assignment' | 'milestone' | 'weekly' | 'mentor_feedback';
  title: string;
  content: string;
  progressPercentage?: number;
  author: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const progressUpdateSchema = new Schema<IProgressUpdate>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan' },
    goal: { type: Schema.Types.ObjectId, ref: 'Goal' },
    milestone: { type: Schema.Types.ObjectId, ref: 'Milestone' },
    type: {
      type: String,
      enum: ['self_assessment', 'assignment', 'milestone', 'weekly', 'mentor_feedback'],
      required: true,
    },
    title: { type: String, required: true },
    content: { type: String, required: true },
    progressPercentage: { type: Number, min: 0, max: 100 },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const ProgressUpdate = mongoose.model<IProgressUpdate>('ProgressUpdate', progressUpdateSchema);
