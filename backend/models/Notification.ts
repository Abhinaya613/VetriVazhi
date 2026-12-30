import mongoose, { Schema, Document } from 'mongoose';
import { NotificationType } from '../../src/types/index';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId | string;
  opportunityId?: mongoose.Types.ObjectId | string;
  title: string;
  message: string;
  type: NotificationType;
  milestone?: string;
  eventKey?: string;
  category?: string;
  subcategory?: string;
  opportunityTitle?: string;
  opportunityType?: string;
  whyMatched?: string;
  eligibilityStatus?: string;
  currentStatus?: string;
  publishedDate?: string;
  applicationOpeningDate?: string;
  applicationDeadline?: string;
  daysRemaining?: number;
  officialSourceUrl?: string;
  officialApplicationUrl?: string;
  officialSourceName?: string;
  lastVerified?: string;
  channel?: 'in_app' | 'email' | 'web_push';
  deliveryStatus?: 'delivered' | 'pending' | 'failed';
  deliveryError?: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.Mixed, required: true, index: true },
    opportunityId: { type: Schema.Types.Mixed, ref: 'Opportunity' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'NEW_OPPORTUNITY',
        'DEADLINE_REMINDER',
        'OPPORTUNITY_UPDATE',
        'SAVED_OPPORTUNITY_DEADLINE',
        'APPLICATION_OPEN',
        'ADMIT_CARD',
        'EXAM_DATE',
        'RESULT_PUBLISHED',
        'OFFICIAL_CORRECTION',
        'ADMIN_FEEDBACK_ALERT'
      ],
      required: true
    },
    milestone: { type: String },
    eventKey: { type: String, index: true },
    category: { type: String },
    subcategory: { type: String },
    opportunityTitle: { type: String },
    opportunityType: { type: String },
    whyMatched: { type: String },
    eligibilityStatus: { type: String },
    currentStatus: { type: String },
    publishedDate: { type: String },
    applicationOpeningDate: { type: String },
    applicationDeadline: { type: String },
    daysRemaining: { type: Number },
    officialSourceUrl: { type: String },
    officialApplicationUrl: { type: String },
    officialSourceName: { type: String },
    lastVerified: { type: String },
    channel: {
      type: String,
      enum: ['in_app', 'email', 'web_push'],
      default: 'in_app',
      index: true
    },
    deliveryStatus: {
      type: String,
      enum: ['delivered', 'pending', 'failed'],
      default: 'delivered',
      index: true
    },
    deliveryError: { type: String },
    read: { type: Boolean, default: false, index: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const NotificationModel = mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
