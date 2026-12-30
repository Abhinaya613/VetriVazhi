import { Response } from 'express';
import ExcelJS from 'exceljs';
import { dbRepository } from '../services/dbRepository';
import { sourceCollectorService } from '../services/sourceCollectorService';
import { AuthenticatedRequest } from '../middleware/auth';
import { dispatchOfficialNotificationEvent } from '../services/deadlineNotifier';

const isValidUrl = (urlString: string) => {
  try {
    const url = new URL(urlString);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const sanitizeAdminUser = (u: any) => {
  const safe = u?.toObject ? u.toObject() : { ...u };
  delete safe.passwordHash;
  delete safe.password;
  delete safe.token;
  delete safe.sessionId;
  delete safe.secretKey;
  if (safe._id) safe._id = safe._id.toString();
  return safe;
};

const filterUsersByQuery = (users: any[], query: any) => {
  const search = String(query.search || '').trim().toLowerCase();
  const stateFilter = String(query.state || '').trim().toLowerCase();
  const eduFilter = String(query.education || query.educationLevel || '').trim().toLowerCase();
  const examFilter = String(query.exam || '').trim().toLowerCase();
  const categoryFilter = String(query.category || '').trim().toLowerCase();
  const regDateFrom = query.regDateFrom ? new Date(String(query.regDateFrom)) : null;
  const regDateTo = query.regDateTo ? new Date(String(query.regDateTo)) : null;
  const filterType = String(query.filterType || 'all').toLowerCase();
  const recentDays = Math.max(1, Number(query.days || 7));

  if (regDateFrom && !Number.isNaN(regDateFrom.getTime())) {
    regDateFrom.setHours(0, 0, 0, 0);
  }
  if (regDateTo && !Number.isNaN(regDateTo.getTime())) {
    regDateTo.setHours(23, 59, 59, 999);
  }

  const recentCutoff = new Date(Date.now() - recentDays * 24 * 60 * 60 * 1000);

  return users.filter((u: any) => {
    if (search) {
      const matchName = String(u.name || '').toLowerCase().includes(search);
      const matchEmail = String(u.email || '').toLowerCase().includes(search);
      const matchPhone = String(u.phone || '').toLowerCase().includes(search);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }

    if (filterType === 'recent') {
      const created = u.createdAt ? new Date(u.createdAt) : null;
      if (!created || created < recentCutoff) return false;
    }

    if (stateFilter && stateFilter !== 'all' && stateFilter !== 'all states') {
      const uState = String(u.state || '').toLowerCase();
      if (uState !== stateFilter && !uState.includes(stateFilter)) return false;
    }

    if (eduFilter && eduFilter !== 'all' && eduFilter !== 'all levels') {
      const uEdu = String(u.educationLevel || '').toLowerCase();
      if (uEdu !== eduFilter && !uEdu.includes(eduFilter)) return false;
    }

    if (examFilter && examFilter !== 'all' && examFilter !== 'all exams') {
      const exams: string[] = Array.isArray(u.selectedExams) ? u.selectedExams : [];
      if (!exams.some((ex: string) => ex.toLowerCase() === examFilter || ex.toLowerCase().includes(examFilter))) {
        return false;
      }
    }

    if (categoryFilter && categoryFilter !== 'all' && categoryFilter !== 'all categories') {
      const cats: string[] = [
        ...(Array.isArray(u.selectedCategories) ? u.selectedCategories : []),
        ...(Array.isArray(u.interests) ? u.interests : [])
      ];
      if (!cats.some((c: string) => c.toLowerCase() === categoryFilter || c.toLowerCase().includes(categoryFilter))) {
        return false;
      }
    }

    if (regDateFrom && !Number.isNaN(regDateFrom.getTime())) {
      const created = u.createdAt ? new Date(u.createdAt) : null;
      if (!created || created < regDateFrom) return false;
    }

    if (regDateTo && !Number.isNaN(regDateTo.getTime())) {
      const created = u.createdAt ? new Date(u.createdAt) : null;
      if (!created || created > regDateTo) return false;
    }

    return true;
  });
};

const computeEngagementMetrics = async () => {
  const allUsers = (await dbRepository.users.findAll()).map(sanitizeAdminUser);
  const allActivities = await dbRepository.userActivities.findAll();
  const totalSavedOpportunities = await dbRepository.saved.countAll();
  const totalApplicationTrackerEntries = await dbRepository.applications.count();
  const feedbackSubmissionCount = await dbRepository.feedback.count();

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const cutoff24h = now - dayMs;
  const cutoff7d = now - 7 * dayMs;
  const cutoff30d = now - 30 * dayMs;

  const dauSet = new Set<string>();
  const wauSet = new Set<string>();
  const mauSet = new Set<string>();
  const userDistinctDays = new Map<string, Set<string>>();
  const eventCounts = new Map<string, number>();

  for (const act of allActivities) {
    const uid = act.userId?.toString();
    if (!uid) continue;
    const ts = act.createdAt ? new Date(act.createdAt).getTime() : 0;
    const dayKey = act.activityDay || (ts ? new Date(ts).toISOString().split('T')[0] : '');
    if (dayKey) {
      if (!userDistinctDays.has(uid)) userDistinctDays.set(uid, new Set<string>());
      userDistinctDays.get(uid)!.add(dayKey);
    }
    if (ts >= cutoff24h) dauSet.add(uid);
    if (ts >= cutoff7d) wauSet.add(uid);
    if (ts >= cutoff30d) mauSet.add(uid);
    const evtName = String(act.eventType || 'session_active');
    eventCounts.set(evtName, (eventCounts.get(evtName) || 0) + 1);
  }

  let newRegistrationsToday = 0;
  let newRegistrations7d = 0;
  let newRegistrations30d = 0;
  const returningSet = new Set<string>();

  for (const u of allUsers) {
    const uid = u._id?.toString();
    const createdMs = u.createdAt ? new Date(u.createdAt).getTime() : 0;
    if (createdMs >= cutoff24h) newRegistrationsToday++;
    if (createdMs >= cutoff7d) newRegistrations7d++;
    if (createdMs >= cutoff30d) newRegistrations30d++;

    const lastActiveMs = u.lastActiveAt ? new Date(u.lastActiveAt).getTime() : 0;
    const lastLoginMs = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
    const latestRecordedMs = Math.max(lastActiveMs, lastLoginMs);

    // Never count an account as active merely because it exists
    if (latestRecordedMs > 0) {
      if (latestRecordedMs >= cutoff24h) dauSet.add(uid);
      if (latestRecordedMs >= cutoff7d) wauSet.add(uid);
      if (latestRecordedMs >= cutoff30d) mauSet.add(uid);
    }

    const activeDayCount = userDistinctDays.get(uid)?.size || 0;
    const loginCount = typeof u.loginCount === 'number' ? u.loginCount : 0;
    const hasPostRegReturn =
      (lastLoginMs > 0 && createdMs > 0 && lastLoginMs - createdMs >= 12 * 60 * 60 * 1000) ||
      activeDayCount >= 2 ||
      loginCount >= 2;
    if (hasPostRegReturn) {
      returningSet.add(uid);
    }
  }

  const activityBreakdown = Array.from(eventCounts.entries())
    .map(([eventType, count]) => ({ eventType, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalRegisteredUsers: allUsers.length,
    dailyActiveUsers: dauSet.size,
    weeklyActiveUsers: wauSet.size,
    monthlyActiveUsers: mauSet.size,
    newRegistrationsToday,
    newRegistrations7d,
    newRegistrations30d,
    returningUsers: returningSet.size,
    totalSavedOpportunities,
    totalApplicationTrackerEntries,
    feedbackSubmissionCount,
    activityBreakdown
  };
};

export const getAdminStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const usersCount = await dbRepository.users.count();
    const opportunitiesCount = await dbRepository.opportunities.count();
    const sourcesCount = await dbRepository.sources.count();
    const allOpportunities = await dbRepository.opportunities.find({});
    const allSources = await dbRepository.sources.find({});

    const closingSoonCount = allOpportunities.filter(
      (o: any) => o.status === 'Closing Soon'
    ).length;

    const flaggedCount = allOpportunities.filter(
      (o: any) => o.status === 'Flagged For Review'
    ).length;

    const activeSourcesCount = allSources.filter((s: any) => s.active).length;
    const sourceErrorsCount = allSources.reduce(
      (acc: number, s: any) => acc + (s.errorCount || 0),
      0
    );

    // Categories breakdown
    const govtJobsCount = allOpportunities.filter(
      (o: any) => o.type === 'Government Job'
    ).length;
    const scholarshipsCount = allOpportunities.filter(
      (o: any) => o.type === 'Scholarship' || o.type === 'Education'
    ).length;
    const examsCount = allOpportunities.filter(
      (o: any) => o.type === 'Competitive Exam' || o.type === 'Entrance Exam'
    ).length;
    const schemesCount = allOpportunities.filter(
      (o: any) =>
        o.type === 'Government Scheme' ||
        o.type === 'Welfare' ||
        o.type === 'Housing' ||
        o.type === 'Agriculture'
    ).length;
    const entrepreneurshipCount = allOpportunities.filter(
      (o: any) => o.type === 'Entrepreneurship' || o.type === 'Self Employment'
    ).length;
    const skillDevelopmentCount = allOpportunities.filter(
      (o: any) => o.type === 'Skill Development'
    ).length;

    // Verification status breakdown
    const verifiedCount = allOpportunities.filter(
      (o: any) =>
        o.verificationStatus === 'Verified Official Source' ||
        o.verificationStatus === 'Verified Official'
    ).length;
    const pendingVerificationCount = allOpportunities.filter(
      (o: any) =>
        o.verificationStatus === 'Pending Verification' ||
        o.verificationStatus === 'Pending Review' ||
        !o.verificationStatus
    ).length;
    const expiredCount = allOpportunities.filter(
      (o: any) => o.status === 'Closed' || o.status === 'Archived'
    ).length;

    const applicationsTrackedCount = await dbRepository.applications.count();
    const reportsPendingCount = await dbRepository.reportedListings.count();
    const totalFeedbackCount = await dbRepository.feedback.count();
    const unreadFeedbackCount = await dbRepository.feedback.count({ adminRead: false });
    const pendingFeedbackCount = await dbRepository.feedback.count({ status: 'pending' });
    const engagement = await computeEngagementMetrics();

    // Category distribution chart dataset
    const categoryDistribution = [
      { name: 'Government Schemes', count: schemesCount, color: '#059669' },
      { name: 'Scholarships & Grants', count: scholarshipsCount, color: '#0284c7' },
      { name: 'Competitive & Entrance Exams', count: examsCount, color: '#7c3aed' },
      { name: 'Government Jobs', count: govtJobsCount, color: '#ea580c' },
      { name: 'Entrepreneurship & MSME', count: entrepreneurshipCount, color: '#e11d48' },
      { name: 'Skill & Self Employment', count: skillDevelopmentCount, color: '#0d9488' }
    ];

    res.status(200).json({
      success: true,
      stats: {
        usersCount,
        opportunitiesCount,
        closingSoonCount,
        flaggedCount,
        sourcesCount,
        activeSourcesCount,
        sourceErrorsCount,
        applicationsTrackedCount,
        reportsPendingCount,
        totalFeedbackCount,
        unreadFeedbackCount,
        pendingFeedbackCount,
        activeUsers7d: engagement.weeklyActiveUsers,
        newRegistrations7d: engagement.newRegistrations7d,
        totalSavedOpportunities: engagement.totalSavedOpportunities,
        breakdown: {
          govtJobsCount,
          scholarshipsCount,
          examsCount,
          schemesCount,
          entrepreneurshipCount,
          skillDevelopmentCount,
          verifiedCount,
          pendingVerificationCount,
          expiredCount
        },
        categoryDistribution
      }
    });
  } catch (error: any) {
    console.error('[AdminController.getAdminStats] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve admin analytics.' });
  }
};

// Opportunity CRUD
export const createOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      title,
      type,
      subcategory,
      examName,
      description,
      purpose,
      eligibleApplicants,
      fundingAmount,
      fundingType,
      fundingCategory,
      entrepreneurCategory,
      sector,
      researchArea,
      projectStage,
      studentEligibility,
      startupRegistrationRequired,
      applicationSteps,
      verificationStatus = 'Verified Official',
      state = 'All India',
      district = 'All Districts',
      eligibility,
      education,
      category,
      ageMin,
      ageMax,
      incomeCriteria,
      genderCriteria = 'All',
      disabilityCriteria = 'All',
      implementingAgency,
      interestSubvention,
      promoterContribution,
      trainingRequirement,
      collateralRequirement,
      specialFeatures,
      applicationStartDate,
      applicationOpeningDate,
      applicationDeadline,
      requiredDocuments,
      officialSourceName,
      officialSourceUrl,
      officialDetailsUrl,
      officialApplicationUrl,
      lastVerified,
      status = 'Active',
      // Tamil Nadu Welfare Scheme Fields
      isTNWelfareScheme,
      schemeId,
      governmentType,
      implementingDepartment,
      mainBeneficiaryCategory,
      beneficiaryCategories,
      targetBeneficiary,
      benefits,
      benefitType,
      benefitAmount,
      maritalStatusCriteria,
      parentStatusCriteria,
      numberOfChildrenCriteria,
      childrenGenderCriteria,
      disabilityCategories,
      disabilityPercentageMin,
      disabilityCertificateRequired,
      welfareBoardRequired,
      applicationMethod,
      schemeApplicationStatus,
      verificationNotes,
      isActive = true
    } = req.body;

    if (!title || !type || !description || !eligibility || !officialSourceName || !officialSourceUrl) {
      res.status(400).json({ success: false, message: 'Please provide all mandatory fields.' });
      return;
    }

    if (!isValidUrl(officialSourceUrl)) {
      res.status(400).json({ success: false, message: 'Official Source URL must be a valid http or https URL.' });
      return;
    }

    if (officialApplicationUrl && !isValidUrl(officialApplicationUrl)) {
      res.status(400).json({ success: false, message: 'Official Application URL must be a valid http or https URL.' });
      return;
    }

    const toStringArr = (v: any): string[] => {
      if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean);
      if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
      return [];
    };

    const newOpp = await dbRepository.opportunities.create({
      title: title.trim(),
      type,
      subcategory: subcategory ? subcategory.trim() : undefined,
      examName: examName ? examName.trim() : undefined,
      description: description.trim(),
      purpose: purpose ? purpose.trim() : 'Official Government Opportunity',
      eligibleApplicants: toStringArr(eligibleApplicants),
      fundingAmount: fundingAmount ? fundingAmount.trim() : undefined,
      fundingType: fundingType || undefined,
      fundingCategory: fundingCategory || undefined,
      entrepreneurCategory: entrepreneurCategory || undefined,
      sector: Array.isArray(sector) ? sector : [sector].filter(Boolean),
      researchArea: researchArea || undefined,
      projectStage: projectStage || undefined,
      studentEligibility: Boolean(studentEligibility),
      startupRegistrationRequired: startupRegistrationRequired || undefined,
      applicationSteps: Array.isArray(applicationSteps) ? applicationSteps : (typeof applicationSteps === 'string' ? applicationSteps.split('\n').map(s => s.trim()).filter(Boolean) : []),
      verificationStatus,
      state: state.trim(),
      district: district.trim(),
      eligibility: eligibility.trim(),
      education: Array.isArray(education) ? education : toStringArr(education),
      category: Array.isArray(category) ? category : toStringArr(category),
      ageMin: ageMin !== undefined && ageMin !== '' ? Number(ageMin) : undefined,
      ageMax: ageMax !== undefined && ageMax !== '' ? Number(ageMax) : undefined,
      incomeCriteria: incomeCriteria ? incomeCriteria.trim() : undefined,
      genderCriteria,
      disabilityCriteria,
      implementingAgency: implementingAgency ? implementingAgency.trim() : undefined,
      interestSubvention: interestSubvention ? interestSubvention.trim() : undefined,
      promoterContribution: promoterContribution ? promoterContribution.trim() : undefined,
      trainingRequirement: trainingRequirement ? trainingRequirement.trim() : undefined,
      collateralRequirement: collateralRequirement ? collateralRequirement.trim() : undefined,
      specialFeatures: specialFeatures ? specialFeatures.trim() : undefined,
      applicationStartDate: applicationStartDate || applicationOpeningDate || '',
      applicationOpeningDate: applicationOpeningDate || applicationStartDate || '',
      applicationDeadline: applicationDeadline || '',
      requiredDocuments: toStringArr(requiredDocuments),
      officialSourceName: officialSourceName.trim(),
      officialSourceUrl: officialSourceUrl.trim(),
      officialDetailsUrl: officialDetailsUrl ? officialDetailsUrl.trim() : officialSourceUrl.trim(),
      officialApplicationUrl: officialApplicationUrl ? officialApplicationUrl.trim() : officialSourceUrl.trim(),
      lastVerified: lastVerified || new Date().toISOString().split('T')[0],
      publishedDate: new Date().toISOString().split('T')[0],
      isDeadlineVerified: Boolean(applicationDeadline),
      status,
      isSampleData: false,
      isTNWelfareScheme: Boolean(isTNWelfareScheme),
      schemeId: schemeId ? String(schemeId).trim() : undefined,
      governmentType: governmentType || undefined,
      implementingDepartment: implementingDepartment ? String(implementingDepartment).trim() : undefined,
      mainBeneficiaryCategory: mainBeneficiaryCategory || undefined,
      beneficiaryCategories: toStringArr(beneficiaryCategories),
      targetBeneficiary: targetBeneficiary ? String(targetBeneficiary).trim() : undefined,
      benefits: benefits ? String(benefits).trim() : undefined,
      benefitType: benefitType || undefined,
      benefitAmount: benefitAmount ? String(benefitAmount).trim() : undefined,
      maritalStatusCriteria: toStringArr(maritalStatusCriteria),
      parentStatusCriteria: toStringArr(parentStatusCriteria),
      numberOfChildrenCriteria:
        numberOfChildrenCriteria !== undefined && numberOfChildrenCriteria !== '' && numberOfChildrenCriteria !== null
          ? Number(numberOfChildrenCriteria)
          : undefined,
      childrenGenderCriteria: childrenGenderCriteria || undefined,
      disabilityCategories: toStringArr(disabilityCategories),
      disabilityPercentageMin:
        disabilityPercentageMin !== undefined && disabilityPercentageMin !== '' && disabilityPercentageMin !== null
          ? Number(disabilityPercentageMin)
          : undefined,
      disabilityCertificateRequired: Boolean(disabilityCertificateRequired),
      welfareBoardRequired: Boolean(welfareBoardRequired),
      applicationMethod: applicationMethod || undefined,
      schemeApplicationStatus: schemeApplicationStatus || undefined,
      verificationNotes: verificationNotes ? String(verificationNotes).trim() : undefined,
      isActive: Boolean(isActive)
    });

    await dbRepository.auditLogs.create({
      action: 'CREATE_OPPORTUNITY',
      adminId: req.user?.id,
      adminEmail: req.user?.email || 'admin',
      targetId: newOpp._id?.toString(),
      details: `Created opportunity "${newOpp.title}"${newOpp.schemeId ? ` (${newOpp.schemeId})` : ''}`
    });

    let notificationDispatch: { dispatched: number; skippedIneligible: number; skippedDuplicates: number } | undefined;
    if (newOpp.verificationStatus?.includes('Verified') && newOpp.status !== 'Closed' && newOpp.isActive !== false) {
      notificationDispatch = await dispatchOfficialNotificationEvent({
        opportunity: newOpp,
        type: 'NEW_OPPORTUNITY',
        milestone: 'OPENED'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Official opportunity verified and published successfully.',
      opportunity: newOpp,
      notificationDispatch
    });
  } catch (error: any) {
    console.error('[AdminController.createOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to create opportunity.' });
  }
};

export const updateOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    if (req.body.officialSourceUrl && !isValidUrl(req.body.officialSourceUrl)) {
      res.status(400).json({ success: false, message: 'Official source URL must be a valid URL.' });
      return;
    }
    if (req.body.officialApplicationUrl && !isValidUrl(req.body.officialApplicationUrl)) {
      res.status(400).json({ success: false, message: 'Official application URL must be a valid URL.' });
      return;
    }

    const patch: any = {
      ...req.body,
      lastVerified: new Date().toISOString().split('T')[0]
    };
    if (patch.numberOfChildrenCriteria === '' || patch.numberOfChildrenCriteria === null) {
      patch.numberOfChildrenCriteria = undefined;
    } else if (patch.numberOfChildrenCriteria !== undefined) {
      patch.numberOfChildrenCriteria = Number(patch.numberOfChildrenCriteria);
    }
    if (patch.disabilityPercentageMin === '' || patch.disabilityPercentageMin === null) {
      patch.disabilityPercentageMin = undefined;
    } else if (patch.disabilityPercentageMin !== undefined) {
      patch.disabilityPercentageMin = Number(patch.disabilityPercentageMin);
    }

    const updated = await dbRepository.opportunities.updateById(id, patch);

    await dbRepository.auditLogs.create({
      action: 'UPDATE_OPPORTUNITY',
      adminId: req.user?.id,
      adminEmail: req.user?.email || 'admin',
      targetId: id,
      details: `Updated opportunity "${opp.title}"${patch.schemeApplicationStatus ? ` (Scheme Status: ${patch.schemeApplicationStatus})` : ''}`
    });

    res.status(200).json({
      success: true,
      message: 'Opportunity updated successfully.',
      opportunity: updated
    });
  } catch (error: any) {
    console.error('[AdminController.updateOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update opportunity.' });
  }
};

export const deleteOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await dbRepository.opportunities.deleteById(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }
    res.status(200).json({
      success: true,
      message: 'Opportunity deleted from repository.'
    });
  } catch (error: any) {
    console.error('[AdminController.deleteOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete opportunity.' });
  }
};

// Official Sources Management
export const getAllSources = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const sources = await dbRepository.sources.find({});
    res.status(200).json({ success: true, count: sources.length, sources });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve sources.' });
  }
};

export const createSource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, officialUrl, category, collectionMethod = 'MANUAL', active = true, notes } = req.body;
    if (!name || !officialUrl || !category) {
      res.status(400).json({ success: false, message: 'Source name, official URL, and category are required.' });
      return;
    }
    if (!isValidUrl(officialUrl)) {
      res.status(400).json({ success: false, message: 'Official URL must be a valid web URL.' });
      return;
    }

    const newSource = await dbRepository.sources.create({
      name: name.trim(),
      officialUrl: officialUrl.trim(),
      category: category.trim(),
      collectionMethod,
      active: Boolean(active),
      lastChecked: new Date().toISOString(),
      lastStatus: 'Pending',
      errorCount: 0,
      notes: notes ? notes.trim() : ''
    });

    res.status(201).json({
      success: true,
      message: 'Official source created successfully.',
      source: newSource
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to create official source.' });
  }
};

export const updateSource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updated = await dbRepository.sources.updateById(id, req.body);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Source not found.' });
      return;
    }
    res.status(200).json({
      success: true,
      message: 'Source updated successfully.',
      source: updated
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to update source.' });
  }
};

export const deleteSource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deleted = await dbRepository.sources.deleteById(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Source not found.' });
      return;
    }
    res.status(200).json({ success: true, message: 'Source deleted.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to delete source.' });
  }
};

// Trigger Collector
export const triggerCollection = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const result = await sourceCollectorService.runCollectionForSource(id);
    res.status(200).json({
      success: true,
      message: `Collection completed for "${result.sourceName}".`,
      result
    });
  } catch (error: any) {
    console.error('[AdminController.triggerCollection] Error:', error);
    res.status(500).json({ success: false, message: error.message || 'Collection failed.' });
  }
};

// Duplicate Detection (checks schemeId and normalized title; ignores shared portal root homepages)
export const detectDuplicates = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const all = await dbRepository.opportunities.find({});
    const duplicates: Array<{
      item1: any;
      item2: any;
      matchType: string;
      similarityScore: number;
    }> = [];

    const hasSpecificNoticePath = (rawUrl?: string) => {
      if (!rawUrl) return false;
      try {
        const parsed = new URL(rawUrl);
        return parsed.pathname.replace(/\/+$/, '').length > 0;
      } catch {
        return false;
      }
    };

    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];

        const titleA = a.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        const titleB = b.title.toLowerCase().replace(/[^a-z0-9]/g, '');

        if (a.schemeId && b.schemeId && a.schemeId.trim().toLowerCase() === b.schemeId.trim().toLowerCase()) {
          duplicates.push({
            item1: { _id: a._id, title: a.title, schemeId: a.schemeId, type: a.type, source: a.officialSourceName },
            item2: { _id: b._id, title: b.title, schemeId: b.schemeId, type: b.type, source: b.officialSourceName },
            matchType: 'Duplicate Scheme ID',
            similarityScore: 100
          });
        } else if (titleA === titleB) {
          duplicates.push({
            item1: { _id: a._id, title: a.title, schemeId: a.schemeId, type: a.type, source: a.officialSourceName },
            item2: { _id: b._id, title: b.title, schemeId: b.schemeId, type: b.type, source: b.officialSourceName },
            matchType: 'Exact Title Match',
            similarityScore: 100
          });
        } else if (
          hasSpecificNoticePath(a.officialDetailsUrl) &&
          a.officialDetailsUrl === b.officialDetailsUrl
        ) {
          duplicates.push({
            item1: { _id: a._id, title: a.title, schemeId: a.schemeId, type: a.type, source: a.officialSourceName },
            item2: { _id: b._id, title: b.title, schemeId: b.schemeId, type: b.type, source: b.officialSourceName },
            matchType: 'Same Official Notification URL',
            similarityScore: 90
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      count: duplicates.length,
      duplicates
    });
  } catch (error: any) {
    console.error('[AdminController.detectDuplicates] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to run duplicate detection.' });
  }
};

// Bulk Import Opportunities (from CSV or JSON)
export const importOpportunities = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'items array is required and must not be empty.' });
      return;
    }

    const inserted: any[] = [];
    const errors: string[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.title || !item.type || !item.description) {
        errors.push(`Row ${i + 1}: Missing required title, type, or description.`);
        continue;
      }

      try {
        const created = await dbRepository.opportunities.create({
          title: item.title.trim(),
          type: item.type.trim(),
          description: item.description.trim(),
          purpose: item.purpose,
          eligibleApplicants: item.eligibleApplicants || [],
          fundingAmount: item.fundingAmount,
          fundingType: item.fundingType,
          fundingCategory: item.fundingCategory,
          state: item.state || 'All India',
          district: item.district || 'All Districts',
          eligibility: item.eligibility || 'Check official guidelines.',
          education: Array.isArray(item.education) ? item.education : ['All'],
          category: Array.isArray(item.category) ? item.category : ['All'],
          requiredDocuments: Array.isArray(item.requiredDocuments)
            ? item.requiredDocuments
            : ['Identity Proof'],
          officialSourceName: item.officialSourceName || 'Official Notification',
          officialSourceUrl: item.officialSourceUrl || 'https://www.india.gov.in',
          officialDetailsUrl: item.officialDetailsUrl || item.officialSourceUrl,
          officialApplicationUrl: item.officialApplicationUrl || item.officialSourceUrl,
          applicationDeadline: item.applicationDeadline,
          hasDeadline: Boolean(item.applicationDeadline),
          verificationStatus: item.verificationStatus || 'Verified Official Source',
          status: item.status || 'Active',
          lastVerified: new Date().toISOString().split('T')[0]
        });
        inserted.push(created);
      } catch (err: any) {
        errors.push(`Row ${i + 1}: ${err.message}`);
      }
    }

    // Record Audit Log
    await dbRepository.auditLogs.create({
      action: 'IMPORT_OPPORTUNITIES',
      adminId: req.user.id,
      adminEmail: req.user.email,
      details: `Bulk imported ${inserted.length} opportunities (${errors.length} failed)`
    });

    res.status(200).json({
      success: true,
      importedCount: inserted.length,
      errorsCount: errors.length,
      errors: errors.slice(0, 10),
      message: `Successfully imported ${inserted.length} opportunities.`
    });
  } catch (error: any) {
    console.error('[AdminController.importOpportunities] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to process opportunity import.' });
  }
};

// Update Opportunity Status & Verification
export const updateOpportunityStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, verificationStatus, schemeApplicationStatus, isActive } = req.body;

    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (schemeApplicationStatus) updateData.schemeApplicationStatus = schemeApplicationStatus;
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (verificationStatus) {
      updateData.verificationStatus = verificationStatus;
      updateData.lastVerified = new Date().toISOString().split('T')[0];
    }

    const updated = await dbRepository.opportunities.updateById(id, updateData);

    // Record Audit Log
    await dbRepository.auditLogs.create({
      action: 'UPDATE_OPPORTUNITY_STATUS',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Updated "${opp.title}" (status=${status || opp.status}, active=${isActive !== undefined ? isActive : opp.isActive}, schemeStatus=${schemeApplicationStatus || opp.schemeApplicationStatus || 'n/a'})`
    });

    res.status(200).json({
      success: true,
      message: 'Status updated successfully.',
      opportunity: updated
    });
  } catch (error: any) {
    console.error('[AdminController.updateOpportunityStatus] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update opportunity status.' });
  }
};

// Users Management & Filtering
export const getAllUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const allUsers = (await dbRepository.users.findAll()).map(sanitizeAdminUser);
    const filteredUsers = filterUsersByQuery(allUsers, req.query);
    const engagement = await computeEngagementMetrics();

    res.status(200).json({
      success: true,
      count: filteredUsers.length,
      totalCount: allUsers.length,
      summary: {
        totalRegisteredUsers: engagement.totalRegisteredUsers,
        newRegistrationsToday: engagement.newRegistrationsToday,
        newRegistrations7d: engagement.newRegistrations7d,
        newRegistrations30d: engagement.newRegistrations30d,
        activeUsers24h: engagement.dailyActiveUsers,
        activeUsers7d: engagement.weeklyActiveUsers
      },
      users: filteredUsers
    });
  } catch (error: any) {
    console.error('[AdminController.getAllUsers] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve users list.' });
  }
};

// Individual User Profile View (Admin-only, sanitized)
export const getUserById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const rawUser = await dbRepository.users.findById(id);
    if (!rawUser) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    const user = sanitizeAdminUser(rawUser);
    const [savedItems, trackedApps, userFeedback] = await Promise.all([
      dbRepository.saved.findUserSaved(id),
      dbRepository.applications.findByUserId(id),
      dbRepository.feedback.findByUserId(id)
    ]);

    res.status(200).json({
      success: true,
      user,
      activitySummary: {
        savedCount: savedItems.length,
        trackedApplicationsCount: trackedApps.length,
        feedbackCount: userFeedback.length
      }
    });
  } catch (error: any) {
    console.error('[AdminController.getUserById] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve user profile.' });
  }
};

// Export Registered Users to Formatted .xlsx Excel Workbook (Admin-only, no credentials)
export const exportUsersToExcel = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const allUsers = (await dbRepository.users.findAll()).map(sanitizeAdminUser);
    const filteredUsers = filterUsersByQuery(allUsers, req.query);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'VetriVazhi Administrative Control Center';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Registered Users', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });

    sheet.columns = [
      { header: 'User ID', key: 'userId', width: 26 },
      { header: 'Full Name', key: 'name', width: 24 },
      { header: 'Email Address', key: 'email', width: 30 },
      { header: 'Phone Number', key: 'phone', width: 16 },
      { header: 'Date of Birth', key: 'dateOfBirth', width: 14 },
      { header: 'State', key: 'state', width: 18 },
      { header: 'District', key: 'district', width: 18 },
      { header: 'Educational Qualification', key: 'educationLevel', width: 22 },
      { header: 'Current Course', key: 'course', width: 24 },
      { header: 'Selected Exam Categories', key: 'selectedExams', width: 32 },
      { header: 'Selected Opportunity Categories', key: 'selectedCategories', width: 36 },
      { header: 'Profile Complete', key: 'profileStatus', width: 16 },
      { header: 'Role', key: 'role', width: 12 },
      { header: 'Registration Date', key: 'registrationDate', width: 22 },
      { header: 'Last Login Date', key: 'lastLoginDate', width: 22 }
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF582C83' }
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;

    const formatDateCell = (val: any): string => {
      if (!val) return 'Not recorded';
      const d = new Date(val);
      if (Number.isNaN(d.getTime())) return String(val);
      return d.toISOString().replace('T', ' ').substring(0, 19);
    };

    for (const u of filteredUsers) {
      const selectedCats =
        Array.isArray(u.selectedCategories) && u.selectedCategories.length > 0
          ? u.selectedCategories
          : Array.isArray(u.interests)
          ? u.interests
          : [];
      const selectedExams = Array.isArray(u.selectedExams) ? u.selectedExams : [];

      sheet.addRow({
        userId: u._id?.toString() || '',
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
        dateOfBirth: u.dateOfBirth || 'Not provided',
        state: u.state || 'Not provided',
        district: u.district || 'Not provided',
        educationLevel: u.educationLevel || 'Not provided',
        course: u.course || 'Not provided',
        selectedExams: selectedExams.length > 0 ? selectedExams.join(', ') : 'None',
        selectedCategories: selectedCats.length > 0 ? selectedCats.join(', ') : 'None',
        profileStatus: u.isProfileComplete || u.profileCompleted ? 'Completed' : 'Incomplete',
        role: (u.role || 'user').toUpperCase(),
        registrationDate: formatDateCell(u.createdAt),
        lastLoginDate: formatDateCell(u.lastLoginAt)
      });
    }

    sheet.autoFilter = {
      from: 'A1',
      to: `O${Math.max(filteredUsers.length + 1, 1)}`
    };

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        row.alignment = { vertical: 'middle', horizontal: 'left', wrapText: false };
        if (rowNumber % 2 === 0) {
          row.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' }
          };
        }
      }
    });

    await dbRepository.auditLogs.create({
      action: 'EXPORT_USERS_EXCEL',
      adminId: req.user.id,
      adminEmail: req.user.email,
      details: `Exported ${filteredUsers.length} user record(s) to .xlsx (filterType=${req.query.filterType || 'all'})`
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const dateStamp = new Date().toISOString().split('T')[0];

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="vetrivazhi-users-${dateStamp}.xlsx"`);
    res.status(200).send(Buffer.from(buffer));
  } catch (error: any) {
    console.error('[AdminController.exportUsersToExcel] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate Excel export.' });
  }
};

// User Engagement Monitoring Analytics
export const getEngagementStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const engagement = await computeEngagementMetrics();
    res.status(200).json({
      success: true,
      engagement
    });
  } catch (error: any) {
    console.error('[AdminController.getEngagementStats] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load user engagement metrics.' });
  }
};

export const updateUserRole = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || (role !== 'user' && role !== 'admin')) {
      res.status(400).json({ success: false, message: 'Valid role (user or admin) is required.' });
      return;
    }

    const targetUser = await dbRepository.users.findById(id);
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const updated = await dbRepository.users.updateById(id, { role });

    // Record Audit Log
    await dbRepository.auditLogs.create({
      action: 'UPDATE_USER_ROLE',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Changed role of user "${targetUser.email}" to "${role}"`
    });

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}.`,
      user: updated
    });
  } catch (error: any) {
    console.error('[AdminController.updateUserRole] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update user role.' });
  }
};

// Audit Logs
export const getAuditLogs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const logs = await dbRepository.auditLogs.find(50);
    res.status(200).json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    console.error('[AdminController.getAuditLogs] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve audit logs.' });
  }
};

// Approve an imported or submitted opportunity
export const approveOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const updated = await dbRepository.opportunities.updateById(id, {
      verificationStatus: 'Verified Official',
      status: 'Active',
      lastVerified: new Date().toISOString().split('T')[0],
      sourceLastChecked: new Date().toISOString()
    });

    await dbRepository.auditLogs.create({
      action: 'APPROVE_OPPORTUNITY',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Approved opportunity "${opp.title}" as officially verified.`
    });

    if (updated) {
      await dispatchOfficialNotificationEvent({
        opportunity: updated,
        type: 'NEW_OPPORTUNITY',
        milestone: 'OPENED'
      });
    }

    res.status(200).json({
      success: true,
      message: `Opportunity "${opp.title}" approved and marked officially verified.`,
      opportunity: updated
    });
  } catch (error: any) {
    console.error('[AdminController.approveOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to approve opportunity.' });
  }
};

// Reject an imported or incorrect opportunity
export const rejectOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason = 'Unverified official criteria or duplicate entry' } = req.body;
    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const updated = await dbRepository.opportunities.updateById(id, {
      verificationStatus: 'Not confirmed check official source',
      status: 'Closed',
      lastVerified: new Date().toISOString().split('T')[0]
    });

    await dbRepository.auditLogs.create({
      action: 'REJECT_OPPORTUNITY',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Rejected opportunity "${opp.title}". Reason: ${reason}`
    });

    res.status(200).json({
      success: true,
      message: `Opportunity "${opp.title}" rejected and archived.`,
      opportunity: updated
    });
  } catch (error: any) {
    console.error('[AdminController.rejectOpportunity] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to reject opportunity.' });
  }
};

// Correct official application deadline
export const correctOpportunityDeadline = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { applicationDeadline, officialNoticeUrl, status } = req.body;

    if (!applicationDeadline) {
      res.status(400).json({ success: false, message: 'applicationDeadline is required.' });
      return;
    }

    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const updatePayload: any = {
      applicationDeadline,
      isDeadlineVerified: true,
      lastVerified: new Date().toISOString().split('T')[0],
      sourceLastChecked: new Date().toISOString()
    };
    if (officialNoticeUrl) updatePayload.officialDetailsUrl = officialNoticeUrl;
    if (status) updatePayload.status = status;

    const updated = await dbRepository.opportunities.updateById(id, updatePayload);

    await dbRepository.auditLogs.create({
      action: 'CORRECT_DEADLINE',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Corrected verified deadline for "${opp.title}" to ${applicationDeadline}.`
    });

    if (updated && updated.status !== 'Closed') {
      await dispatchOfficialNotificationEvent({
        opportunity: updated,
        type: 'OFFICIAL_CORRECTION',
        milestone: 'CORRECTION',
        eventKey: `CORRECTION:${updated._id}:${applicationDeadline}`,
        title: `Official Deadline Update: ${updated.title}`,
        message: `Verified application deadline for ${updated.title} has been updated to ${applicationDeadline}. Check the official portal for full notice.`
      });
    }

    res.status(200).json({
      success: true,
      message: `Application deadline updated to ${applicationDeadline} (Verified).`,
      opportunity: updated
    });
  } catch (error: any) {
    console.error('[AdminController.correctOpportunityDeadline] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update application deadline.' });
  }
};

// Monitor notification delivery status across channels
export const getNotificationDeliveryStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const notifications = await dbRepository.notifications.findByUserId(req.user._id);
    // In Atlas / Local store get all notifications
    const allNotifications = (dbRepository as any).notifications?.findAll
      ? await (dbRepository as any).notifications.findAll()
      : notifications;

    const byChannel = {
      in_app: 0,
      email: 0,
      web_push: 0
    };

    const byStatus = {
      delivered: 0,
      pending: 0,
      failed: 0
    };

    allNotifications.forEach((n: any) => {
      const ch = (n.channel || 'in_app') as keyof typeof byChannel;
      if (byChannel[ch] !== undefined) byChannel[ch]++;
      const st = (n.deliveryStatus || 'delivered') as keyof typeof byStatus;
      if (byStatus[st] !== undefined) byStatus[st]++;
    });

    res.status(200).json({
      success: true,
      totalNotifications: allNotifications.length,
      byChannel,
      byStatus,
      recentDeliveries: allNotifications.slice(0, 20)
    });
  } catch (error: any) {
    console.error('[AdminController.getNotificationDeliveryStats] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve notification delivery stats.' });
  }
};

// Review official data synchronization errors
export const getSyncErrors = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const sources = await dbRepository.sources.find({});
    const errorSources = sources.filter((s: any) => s.errorCount > 0 || s.lastStatus === 'Error' || s.lastStatus === 'Warning');
    const sourceVerifications = await dbRepository.sourceVerifications.findAll();

    res.status(200).json({
      success: true,
      totalSources: sources.length,
      errorSourcesCount: errorSources.length,
      errorSources: errorSources.map((s: any) => ({
        id: s._id,
        name: s.name,
        officialUrl: s.officialUrl,
        lastStatus: s.lastStatus,
        errorMessage: s.errorMessage || 'Synchronization warning',
        errorCount: s.errorCount,
        lastAttemptedCheck: s.lastAttemptedCheck || s.lastChecked
      })),
      recentVerifications: sourceVerifications.slice(0, 15)
    });
  } catch (error: any) {
    console.error('[AdminController.getSyncErrors] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve synchronization errors.' });
  }
};

