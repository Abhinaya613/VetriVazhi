import mongoose, { Schema, Document } from 'mongoose';

export interface IEligibilityRule extends Document {
  opportunityId: mongoose.Types.ObjectId | string;
  opportunityTitle: string;
  ageMin?: number;
  ageMax?: number;
  requiredEducation: string[];
  requiredCourses?: string[];
  fieldOfStudy?: string[];
  incomeCeiling?: number;
  incomeCriteria?: string;
  stateRestrictions: string[];
  socialCategories: string[];
  genderCriteria: string;
  disabilityCriteria: string;
  mandatoryConditions: string[];
  requiredDocuments: string[];
  officialSourceUrl: string;
  isRuleVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EligibilityRuleSchema = new Schema<IEligibilityRule>(
  {
    opportunityId: { type: Schema.Types.Mixed, required: true, unique: true, index: true },
    opportunityTitle: { type: String, required: true },
    ageMin: { type: Number },
    ageMax: { type: Number },
    requiredEducation: [{ type: String }],
    requiredCourses: [{ type: String }],
    fieldOfStudy: [{ type: String }],
    incomeCeiling: { type: Number },
    incomeCriteria: { type: String },
    stateRestrictions: [{ type: String }],
    socialCategories: [{ type: String }],
    genderCriteria: { type: String, default: 'All' },
    disabilityCriteria: { type: String, default: 'All' },
    mandatoryConditions: [{ type: String }],
    requiredDocuments: [{ type: String }],
    officialSourceUrl: { type: String, required: true },
    isRuleVerified: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export const EligibilityRuleModel =
  mongoose.models.EligibilityRule || mongoose.model<IEligibilityRule>('EligibilityRule', EligibilityRuleSchema);
