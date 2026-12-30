import { Request, Response } from 'express';
import { dbRepository } from '../services/dbRepository';
import {
  calculateOpportunityMatch,
  checkSmartEligibility,
  rankOpportunitiesForUser,
  categorizeRecommendationsForUser,
  verifyOpportunityEligibility,
  computeMissingProfileFieldsSummary,
  getEffectiveOpportunityStatus,
  isOpportunityExpired
} from '../services/recommendationEngine';
import { syncOpportunityStatuses } from '../services/deadlineNotifier';
import {
  analyzeSearchQuery,
  scoreOpportunityBySearch,
  getAlternativeSearchSuggestions
} from '../services/searchService';
import { AuthenticatedRequest } from '../middleware/auth';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';

const getOptionalUserId = (req: Request): string | null => {
  let token: string | undefined;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if ((req as any).cookies && (req as any).cookies.vetrivazhi_session) {
    token = (req as any).cookies.vetrivazhi_session;
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
      return decoded.id;
    } catch {
      return null;
    }
  }
  return null;
};

export const getAllOpportunities = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      search,
      q,
      type,
      category,
      state,
      education,
      fieldOfStudy,
      status,
      deadlinePreference,
      includeIneligible,
      sort = 'relevance'
    } = req.query;

    const showIneligible = includeIneligible === 'true' || includeIneligible === '1';
    const includeArchived = req.query.includeArchived === 'true' || req.query.includeArchived === '1';
    const includeInactive = req.query.includeInactive === 'true' || req.query.includeInactive === '1';

    const searchTerm =
      typeof search === 'string' && search.trim() !== ''
        ? search.trim()
        : typeof q === 'string' && q.trim() !== ''
        ? q.trim()
        : '';

    const opportunities = await dbRepository.opportunities.find({});
    const userId = getOptionalUserId(req);
    let userProfile: any = null;

    if (userId) {
      userProfile = await dbRepository.users.findById(userId);
    }

    let filtered = [...opportunities];
    let searchIntent = null;
    let suggestedAlternatives: string[] = [];

    // Exclude archived/inactive items globally in citizen discovery unless explicitly requested (e.g. Admin Catalog)
    if (!includeArchived) {
      filtered = filtered.filter(o => o.status !== 'Archived' && o.status !== 'Flagged For Review');
    }
    if (!includeInactive) {
      filtered = filtered.filter(o => o.isActive !== false);
    }

    // Filter by search keyword (with intent analysis, spelling correction, domain isolation)
    if (searchTerm) {
      searchIntent = analyzeSearchQuery(searchTerm);

      const scoredItems = filtered
        .map(o => {
          const searchRes = scoreOpportunityBySearch(o, searchTerm, searchIntent!, userProfile);
          return {
            opportunity: o,
            searchScore: searchRes.score,
            whyMatched: searchRes.whyMatched,
            isMismatch: searchRes.isMismatch
          };
        })
        .filter(item => !item.isMismatch && item.searchScore > 0)
        .sort((a, b) => b.searchScore - a.searchScore);

      if (scoredItems.length === 0) {
        suggestedAlternatives = getAlternativeSearchSuggestions(searchTerm);
        filtered = [];
      } else {
        filtered = scoredItems.map(item => ({
          ...item.opportunity,
          whyMatched: item.whyMatched,
          searchScore: item.searchScore
        }));
      }
    }

    // Filter by Opportunity Type
    if (type && typeof type === 'string' && type !== 'All') {
      const tLower = type.toLowerCase().trim();
      if (tLower === 'government scheme' || tLower === 'scheme' || tLower === 'schemes') {
        filtered = filtered.filter(
          o =>
            o.type === 'Government Scheme' ||
            o.type === 'Housing' ||
            o.type === 'Agriculture' ||
            o.type === 'Welfare'
        );
      } else if (tLower === 'exams' || tLower === 'all exams' || tLower === 'government exams') {
        filtered = filtered.filter(
          o => o.type === 'Competitive Exam' || o.type === 'Entrance Exam'
        );
      } else if (tLower === 'scholarship' || tLower === 'scholarships') {
        filtered = filtered.filter(
          o => o.type === 'Scholarship' || o.type === 'International Scholarship' || o.type === 'Education'
        );
      } else if (tLower === 'entrepreneurship' || tLower === 'business & startup' || tLower === 'entrepreneurship opportunities') {
        filtered = filtered.filter(
          o =>
            o.type === 'Entrepreneurship' ||
            o.type === 'Self Employment' ||
            o.type === 'Skill Development'
        );
      } else {
        filtered = filtered.filter(o => o.type.toLowerCase() === tLower);
      }
    }

    // Filter by Social Category
    if (category && typeof category === 'string' && category !== 'All') {
      filtered = filtered.filter(
        o => o.category?.includes('All') || o.category?.includes(category)
      );
    }

    // Filter by State
    if (state && typeof state === 'string' && state !== 'All India' && state !== 'All') {
      filtered = filtered.filter(o => o.state === state || o.state === 'All India');
    }

    // Filter by Education level
    if (education && typeof education === 'string' && education !== 'All') {
      filtered = filtered.filter(
        o =>
          o.education?.includes('All') ||
          o.education?.includes('Other') ||
          o.education?.some((e: string) => e.toLowerCase().includes(education.toLowerCase()))
      );
    }

    // Filter by Field of Study
    if (fieldOfStudy && typeof fieldOfStudy === 'string' && fieldOfStudy !== 'All') {
      const fieldLow = fieldOfStudy.toLowerCase();
      filtered = filtered.filter(o => {
        const text = `${o.title} ${o.description || ''} ${(o.fieldOfStudy || []).join(' ')}`.toLowerCase();
        if (fieldLow.includes('ai') || fieldLow.includes('data science')) {
          return /ai|data science|artificial intelligence|stem|computer/i.test(text);
        }
        if (fieldLow.includes('medicine')) {
          return /medic|neet|health/i.test(text);
        }
        return text.includes(fieldLow);
      });
    }

    // Filter by Status & Expiration
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    if (status && typeof status === 'string' && status !== 'All') {
      filtered = filtered.filter(o => {
        const effective = getEffectiveOpportunityStatus(o);
        return o.status === status || effective === status;
      });
    } else {
      // By default in user discovery, hide expired / Closed listings unless explicitly requested
      filtered = filtered.filter(o => !isOpportunityExpired(o));
    }

    if (deadlinePreference && typeof deadlinePreference === 'string') {
      if (deadlinePreference === 'Open Applications') {
        filtered = filtered.filter(o => !isOpportunityExpired(o));
      } else if (deadlinePreference === 'Closing Soon') {
        filtered = filtered.filter(o => {
          if (!o.applicationDeadline || isNaN(new Date(o.applicationDeadline).getTime())) return false;
          const d = new Date(o.applicationDeadline);
          d.setHours(0, 0, 0, 0);
          const diffDays = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          return diffDays >= 0 && diffDays <= 14;
        });
      }
    }

    // Map recommendation scores, strict eligibility verification, saved status, and tracking status
    const mapped = await Promise.all(
      filtered.map(async opp => {
        const verified = verifyOpportunityEligibility(userProfile, opp);

        // STRICT EXCLUSION FOR AUTHENTICATED USERS:
        // Exclude "Not Eligible" opportunities in filtered/category views unless Explore All explicitly passes includeIneligible=true
        if (userProfile && !showIneligible && verified.status === 'Not Eligible') {
          return null;
        }

        let isSaved = false;
        let isTracked = false;
        let trackedStatus: string | undefined = undefined;
        if (userId) {
          isSaved = await dbRepository.saved.isSaved(userId, opp._id);
          const tracked = await dbRepository.applications.findByUserAndOpportunity(userId, opp._id);
          if (tracked) {
            isTracked = true;
            trackedStatus = tracked.status;
          }
        }

        let matchScore = verified.score;
        let matchReasons = verified.criteriaSatisfied;
        let confirmationNeeded = verified.needsConfirmation;
        let missingProfileInfo = verified.missingFields;
        let matchBand = verified.status === 'Eligible' ? 'High profile match' : 'Moderate profile match';
        let whyRecommended = undefined;

        if (userProfile) {
          const match = calculateOpportunityMatch(userProfile, opp);
          matchScore = match.score;
          matchReasons = match.matchReasons;
          confirmationNeeded = match.confirmationNeeded;
          missingProfileInfo = match.missingProfileInfo;
          matchBand = match.matchBand;
          whyRecommended = match.whyRecommended;
        }

        return {
          ...opp,
          _id: opp._id.toString(),
          isSaved,
          isTracked,
          trackedStatus,
          effectiveStatus: getEffectiveOpportunityStatus(opp),
          strictEligibilityStatus: verified.status,
          eligibilityReason: verified.reason,
          matchScore,
          matchReasons,
          confirmationNeeded,
          missingProfileInfo,
          matchBand,
          whyRecommended: whyRecommended || `Official opportunity from ${opp.officialSourceName}`
        };
      })
    );

    const withMeta = mapped.filter((item): item is NonNullable<typeof item> => item !== null);

    // Sorting (if not already sorted by relevant search score)
    if (!searchTerm) {
      if (sort === 'deadline_asc') {
        withMeta.sort((a, b) => {
          const hasTimeA = a.applicationDeadline && !isNaN(new Date(a.applicationDeadline).getTime());
          const hasTimeB = b.applicationDeadline && !isNaN(new Date(b.applicationDeadline).getTime());
          const timeA = hasTimeA ? new Date(a.applicationDeadline!).getTime() : Infinity;
          const timeB = hasTimeB ? new Date(b.applicationDeadline!).getTime() : Infinity;
          return timeA - timeB;
        });
      } else if (sort === 'deadline_desc') {
        withMeta.sort((a, b) => {
          const hasTimeA = a.applicationDeadline && !isNaN(new Date(a.applicationDeadline).getTime());
          const hasTimeB = b.applicationDeadline && !isNaN(new Date(b.applicationDeadline).getTime());
          const timeA = hasTimeA ? new Date(a.applicationDeadline!).getTime() : -Infinity;
          const timeB = hasTimeB ? new Date(b.applicationDeadline!).getTime() : -Infinity;
          return timeB - timeA;
        });
      } else if (sort === 'newest') {
        withMeta.sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      } else {
        // Priority relevance: Eligible first, then score
        withMeta.sort((a, b) => {
          const weight = (s?: string) => (s === 'Eligible' ? 3 : s === 'Possibly Eligible' ? 2 : s === 'Unable to Verify' ? 1 : 0);
          const wDiff = weight(b.strictEligibilityStatus) - weight(a.strictEligibilityStatus);
          if (wDiff !== 0) return wDiff;
          return (b.matchScore || 0) - (a.matchScore || 0);
        });
      }
    }

    const missingSummary = computeMissingProfileFieldsSummary(userProfile, withMeta);

    res.status(200).json({
      success: true,
      count: withMeta.length,
      searchIntent,
      suggestedAlternatives,
      missingProfileFields: missingSummary.missingFields,
      incompleteProfilePrompt: missingSummary.message,
      message: withMeta.length === 0 ? 'No matching eligible opportunities found' : undefined,
      opportunities: withMeta
    });
  } catch (error: any) {
    console.error('[OpportunityController.getAllOpportunities] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve opportunities.' });
  }
};

export const getOpportunityById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const userId = getOptionalUserId(req);
    let isSaved = false;
    let isTracked = false;
    let trackedStatus: string | undefined = undefined;
    let userProfile = null;

    if (userId) {
      isSaved = await dbRepository.saved.isSaved(userId, opp._id);
      const tracked = await dbRepository.applications.findByUserAndOpportunity(userId, opp._id);
      if (tracked) {
        isTracked = true;
        trackedStatus = tracked.status;
      }
      userProfile = await dbRepository.users.findById(userId);
    }

    const verified = verifyOpportunityEligibility(userProfile, opp);
    const match = userProfile ? calculateOpportunityMatch(userProfile, opp) : null;

    res.status(200).json({
      success: true,
      opportunity: {
        ...opp,
        _id: opp._id.toString(),
        isSaved,
        isTracked,
        trackedStatus,
        effectiveStatus: getEffectiveOpportunityStatus(opp),
        strictEligibilityStatus: verified.status,
        eligibilityReason: verified.reason,
        matchScore: match?.score ?? verified.score,
        matchReasons: match?.matchReasons ?? verified.criteriaSatisfied,
        confirmationNeeded: match?.confirmationNeeded ?? verified.needsConfirmation,
        missingProfileInfo: match?.missingProfileInfo ?? verified.missingFields,
        matchBand: match?.matchBand ?? (verified.status === 'Eligible' ? 'High profile match' : 'Moderate profile match'),
        whyRecommended: match?.whyRecommended ?? `Official opportunity from ${opp.officialSourceName}`,
        disclaimer:
          'Rule-based eligibility verification grounded in official conducting authority circulars.'
      }
    });
  } catch (error: any) {
    console.error('[OpportunityController.getOpportunityById] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve opportunity details.' });
  }
};

export const checkOpportunityEligibility = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req.user?._id || req.user?.id)?.toString() || getOptionalUserId(req);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Please sign in or set up your profile to check eligibility.'
      });
      return;
    }

    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const userProfile = await dbRepository.users.findById(userId);
    if (!userProfile) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    const eligibilityResult = checkSmartEligibility(userProfile, opp);

    res.status(200).json({
      success: true,
      result: eligibilityResult
    });
  } catch (error: any) {
    console.error('[OpportunityController.checkOpportunityEligibility] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify eligibility.' });
  }
};

export const getRecommendedOpportunities = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    const user = await dbRepository.users.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    await syncOpportunityStatuses();

    const {
      education,
      type,
      fieldOfStudy,
      location,
      deadlinePreference,
      interests
    } = req.query;

    const choiceOverrides = {
      education: typeof education === 'string' && education !== 'All' ? education : undefined,
      opportunityType: typeof type === 'string' && type !== 'All' ? type : undefined,
      fieldOfStudy: typeof fieldOfStudy === 'string' && fieldOfStudy !== 'All' ? fieldOfStudy : undefined,
      location: typeof location === 'string' && location !== 'All' ? location : undefined,
      deadlinePreference: typeof deadlinePreference === 'string' ? deadlinePreference : undefined,
      interests: typeof interests === 'string' ? interests.split(',') : undefined
    };

    const opportunities = await dbRepository.opportunities.find({ status: { $ne: 'Archived' } });
    const ranked = rankOpportunitiesForUser(user, opportunities, choiceOverrides);

    // Check which opportunities are saved & tracked by user
    const withSaved = await Promise.all(
      ranked.map(async o => {
        const tracked = await dbRepository.applications.findByUserAndOpportunity(userId, o._id);
        return {
          ...o,
          isSaved: await dbRepository.saved.isSaved(userId, o._id),
          isTracked: Boolean(tracked),
          trackedStatus: tracked?.status
        };
      })
    );

    const categorized = categorizeRecommendationsForUser(user, withSaved);
    const missingSummary = computeMissingProfileFieldsSummary(user, withSaved);

    res.status(200).json({
      success: true,
      count: withSaved.length,
      recommendations: withSaved,
      categorized,
      missingProfileFields: missingSummary.missingFields,
      incompleteProfilePrompt: missingSummary.message
    });
  } catch (error: any) {
    console.error('[OpportunityController.getRecommendedOpportunities] Error:', error);
    res.status(500).json({ success: false, message: 'Error computing recommendations.' });
  }
};
