import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { dbRepository } from '../services/dbRepository';

export const getUserApplications = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const applications = await dbRepository.applications.findByUserId(userId);
    res.status(200).json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (error: any) {
    console.error('[ApplicationController.getUserApplications] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve application tracking data.' });
  }
};

export const getApplicationById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const { id } = req.params;
    const app = await dbRepository.applications.findById(id);
    if (!app) {
      res.status(404).json({ success: false, message: 'Application record not found.' });
      return;
    }

    if (app.userId.toString() !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Access denied.' });
      return;
    }

    res.status(200).json({ success: true, application: app });
  } catch (error: any) {
    console.error('[ApplicationController.getApplicationById] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve application.' });
  }
};

export const createOrTrackApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const {
      opportunityId,
      status = 'Planning to Apply',
      stageName = 'Preparing application',
      notes = '',
      appliedDate,
      examDate,
      interviewDate,
      resultStatus = 'Pending',
      resultNotes = '',
      documentsReady = [],
      reminderEnabled = true
    } = req.body;

    if (!opportunityId) {
      res.status(400).json({ success: false, message: 'opportunityId is required.' });
      return;
    }

    const opp = await dbRepository.opportunities.findById(opportunityId);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const record = await dbRepository.applications.createOrUpdate(userId, opportunityId, {
      status,
      stageName,
      notes,
      appliedDate,
      examDate,
      interviewDate,
      resultStatus,
      resultNotes,
      documentsReady,
      reminderEnabled
    });

    await dbRepository.userActivities.record(userId, 'track_application').catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Application tracked successfully.',
      application: record
    });
  } catch (error: any) {
    console.error('[ApplicationController.createOrTrackApplication] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to record application.' });
  }
};

export const updateApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const existing = await dbRepository.applications.findById(id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Application record not found.' });
      return;
    }

    if (existing.userId.toString() !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Forbidden.' });
      return;
    }

    const updated = await dbRepository.applications.updateById(id, req.body);
    res.status(200).json({
      success: true,
      message: 'Application tracking updated.',
      application: updated
    });
  } catch (error: any) {
    console.error('[ApplicationController.updateApplication] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update application.' });
  }
};

export const deleteApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const existing = await dbRepository.applications.findById(id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Application record not found.' });
      return;
    }

    if (existing.userId.toString() !== userId && req.user?.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Forbidden.' });
      return;
    }

    await dbRepository.applications.deleteById(id);
    res.status(200).json({ success: true, message: 'Application untracked.' });
  } catch (error: any) {
    console.error('[ApplicationController.deleteApplication] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete application record.' });
  }
};
