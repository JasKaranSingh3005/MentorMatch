import mongoose, { Document, Schema, Types } from 'mongoose';

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'completed';

export interface IMentorshipRequest extends Document {
  student: Types.ObjectId;
  mentor: Types.ObjectId;
  studentProfile?: Types.ObjectId;
  mentorProfile?: Types.ObjectId;
  message: string;
  goals: string[];
  preferredFocus?: string;
  matchScore?: number;
  status: RequestStatus;
  responseMessage?: string;
  respondedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const mentorshipRequestSchema = new Schema<IMentorshipRequest>(
  {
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
    studentProfile: { type: Schema.Types.ObjectId, ref: 'StudentProfile' },
    mentorProfile: { type: Schema.Types.ObjectId, ref: 'MentorProfile' },
    message: { type: String, required: true, maxlength: 2000 },
    goals: [{ type: String }],
    preferredFocus: String,
    matchScore: { type: Number, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    responseMessage: String,
    respondedAt: Date,
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

mentorshipRequestSchema.index({ student: 1, mentor: 1, status: 1 });
mentorshipRequestSchema.index({ mentor: 1, status: 1 });

export const MentorshipRequest = mongoose.model<IMentorshipRequest>(
  'MentorshipRequest',
  mentorshipRequestSchema
);
