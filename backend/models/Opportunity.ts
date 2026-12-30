import mongoose, { Schema, Document } from 'mongoose';
import { OpportunityType, OpportunityStatus, FundingType, FundingCategory } from '../../src/types/index';

export interface IOpportunity extends Document {
  title: string;
  type: OpportunityType;
  subcategory?: string;
  examName?: string;
  publishedDate?: string;
  description: string;
  purpose?: string;
  eligibleApplicants?: string[];
  fundingAmount?: string;
  fundingType?: FundingType;
  fundingCategory?: FundingCategory;
  entrepreneurCategory?: string;
  sector?: string[];
  researchArea?: string;
  projectStage?: string;
  studentEligibility?: boolean;
  startupRegistrationRequired?: string;
  applicationSteps?: string[];
  verificationStatus?: 'Verified Official' | 'Pending Review' | 'Not confirmed check official source';
  linkVerificationStatus?: 'Verified' | 'Needs Verification';
  linkVerificationNote?: string;
  state: string;
  district?: string;
  eligibility: string;
  education: string[];
  category: string[];
  ageMin?: number;
  ageMax?: number;
  incomeCriteria?: string;
  genderCriteria: string;
  disabilityCriteria: string;
  implementingAgency?: string;
  interestSubvention?: string;
  promoterContribution?: string;
  ageLimit?: string;
  educationalQualification?: string;
  trainingRequirement?: string;
  collateralRequirement?: string;
  specialFeatures?: string;
  applicationStartDate?: string;
  applicationDeadline?: string;
  hasDeadline?: boolean;
  requiredDocuments: string[];
  officialSourceName: string;
  officialSourceUrl: string;
  officialDetailsUrl?: string;
  officialApplicationUrl?: string;
  lastVerified: string;
  status: OpportunityStatus;
  isSampleData: boolean;
  isInternational?: boolean;
  destinationCountry?: string;
  degreeLevel?: string;
  awardCoverage?: string;
  fundingCoverageType?: 'Fully Funded' | 'Partially Funded' | 'Tuition Waiver' | 'Stipend Only';
  fundingSourceType?: 'Government-funded' | 'University-funded' | 'Bilateral' | 'International Organization';
  isDeadlineVerified?: boolean;
  sourceLastChecked?: string;
  applicationOpeningDate?: string;
  interests?: string[];
  fieldOfStudy?: string[];
  academicRequirements?: string;
  indianCitizensEligible?: boolean;
  languageRequirements?: string;
  isTNWelfareScheme?: boolean;
  schemeId?: string;
  governmentType?: 'State' | 'Central' | 'Joint (State & Central)';
  implementingDepartment?: string;
  mainBeneficiaryCategory?: string;
  beneficiaryCategories?: string[];
  targetBeneficiary?: string;
  benefits?: string;
  benefitType?: string;
  benefitAmount?: string;
  maritalStatusCriteria?: string[];
  parentStatusCriteria?: string[];
  numberOfChildrenCriteria?: string;
  childrenGenderCriteria?: string;
  disabilityCategories?: string[];
  disabilityPercentageMin?: number;
  disabilityCertificateRequired?: boolean;
  welfareBoardRequired?: boolean;
  applicationMethod?: string;
  schemeApplicationStatus?: 'Open' | 'Periodic' | 'Not Accepting' | 'Continuing Service' | 'To Be Verified';
  verificationNotes?: string;
  isActive?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OpportunitySchema = new Schema<IOpportunity>(
  {
    title: { type: String, required: true, trim: true },
    type: { 
      type: String, 
      required: true,
      enum: [
        'Scholarship',
        'International Scholarship',
        'Government Scheme',
        'Competitive Exam',
        'Government Job',
        'Entrepreneurship',
        'Self Employment',
        'Entrance Exam',
        'Internship',
        'Welfare',
        'Education',
        'Skill Development',
        'Housing',
        'Agriculture',
        'Other'
      ]
    },
    subcategory: { type: String },
    examName: { type: String },
    publishedDate: { type: String },
    isInternational: { type: Boolean, default: false },
    destinationCountry: { type: String },
    degreeLevel: { type: String },
    awardCoverage: { type: String },
    languageRequirements: { type: String },
    description: { type: String, required: true },
    purpose: { type: String },
    eligibleApplicants: { type: [String], default: [] },
    fundingAmount: { type: String },
    fundingType: { type: String },
    fundingCategory: { type: String },
    entrepreneurCategory: { type: String },
    sector: { type: [String], default: [] },
    researchArea: { type: String },
    projectStage: { type: String },
    studentEligibility: { type: Boolean, default: false },
    startupRegistrationRequired: { type: String },
    applicationSteps: { type: [String], default: [] },
    verificationStatus: { type: String, default: 'Verified Official' },
    linkVerificationStatus: { type: String, enum: ['Verified', 'Needs Verification'], default: 'Verified' },
    linkVerificationNote: { type: String },
    state: { type: String, required: true, default: 'All India' },
    district: { type: String, default: 'All Districts' },
    eligibility: { type: String, required: true },
    education: { type: [String], default: [] },
    category: { type: [String], default: ['All'] },
    ageMin: { type: Number },
    ageMax: { type: Number },
    incomeCriteria: { type: String },
    genderCriteria: { type: String, default: 'All' },
    disabilityCriteria: { type: String, default: 'All' },
    implementingAgency: { type: String },
    interestSubvention: { type: String },
    promoterContribution: { type: String },
    ageLimit: { type: String },
    educationalQualification: { type: String },
    trainingRequirement: { type: String },
    collateralRequirement: { type: String },
    specialFeatures: { type: String },
    applicationStartDate: { type: String, required: false },
    applicationOpeningDate: { type: String, required: false },
    applicationDeadline: { type: String, required: false },
    hasDeadline: { type: Boolean, default: false },
    isDeadlineVerified: { type: Boolean, default: true },
    sourceLastChecked: { type: String },
    fieldOfStudy: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    requiredDocuments: { type: [String], default: [] },
    officialSourceName: { type: String, required: true },
    officialSourceUrl: { type: String, required: true },
    officialDetailsUrl: { type: String },
    officialApplicationUrl: { type: String },
    lastVerified: { type: String, required: true },
    status: { 
      type: String, 
      enum: ['Active', 'Applications Open', 'Closing Soon', 'Upcoming', 'Closed', 'Result Published', 'Archived', 'Flagged For Review'],
      default: 'Active'
    },
    isSampleData: { type: Boolean, default: true },
    isTNWelfareScheme: { type: Boolean, default: false },
    schemeId: { type: String, index: true },
    governmentType: { type: String, enum: ['State', 'Central', 'Joint (State & Central)'] },
    implementingDepartment: { type: String },
    mainBeneficiaryCategory: { type: String },
    beneficiaryCategories: { type: [String], default: [] },
    targetBeneficiary: { type: String },
    benefits: { type: String },
    benefitType: { type: String },
    benefitAmount: { type: String },
    maritalStatusCriteria: { type: [String], default: [] },
    parentStatusCriteria: { type: [String], default: [] },
    numberOfChildrenCriteria: { type: String },
    childrenGenderCriteria: { type: String },
    disabilityCategories: { type: [String], default: [] },
    disabilityPercentageMin: { type: Number },
    disabilityCertificateRequired: { type: Boolean, default: false },
    welfareBoardRequired: { type: Boolean, default: false },
    applicationMethod: { type: String },
    schemeApplicationStatus: {
      type: String,
      enum: ['Open', 'Periodic', 'Not Accepting', 'Continuing Service', 'To Be Verified']
    },
    verificationNotes: { type: String },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

OpportunitySchema.index({ title: 'text', description: 'text', eligibility: 'text' });
OpportunitySchema.index({ type: 1, state: 1, applicationDeadline: 1 });
OpportunitySchema.index({ isTNWelfareScheme: 1, beneficiaryCategories: 1, schemeApplicationStatus: 1 });

export const OpportunityModel = mongoose.models.Opportunity || mongoose.model<IOpportunity>('Opportunity', OpportunitySchema);
