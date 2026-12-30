import mongoose, { Schema, Document } from 'mongoose';

export interface ISourceVerification extends Document {
  sourceId?: mongoose.Types.ObjectId | string;
  sourceName: string;
  officialSourceUrl: string;
  sourceType: string;
  verificationStatus: 'Verified' | 'Pending' | 'Failed' | 'Suspicious';
  lastVerified: string;
  lastChecked: string;
  httpStatusCode?: number;
  hasActivePortal: boolean;
  sourceCheckResults: string;
  errorDetails?: string;
  verifiedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SourceVerificationSchema = new Schema<ISourceVerification>(
  {
    sourceId: { type: Schema.Types.Mixed, index: true },
    sourceName: { type: String, required: true },
    officialSourceUrl: { type: String, required: true, index: true },
    sourceType: { type: String, default: 'Government Portal' },
    verificationStatus: {
      type: String,
      enum: ['Verified', 'Pending', 'Failed', 'Suspicious'],
      default: 'Verified',
      index: true
    },
    lastVerified: { type: String, required: true },
    lastChecked: { type: String, required: true },
    httpStatusCode: { type: Number, default: 200 },
    hasActivePortal: { type: Boolean, default: true },
    sourceCheckResults: { type: String, default: 'Official portal reachable and active' },
    errorDetails: { type: String },
    verifiedBy: { type: String, default: 'Automated Official Verifier' }
  },
  { timestamps: true }
);

export const SourceVerificationModel =
  mongoose.models.SourceVerification ||
  mongoose.model<ISourceVerification>('SourceVerification', SourceVerificationSchema);
