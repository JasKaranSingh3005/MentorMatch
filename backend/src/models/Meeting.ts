import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMeeting extends Document {
  title: string;
  description?: string;
  organizer: Types.ObjectId;
  participants: Types.ObjectId[];
  plan?: Types.ObjectId;
  team?: Types.ObjectId;
  startTime: Date;
  endTime: Date;
  location?: string;
  meetingLink?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const meetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true },
    description: String,
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan' },
    team: { type: Schema.Types.ObjectId, ref: 'Team' },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    location: String,
    meetingLink: String,
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    notes: String,
  },
  { timestamps: true }
);

meetingSchema.index({ participants: 1, startTime: 1 });
meetingSchema.index({ startTime: 1 });

export const Meeting = mongoose.model<IMeeting>('Meeting', meetingSchema);
