import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IFeedback extends Document {
  from: Types.ObjectId;
  to: Types.ObjectId;
  plan?: Types.ObjectId;
  rating: number;
  comment?: string;
  categories?: Record<string, number>;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 2000 },
    categories: Schema.Types.Mixed,
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Feedback = mongoose.model<IFeedback>('Feedback', feedbackSchema);
