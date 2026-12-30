import mongoose, { Schema, Document } from 'mongoose';
import { EntrepreneurProfile } from '../../src/types/index';

export interface IUser extends Document {
  name: string;
  username?: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'user' | 'admin';
  dateOfBirth?: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Transgender' | 'Other' | 'Prefer not to say';
  state?: string;
  district?: string;
  educationLevel?: string;
  course?: string;
  department?: string;
  college?: string;
  currentYear?: string;
  passingYear?: string;
  degreeCertificateObtained?: boolean;
  category?: string;
  incomeRange?: string;
  employmentStatus?: string;
  studentStatus?: string;
  disabilityStatus?: string;
  disabilityCategory?: string;
  disabilityPercentage?: number;
  disabilityCertificateAvailable?: boolean;
  maritalStatus?: string;
  parentStatus?: string;
  numberOfChildren?: number;
  childrenGender?: string;
  welfareBoardMember?: boolean;
  beneficiaryCategories?: string[];
  nationality?: string;
  interests: string[];
  selectedCategories?: string[];
  selectedExams?: string[];
  fieldOfStudy?: string;
  targetOpportunityTypes?: string[];
  targetInterests?: string[];
  deadlinePreference?: 'Open Applications' | 'Closing Soon' | 'Upcoming Opportunities' | 'All';
  targetLocation?: string;
  isProfileComplete?: boolean;
  profileCompleted?: boolean;
  entrepreneurProfile?: EntrepreneurProfile;
  notificationPreferences: {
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
  lastLoginAt?: Date;
  lastActiveAt?: Date;
  loginCount?: number;
  privacyConsent?: boolean;
  privacyConsentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    dateOfBirth: { type: String },
    age: { type: Number },
    gender: { type: String, enum: ['Male', 'Female', 'Transgender', 'Other', 'Prefer not to say'] },
    state: { type: String },
    district: { type: String },
    educationLevel: { type: String },
    course: { type: String },
    department: { type: String },
    college: { type: String },
    currentYear: { type: String },
    passingYear: { type: String },
    degreeCertificateObtained: { type: Boolean },
    category: { type: String },
    incomeRange: { type: String },
    employmentStatus: { type: String },
    studentStatus: { type: String },
    disabilityStatus: { type: String, default: 'None' },
    disabilityCategory: { type: String },
    disabilityPercentage: { type: Number },
    disabilityCertificateAvailable: { type: Boolean },
    maritalStatus: { type: String },
    parentStatus: { type: String },
    numberOfChildren: { type: Number },
    childrenGender: { type: String },
    welfareBoardMember: { type: Boolean },
    beneficiaryCategories: { type: [String], default: [] },
    nationality: { type: String, default: 'Indian' },
    isProfileComplete: { type: Boolean, default: false },
    profileCompleted: { type: Boolean, default: false },
    interests: { type: [String], default: [] },
    selectedCategories: { type: [String], default: [] },
    selectedExams: { type: [String], default: [] },
    fieldOfStudy: { type: String },
    targetOpportunityTypes: { type: [String], default: [] },
    targetInterests: { type: [String], default: [] },
    deadlinePreference: { type: String, default: 'All' },
    targetLocation: { type: String },
    entrepreneurProfile: {
      hasIdea: { type: Boolean, default: false },
      hasProjectPrototype: { type: Boolean, default: false },
      lookingForResearchFunding: { type: Boolean, default: false },
      wantsToStartBusiness: { type: Boolean, default: false },
      hasRegisteredStartup: { type: Boolean, default: false },
      ruralAgritechInterest: { type: Boolean, default: false },
      needsIncubationMentorship: { type: Boolean, default: false },
      needsEquipmentPrototypeFunding: { type: Boolean, default: false },
      startupStage: { type: String },
      preferredSectors: { type: [String], default: [] },
      researchArea: { type: String }
    },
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
    },
    lastLoginAt: { type: Date, index: true },
    lastActiveAt: { type: Date, index: true },
    loginCount: { type: Number, default: 0 },
    privacyConsent: { type: Boolean, default: true },
    privacyConsentAt: { type: Date }
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
