import mongoose, { Schema, Document } from 'mongoose';

export type ApplicationStage =
  | 'Saved'
  | 'Planning to Apply'
  | 'In Progress'
  | 'Applied'
  | 'Exam/Interview'
  | 'Result';

export type ResultOutcome = 'Pending' | 'Selected' | 'Waitlisted' | 'Not Selected';

export interface IApplication extends Document {
  userId: string;
  opportunityId: string;
  status: ApplicationStage;
  stageName?: string;
  notes?: string;
  appliedDate?: string;
  examDate?: string;
  interviewDate?: string;
  resultStatus?: ResultOutcome;
  resultNotes?: string;
  documentsReady?: string[];
  reminderEnabled?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    userId: { type: String, required: true, index: true },
    opportunityId: { type: String, ref: 'Opportunity', required: true, index: true },
    status: {
      type: String,
      enum: ['Saved', 'Planning to Apply', 'In Progress', 'Applied', 'Exam/Interview', 'Result'],
      default: 'Planning to Apply'
    },
    stageName: { type: String, default: 'Preparing application documents' },
    notes: { type: String, default: '' },
    appliedDate: { type: String },
    examDate: { type: String },
    interviewDate: { type: String },
    resultStatus: {
      type: String,
      enum: ['Pending', 'Selected', 'Waitlisted', 'Not Selected'],
      default: 'Pending'
    },
    resultNotes: { type: String, default: '' },
    documentsReady: { type: [String], default: [] },
    reminderEnabled: { type: Boolean, default: true }
  },
  { timestamps: true }
);

ApplicationSchema.index({ userId: 1, opportunityId: 1 }, { unique: true });

export const ApplicationModel =
  mongoose.models.Application || mongoose.model<IApplication>('Application', ApplicationSchema);
