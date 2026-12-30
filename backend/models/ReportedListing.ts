import mongoose, { Schema, Document } from 'mongoose';

export interface IReportedListing extends Document {
  opportunityId: string;
  opportunityTitle?: string;
  userId?: string;
  userEmail?: string;
  reason:
    | 'Misleading Information'
    | 'Expired Listing'
    | 'Broken Official Link'
    | 'Fake/Scam Attempt'
    | 'Outdated Fee or Deadline'
    | 'Other';
  details: string;
  status: 'Pending Review' | 'Verified & Fixed' | 'Dismissed';
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReportedListingSchema = new Schema<IReportedListing>(
  {
    opportunityId: { type: String, required: true, index: true },
    opportunityTitle: { type: String },
    userId: { type: String },
    userEmail: { type: String },
    reason: {
      type: String,
      enum: [
        'Misleading Information',
        'Expired Listing',
        'Broken Official Link',
        'Fake/Scam Attempt',
        'Outdated Fee or Deadline',
        'Other'
      ],
      required: true
    },
    details: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending Review', 'Verified & Fixed', 'Dismissed'],
      default: 'Pending Review'
    },
    adminNotes: { type: String, default: '' }
  },
  { timestamps: true }
);

export const ReportedListingModel =
  mongoose.models.ReportedListing ||
  mongoose.model<IReportedListing>('ReportedListing', ReportedListingSchema);
