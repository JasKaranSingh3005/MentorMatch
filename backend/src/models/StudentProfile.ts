import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IStudentProfile extends Document {
  user: Types.ObjectId;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    startYear?: number;
    endYear?: number;
    current?: boolean;
  }>;
  skills: string[];
  skillLevels: Map<string, number>; // 1-5
  interests: string[];
  careerGoals: string[];
  preferredIndustry: string[];
  experience: Array<{
    title: string;
    organization: string;
    description?: string;
    startDate?: Date;
    endDate?: Date;
    current?: boolean;
  }>;
  skillGaps: string[];
  preferredMentorshipStyle: string;
  learningGoals: string[];
  bio?: string;
  location?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  availability?: string;
  createdAt: Date;
  updatedAt: Date;
}

const studentProfileSchema = new Schema<IStudentProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    education: [
      {
        institution: { type: String, required: true },
        degree: { type: String, required: true },
        field: { type: String, required: true },
        startYear: Number,
        endYear: Number,
        current: { type: Boolean, default: false },
      },
    ],
    skills: [{ type: String, trim: true }],
    skillLevels: {
      type: Map,
      of: Number,
      default: {},
    },
    interests: [{ type: String, trim: true }],
    careerGoals: [{ type: String, trim: true }],
    preferredIndustry: [{ type: String, trim: true }],
    experience: [
      {
        title: String,
        organization: String,
        description: String,
        startDate: Date,
        endDate: Date,
        current: Boolean,
      },
    ],
    skillGaps: [{ type: String, trim: true }],
    preferredMentorshipStyle: {
      type: String,
      enum: ['structured', 'flexible', 'project-based', 'career-guidance', 'technical-deep-dive', ''],
      default: '',
    },
    learningGoals: [{ type: String, trim: true }],
    bio: { type: String, maxlength: 2000 },
    location: String,
    linkedinUrl: String,
    githubUrl: String,
    availability: String,
  },
  { timestamps: true }
);

studentProfileSchema.index({ skills: 1 });
studentProfileSchema.index({ interests: 1 });
studentProfileSchema.index({ preferredIndustry: 1 });

export const StudentProfile = mongoose.model<IStudentProfile>('StudentProfile', studentProfileSchema);
