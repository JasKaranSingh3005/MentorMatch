import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGoal extends Document {
  student: Types.ObjectId;
  plan?: Types.ObjectId;
  title: string;
  description?: string;
  category: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'abandoned';
  targetDate?: Date;
  progress: number;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan' },
    title: { type: String, required: true },
    description: String,
    category: { type: String, default: 'general' },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed', 'abandoned'],
      default: 'not_started',
    },
    targetDate: Date,
    progress: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

export const Goal = mongoose.model<IGoal>('Goal', goalSchema);
