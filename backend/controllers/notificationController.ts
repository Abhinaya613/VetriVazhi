import { Response } from 'express';
import { dbRepository } from '../services/dbRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  checkAndSendDeadlineReminders,
  dispatchOfficialNotificationEvent
} from '../services/deadlineNotifier';
import {
  getEffectiveSelectedCategories,
  normalizeNotificationPreferences
} from '../../src/utils/subscriptionOptions';

export const getNotifications = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    // Sync deadline status + evaluate valid reminders before returning user feed
    await checkAndSendDeadlineReminders();

    const user = await dbRepository.users.findById(userId);
    const notifications = await dbRepository.notifications.findByUserId(userId);
    const unreadCount = (notifications || []).filter((n: any) => !n.read).length;

    const prefs = normalizeNotificationPreferences(user?.notificationPreferences);
    const selectedCategories = user ? getEffectiveSelectedCategories(user) : [];
    const selectedExams = Array.isArray(user?.selectedExams) ? user.selectedExams : [];

    res.status(200).json({
      success: true,
      unreadCount,
      notifications: notifications || [],
      subscriptionSummary: {
        subscriptionActive: prefs.subscriptionActive,
        selectedCategories,
        selectedExams,
        notificationPreferences: prefs
      }
    });
  } catch (error: any) {
    console.error('[NotificationController.getNotifications] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve notifications.' });
  }
};

export const markNotificationAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    const { id } = req.params;
    const updated = await dbRepository.notifications.markAsRead(id, userId!);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Notification not found.' });
      return;
    }
    res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      notification: updated
    });
  } catch (error: any) {
    console.error('[NotificationController.markNotificationAsRead] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
};

export const markAllAsRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    await dbRepository.notifications.markAllAsRead(userId!);
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (error: any) {
    console.error('[NotificationController.markAllAsRead] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark all as read.' });
  }
};

export const getNotificationPreferences = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }
    const user = await dbRepository.users.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }
    const prefs = normalizeNotificationPreferences(user.notificationPreferences);
    const selectedCategories = Array.isArray(user.selectedCategories)
      ? user.selectedCategories
      : getEffectiveSelectedCategories(user);
    const selectedExams = Array.isArray(user.selectedExams) ? user.selectedExams : [];

    res.status(200).json({
      success: true,
      selectedCategories,
      selectedExams,
      notificationPreferences: prefs
    });
  } catch (error: any) {
    console.error('[NotificationController.getNotificationPreferences] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load notification preferences.' });
  }
};

export const updateNotificationPreferences = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    const user = await dbRepository.users.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const { selectedCategories, selectedExams, notificationPreferences } = req.body;
    const updatePayload: any = {};

    if (Array.isArray(selectedCategories)) {
      const normalized = getEffectiveSelectedCategories({ selectedCategories });
      updatePayload.selectedCategories = normalized;
      updatePayload.interests = normalized;
      if (!normalized.includes('Government Exams') && selectedExams === undefined) {
        updatePayload.selectedExams = [];
      }
    }

    if (Array.isArray(selectedExams)) {
      updatePayload.selectedExams = Array.from(new Set(selectedExams.filter(Boolean)));
    }

    if (notificationPreferences !== undefined) {
      updatePayload.notificationPreferences = normalizeNotificationPreferences({
        ...normalizeNotificationPreferences(user.notificationPreferences),
        ...notificationPreferences,
        reminderDays: {
          ...normalizeNotificationPreferences(user.notificationPreferences).reminderDays,
          ...(notificationPreferences.reminderDays || {})
        },
        eventTypes: {
          ...normalizeNotificationPreferences(user.notificationPreferences).eventTypes,
          ...(notificationPreferences.eventTypes || {})
        }
      });
    }

    const updatedUser = await dbRepository.users.updateById(userId, updatePayload);
    if (!updatedUser) {
      res.status(404).json({ success: false, message: 'User update failed.' });
      return;
    }

    await dbRepository.userPreferences.upsertByUserId(userId, {
      interests: updatedUser.interests || [],
      selectedCategories: updatedUser.selectedCategories || [],
      selectedExams: updatedUser.selectedExams || [],
      notificationPreferences: normalizeNotificationPreferences(updatedUser.notificationPreferences)
    });

    const safeUser = updatedUser.toObject ? updatedUser.toObject() : { ...updatedUser };
    delete safeUser.passwordHash;
    if (safeUser._id) safeUser._id = safeUser._id.toString();

    res.status(200).json({
      success: true,
      message: 'Notification subscriptions & preferences saved.',
      selectedCategories: safeUser.selectedCategories || [],
      selectedExams: safeUser.selectedExams || [],
      notificationPreferences: normalizeNotificationPreferences(safeUser.notificationPreferences),
      user: safeUser
    });
  } catch (error: any) {
    console.error('[NotificationController.updateNotificationPreferences] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notification preferences.' });
  }
};

export const triggerNotificationEvaluation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const reminderResult = await checkAndSendDeadlineReminders();
    let eventResult = null;

    if (req.body?.opportunityId) {
      const opp = await dbRepository.opportunities.findById(req.body.opportunityId);
      if (!opp) {
        res.status(404).json({ success: false, message: 'Opportunity not found for evaluation.' });
        return;
      }
      eventResult = await dispatchOfficialNotificationEvent({
        opportunity: opp,
        type: req.body.type || 'NEW_OPPORTUNITY',
        milestone: req.body.milestone || 'OPENED',
        eventKey: req.body.eventKey
      });
    }

    res.status(200).json({
      success: true,
      reminderResult,
      eventResult
    });
  } catch (error: any) {
    console.error('[NotificationController.triggerNotificationEvaluation] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to evaluate notifications.' });
  }
};
