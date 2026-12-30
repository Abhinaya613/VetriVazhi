import mongoose, { Schema, Document } from 'mongoose';
import { CollectionMethod } from '../../src/types/index';

export interface ISource extends Document {
  name: string;
  officialUrl: string;
  category: string;
  collectionMethod: CollectionMethod;
  active: boolean;
  connectorStatus: 'Working' | 'Limited' | 'Requires Manual Entry' | 'Pending Integration';
  lastChecked?: string;
  lastAttemptedCheck?: string;
  lastSuccessfulCheck?: string;
  lastSuccessfulUpdate?: string;
  lastStatus: 'Success' | 'Warning' | 'Error' | 'Pending';
  errorMessage?: string;
  errorCount: number;
  verificationStatus: 'Verified Official' | 'Under Review';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SourceSchema = new Schema<ISource>(
  {
    name: { type: String, required: true, trim: true },
    officialUrl: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    collectionMethod: {
      type: String,
      required: true,
      enum: ['API', 'RSS', 'WEB', 'PDF', 'MANUAL'],
      default: 'MANUAL'
    },
    active: { type: Boolean, default: true },
    connectorStatus: {
      type: String,
      enum: ['Working', 'Limited', 'Requires Manual Entry', 'Pending Integration'],
      default: 'Working'
    },
    lastChecked: { type: String },
    lastAttemptedCheck: { type: String },
    lastSuccessfulCheck: { type: String },
    lastSuccessfulUpdate: { type: String },
    lastStatus: {
      type: String,
      enum: ['Success', 'Warning', 'Error', 'Pending'],
      default: 'Pending'
    },
    errorMessage: { type: String },
    errorCount: { type: Number, default: 0 },
    verificationStatus: {
      type: String,
      enum: ['Verified Official', 'Under Review'],
      default: 'Verified Official'
    },
    notes: { type: String }
  },
  { timestamps: true }
);

export const SourceModel = mongoose.models.Source || mongoose.model<ISource>('Source', SourceSchema);
