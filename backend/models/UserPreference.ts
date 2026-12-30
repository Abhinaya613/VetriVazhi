import mongoose, { Schema, Document } from 'mongoose';

export interface IUserPreference extends Document {
  userId: mongoose.Types.ObjectId | string;
  interests: string[];
  selectedCategories?: string[];
  selectedExams?: string[];
  targetOpportunityTypes: string[];
  targetInterests: string[];
  fieldOfStudy?: string;
  deadlinePreference?: string;
  targetLocation?: string;
  filters?: Record<string, any>;
  notificationPreferences?: {
    subscriptionActive?: boolean;
    email: boolean;
    inApp: boolean;
    deadlineAlerts: boolean;
    reminderDays?: {
      sevenDays: boolean;
      threeDays: boolean;
      oneDay: boolean;
    };
    eventTypes?: {
      newAnnouncements: boolean;
      applicationForms: boolean;
      admitCards: boolean;
      examDates: boolean;
      results: boolean;
      corrections: boolean;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserPreferenceSchema = new Schema<IUserPreference>(
  {
    userId: { type: Schema.Types.Mixed, required: true, unique: true, index: true },
    interests: [{ type: String }],
    selectedCategories: [{ type: String }],
    selectedExams: [{ type: String }],
    targetOpportunityTypes: [{ type: String }],
    targetInterests: [{ type: String }],
    fieldOfStudy: { type: String, default: 'All' },
    deadlinePreference: { type: String, default: 'All' },
    targetLocation: { type: String, default: 'All India' },
    filters: { type: Schema.Types.Mixed, default: {} },
    notificationPreferences: {
      subscriptionActive: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      deadlineAlerts: { type: Boolean, default: true },
      reminderDays: {
        sevenDays: { type: Boolean, default: true },
        threeDays: { type: Boolean, default: true },
        oneDay: { type: Boolean, default: true }
      },
      eventTypes: {
        newAnnouncements: { type: Boolean, default: true },
        applicationForms: { type: Boolean, default: true },
        admitCards: { type: Boolean, default: true },
        examDates: { type: Boolean, default: true },
        results: { type: Boolean, default: true },
        corrections: { type: Boolean, default: true }
      }
    }
  },
  { timestamps: true }
);

export const UserPreferenceModel =
  mongoose.models.UserPreference || mongoose.model<IUserPreference>('UserPreference', UserPreferenceSchema);
