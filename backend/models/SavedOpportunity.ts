import mongoose, { Schema, Document } from 'mongoose';

export interface ISavedOpportunity extends Document {
  userId: mongoose.Types.ObjectId | string;
  opportunityId: mongoose.Types.ObjectId | string;
  savedAt: Date;
}

const SavedOpportunitySchema = new Schema<ISavedOpportunity>(
  {
    userId: { type: Schema.Types.Mixed, required: true, index: true },
    opportunityId: { type: Schema.Types.Mixed, ref: 'Opportunity', required: true, index: true },
    savedAt: { type: Date, default: Date.now }
  },
  { timestamps: false }
);

SavedOpportunitySchema.index({ userId: 1, opportunityId: 1 }, { unique: true });

export const SavedOpportunityModel = mongoose.models.SavedOpportunity || mongoose.model<ISavedOpportunity>('SavedOpportunity', SavedOpportunitySchema);
