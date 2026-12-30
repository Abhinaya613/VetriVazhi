import { Response } from 'express';
import { dbRepository } from '../services/dbRepository';
import { AuthenticatedRequest } from '../middleware/auth';

export const getSavedOpportunities = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }
    const saved = await dbRepository.saved.findUserSaved(userId);
    const withSavedFlag = saved.map((o: any) => ({ ...o, isSaved: true }));
    res.status(200).json({
      success: true,
      count: withSavedFlag.length,
      saved: withSavedFlag
    });
  } catch (error: any) {
    console.error('[SavedController.getSavedOpportunities] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve saved opportunities.' });
  }
};

export const saveOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Opportunity ID is required.' });
      return;
    }

    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    await dbRepository.saved.save(userId, id);
    await dbRepository.userActivities.record(userId, 'save_opportunity').catch(() => {});
    res.status(200).json({
      success: true,
      message: 'Opportunity saved successfully.',
      isSaved: true
    });
  } catch (error: any) {
    console.error('[SavedController.saveOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Error saving opportunity.' });
  }
};

export const removeSavedOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Opportunity ID is required.' });
      return;
    }

    await dbRepository.saved.remove(userId, id);
    res.status(200).json({
      success: true,
      message: 'Opportunity removed from saved collection.',
      isSaved: false
    });
  } catch (error: any) {
    console.error('[SavedController.removeSavedOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Error removing saved opportunity.' });
  }
};
