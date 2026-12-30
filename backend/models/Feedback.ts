import mongoose, { Schema, Document } from 'mongoose';
import { FeedbackCategory, FeedbackStatus } from '../../src/types/index';

export interface IFeedback extends Document {
  referenceCode: string;
  userId?: mongoose.Types.ObjectId | string;
  name: string;
  email: string;
  phone?: string;
  category: FeedbackCategory;
  subject: string;
  message: string;
  opportunityTitle?: string;
  rating: number;
  usageFrequency?: string;
  usefulFeatures?: string[];
  discoveredOpportunity?: 'Yes' | 'No' | 'Still Exploring';
  informationAccuracy?: 'Very Accurate' | 'Mostly Accurate' | 'Sometimes Incorrect' | 'Not Sure';
  suggestions?: string;
  reportedProblems?: string[];
  problemDescription?: string;
  recommendation?: 'Definitely' | 'Maybe' | 'No';
  contactPermission?: boolean;
  adminRead: boolean;
  status: FeedbackStatus;
  adminResponse?: string;
  reviewedAt?: Date;
  reviewedBy?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.Mixed, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    category: {
      type: String,
      enum: [
        'General Feedback',
        'Question about an Exam',
        'Question about a Scholarship',
        'Question about a Scheme',
        'Report Outdated Details',
        'Application Assistance',
        'Suggest Scheme / Exam',
        'Other'
      ],
      default: 'General Feedback',
      required: true
    },
    subject: { type: String, default: 'Platform Feedback', trim: true },
    message: { type: String, default: '', trim: true },
    opportunityTitle: { type: String, trim: true },
    rating: { type: Number, min: 1, max: 5, required: true, default: 5 },
    usageFrequency: { type: String, trim: true },
    usefulFeatures: { type: [String], default: [] },
    discoveredOpportunity: { type: String, enum: ['Yes', 'No', 'Still Exploring'] },
    informationAccuracy: {
      type: String,
      enum: ['Very Accurate', 'Mostly Accurate', 'Sometimes Incorrect', 'Not Sure']
    },
    suggestions: { type: String, trim: true },
    reportedProblems: { type: [String], default: [] },
    problemDescription: { type: String, trim: true },
    recommendation: { type: String, enum: ['Definitely', 'Maybe', 'No'] },
    contactPermission: { type: Boolean, default: false },
    adminRead: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'in_review', 'resolved', 'closed'],
      default: 'pending',
      index: true
    },
    adminResponse: { type: String },
    reviewedAt: { type: Date },
    reviewedBy: { type: String },
    resolvedAt: { type: Date },
    resolvedBy: { type: String }
  },
  { timestamps: true }
);

export const FeedbackModel = mongoose.models.Feedback || mongoose.model<IFeedback>('Feedback', FeedbackSchema);
