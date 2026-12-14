import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISharedFile extends Document {
  uploader: Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  conversation?: Types.ObjectId;
  team?: Types.ObjectId;
  plan?: Types.ObjectId;
  accessList: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const sharedFileSchema = new Schema<ISharedFile>(
  {
    uploader: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    path: { type: String, required: true },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    team: { type: Schema.Types.ObjectId, ref: 'Team' },
    plan: { type: Schema.Types.ObjectId, ref: 'MentorshipPlan' },
    accessList: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const SharedFile = mongoose.model<ISharedFile>('SharedFile', sharedFileSchema);
