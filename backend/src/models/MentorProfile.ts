import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMentorProfile extends Document {
  user: Types.ObjectId;
  title: string;
  company?: string;
  expertise: string[];
  skills: string[];
  industry: string[];
  specialization: string[];
  experienceYears: number;
  bio: string;
  mentorshipPreferences: string[];
  availability: {
    status: 'available' | 'limited' | 'unavailable';
    hoursPerWeek?: number;
    preferredDays?: string[];
    timezone?: string;
  };
  maxMentees: number;
  currentMentees: number;
  rating: number;
  totalReviews: number;
  linkedinUrl?: string;
  website?: string;
  location?: string;
  languages: string[];
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const mentorProfileSchema = new Schema<IMentorProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    company: { type: String, trim: true },
    expertise: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    industry: [{ type: String, trim: true }],
    specialization: [{ type: String, trim: true }],
    experienceYears: { type: Number, required: true, min: 0 },
    bio: { type: String, required: true, maxlength: 3000 },
    mentorshipPreferences: [{ type: String, trim: true }],
    availability: {
      status: {
        type: String,
        enum: ['available', 'limited', 'unavailable'],
        default: 'available',
      },
      hoursPerWeek: { type: Number, min: 0 },
      preferredDays: [String],
      timezone: String,
    },
    maxMentees: { type: Number, default: 5, min: 1 },
    currentMentees: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    linkedinUrl: String,
    website: String,
    location: String,
    languages: [{ type: String }],
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

mentorProfileSchema.index({ skills: 1 });
mentorProfileSchema.index({ expertise: 1 });
mentorProfileSchema.index({ industry: 1 });
mentorProfileSchema.index({ 'availability.status': 1 });
mentorProfileSchema.index({ experienceYears: -1 });
mentorProfileSchema.index({ rating: -1 });

export const MentorProfile = mongoose.model<IMentorProfile>('MentorProfile', mentorProfileSchema);
