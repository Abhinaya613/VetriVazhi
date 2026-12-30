import { Response } from 'express';
import { dbRepository } from '../services/dbRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  getEffectiveSelectedCategories,
  normalizeNotificationPreferences
} from '../../src/utils/subscriptionOptions';

export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please sign in.' });
      return;
    }
    const user = await dbRepository.users.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'Profile not found.' });
      return;
    }
    const safeUser = user.toObject ? user.toObject() : { ...user };
    delete safeUser.passwordHash;
    if (safeUser._id) safeUser._id = safeUser._id.toString();
    safeUser.selectedCategories = Array.isArray(safeUser.selectedCategories)
      ? safeUser.selectedCategories
      : getEffectiveSelectedCategories(safeUser);
    safeUser.selectedExams = Array.isArray(safeUser.selectedExams) ? safeUser.selectedExams : [];
    safeUser.beneficiaryCategories = Array.isArray(safeUser.beneficiaryCategories) ? safeUser.beneficiaryCategories : [];
    safeUser.notificationPreferences = normalizeNotificationPreferences(safeUser.notificationPreferences);
    res.status(200).json({ success: true, user: safeUser });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error retrieving profile.' });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const allowedFields = [
      'name',
      'phone',
      'dateOfBirth',
      'age',
      'gender',
      'state',
      'district',
      'educationLevel',
      'course',
      'department',
      'college',
      'currentYear',
      'passingYear',
      'degreeCertificateObtained',
      'category',
      'incomeRange',
      'employmentStatus',
      'studentStatus',
      'disabilityStatus',
      'disabilityCategory',
      'disabilityPercentage',
      'disabilityCertificateAvailable',
      'maritalStatus',
      'parentStatus',
      'numberOfChildren',
      'childrenGender',
      'welfareBoardMember',
      'beneficiaryCategories',
      'nationality',
      'interests',
      'selectedCategories',
      'selectedExams',
      'fieldOfStudy',
      'targetOpportunityTypes',
      'targetInterests',
      'deadlinePreference',
      'targetLocation',
      'entrepreneurProfile',
      'notificationPreferences',
      'isProfileComplete',
      'profileCompleted'
    ];

    const updateData: any = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Array.isArray(updateData.beneficiaryCategories)) {
      updateData.beneficiaryCategories = Array.from(
        new Set(updateData.beneficiaryCategories.map((c: any) => String(c).trim()).filter(Boolean))
      );
    }

    if (updateData.disabilityPercentage !== undefined) {
      if (updateData.disabilityPercentage === '' || updateData.disabilityPercentage === null) {
        updateData.disabilityPercentage = undefined;
      } else {
        const num = Number(updateData.disabilityPercentage);
        if (!Number.isNaN(num)) {
          updateData.disabilityPercentage = Math.max(0, Math.min(100, Math.round(num)));
        } else {
          delete updateData.disabilityPercentage;
        }
      }
    }

    if (updateData.numberOfChildren !== undefined) {
      if (updateData.numberOfChildren === '' || updateData.numberOfChildren === null) {
        updateData.numberOfChildren = undefined;
      } else {
        const num = Number(updateData.numberOfChildren);
        if (!Number.isNaN(num)) {
          updateData.numberOfChildren = Math.max(0, Math.min(20, Math.floor(num)));
        } else {
          delete updateData.numberOfChildren;
        }
      }
    }

    for (const boolField of ['disabilityCertificateAvailable', 'welfareBoardMember'] as const) {
      if (updateData[boolField] !== undefined) {
        if (typeof updateData[boolField] === 'boolean') {
          // keep as is
        } else if (typeof updateData[boolField] === 'string') {
          const low = updateData[boolField].trim().toLowerCase();
          if (low === 'true' || low === 'yes') updateData[boolField] = true;
          else if (low === 'false' || low === 'no') updateData[boolField] = false;
          else delete updateData[boolField];
        } else {
          delete updateData[boolField];
        }
      }
    }

    if (updateData.degreeCertificateObtained !== undefined) {
      const rawCert = updateData.degreeCertificateObtained;
      if (typeof rawCert === 'boolean') {
        updateData.degreeCertificateObtained = rawCert;
      } else if (typeof rawCert === 'string') {
        const lower = rawCert.trim().toLowerCase();
        if (lower === 'true' || lower === 'yes') {
          updateData.degreeCertificateObtained = true;
        } else if (lower === 'false' || lower === 'no') {
          updateData.degreeCertificateObtained = false;
        } else {
          delete updateData.degreeCertificateObtained;
        }
      } else {
        delete updateData.degreeCertificateObtained;
      }
    }

    if (updateData.phone !== undefined) {
      const cleanPhone = typeof updateData.phone === 'string' ? updateData.phone.trim() : '';
      const phoneDigits = cleanPhone.replace(/\D/g, '');
      if (!cleanPhone || phoneDigits.length < 10 || phoneDigits.length > 15) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid mobile number (at least 10 digits).'
        });
        return;
      }
      updateData.phone = cleanPhone;
    }

    // Keep selectedCategories & interests synced cleanly
    if (Array.isArray(updateData.selectedCategories)) {
      const normalizedCats = getEffectiveSelectedCategories({ selectedCategories: updateData.selectedCategories });
      updateData.selectedCategories = normalizedCats;
      if (updateData.interests === undefined) {
        updateData.interests = normalizedCats;
      }
      if (!normalizedCats.includes('Government Exams') && updateData.selectedExams === undefined) {
        // Clear exam subscriptions if user explicitly removed Government Exams category
        updateData.selectedExams = [];
      }
    } else if (Array.isArray(updateData.interests) && updateData.selectedCategories === undefined) {
      const normalizedCats = getEffectiveSelectedCategories({ interests: updateData.interests });
      if (normalizedCats.length > 0) {
        updateData.selectedCategories = normalizedCats;
      }
    }

    if (Array.isArray(updateData.selectedExams)) {
      updateData.selectedExams = Array.from(new Set(updateData.selectedExams.filter(Boolean)));
    }

    if (updateData.notificationPreferences !== undefined) {
      updateData.notificationPreferences = normalizeNotificationPreferences(updateData.notificationPreferences);
    }

    // Keep flags in sync if either is set
    if (updateData.isProfileComplete !== undefined || updateData.profileCompleted !== undefined) {
      const val = Boolean(updateData.isProfileComplete || updateData.profileCompleted);
      updateData.isProfileComplete = val;
      updateData.profileCompleted = val;
    }

    if (updateData.dateOfBirth && updateData.age === undefined) {
      const birthDate = new Date(updateData.dateOfBirth);
      if (!Number.isNaN(birthDate.getTime())) {
        const diff = Date.now() - birthDate.getTime();
        const ageDate = new Date(diff);
        updateData.age = Math.abs(ageDate.getUTCFullYear() - 1970);
      }
    }

    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please sign in.' });
      return;
    }

    const updatedUser = await dbRepository.users.updateById(userId, updateData);
    if (!updatedUser) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    await dbRepository.userActivities.record(userId, 'profile_update').catch(() => {});

    // Sync to user_preferences collection
    if (
      updateData.interests !== undefined ||
      updateData.selectedCategories !== undefined ||
      updateData.selectedExams !== undefined ||
      updateData.targetOpportunityTypes !== undefined ||
      updateData.targetInterests !== undefined ||
      updateData.fieldOfStudy !== undefined ||
      updateData.deadlinePreference !== undefined ||
      updateData.targetLocation !== undefined ||
      updateData.notificationPreferences !== undefined
    ) {
      await dbRepository.userPreferences.upsertByUserId(userId, {
        interests: updatedUser.interests || [],
        selectedCategories: updatedUser.selectedCategories || [],
        selectedExams: updatedUser.selectedExams || [],
        targetOpportunityTypes: updatedUser.targetOpportunityTypes || [],
        targetInterests: updatedUser.targetInterests || [],
        fieldOfStudy: updatedUser.fieldOfStudy || 'All',
        deadlinePreference: updatedUser.deadlinePreference || 'All',
        targetLocation: updatedUser.targetLocation || updatedUser.state || 'All India',
        notificationPreferences: updatedUser.notificationPreferences || DEFAULT_NOTIFICATION_PREFERENCES
      });
    }

    const safeUser = updatedUser.toObject ? updatedUser.toObject() : { ...updatedUser };
    delete safeUser.passwordHash;
    if (safeUser._id) safeUser._id = safeUser._id.toString();

    res.status(200).json({
      success: true,
      message: 'Profile and preferences updated successfully.',
      user: safeUser
    });
  } catch (error: any) {
    console.error('[ProfileController.updateProfile] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};
