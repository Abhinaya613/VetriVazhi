import mongoose, { Schema, Document } from 'mongoose';

export type UserActivityEventType =
  | 'register'
  | 'login'
  | 'session_active'
  | 'profile_update'
  | 'save_opportunity'
  | 'track_application'
  | 'submit_feedback';

export interface IUserActivity extends Document {
  userId: string;
  eventType: UserActivityEventType;
  activityDay: string; // YYYY-MM-DD for accurate DAU/WAU/MAU & returning user calculation
  createdAt: Date;
}

const UserActivitySchema = new Schema<IUserActivity>(
  {
    userId: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: [
        'register',
        'login',
        'session_active',
        'profile_update',
        'save_opportunity',
        'track_application',
        'submit_feedback'
      ],
      required: true,
      index: true
    },
    activityDay: { type: String, required: true, index: true }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

UserActivitySchema.index({ userId: 1, activityDay: 1, eventType: 1 });

export const UserActivityModel =
  mongoose.models.UserActivity || mongoose.model<IUserActivity>('UserActivity', UserActivitySchema);
