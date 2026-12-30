import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
import { dbRepository } from '../services/dbRepository';
import {
  buildCategoryCatalogSummary,
  buildMainGroupSummary,
  doesAgeRangeMatchBracket,
  doesSchemeMatchCategorySelection,
  evaluateWelfareSchemeEligibility
} from '../services/welfareMatchingEngine';
import { AGE_BRACKETS, AgeBracket, BENEFICIARY_CATEGORIES } from '../../src/utils/beneficiaryOptions';

const isWelfareRecord = (opp: any): boolean => {
  if (opp.isTNWelfareScheme) return true;
  const cats = Array.isArray(opp.beneficiaryCategories) ? opp.beneficiaryCategories : [];
  if (cats.length > 0) return true;
  return (
    opp.state === 'Tamil Nadu' &&
    ['Government Scheme', 'Welfare', 'Housing', 'Agriculture', 'Skill Development', 'Entrepreneurship', 'Scholarship'].includes(opp.type)
  );
};

export const getWelfareCategories = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const allOpps = await dbRepository.opportunities.find({});
    const welfareOpps = allOpps.filter((o: any) => isWelfareRecord(o) && o.isActive !== false);
    const categories = buildCategoryCatalogSummary(welfareOpps);
    const mainGroups = buildMainGroupSummary(welfareOpps);

    res.status(200).json({
      success: true,
      totalSchemes: welfareOpps.length,
      beneficiaryCategories: BENEFICIARY_CATEGORIES,
      ageBrackets: AGE_BRACKETS,
      categories,
      mainGroups
    });
  } catch (error: any) {
    console.error('[WelfareController.getWelfareCategories] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve welfare categories.' });
  }
};

export const getWelfareSchemes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      categories,
      mainGroup,
      ageBracket,
      governmentType,
      schemeStatus,
      matchStatus,
      search,
      mode = 'all',
      includeInactive
    } = req.query as Record<string, string | undefined>;

    const allOpps = await dbRepository.opportunities.find({});
    let welfareOpps = allOpps.filter((o: any) => isWelfareRecord(o));

    if (includeInactive !== 'true') {
      welfareOpps = welfareOpps.filter((o: any) => o.isActive !== false);
    }

    const selectedCats = categories
      ? categories
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : mode === 'personalized' && Array.isArray(req.user?.beneficiaryCategories)
      ? req.user.beneficiaryCategories
      : [];

    if (selectedCats.length > 0) {
      welfareOpps = welfareOpps.filter((o: any) => doesSchemeMatchCategorySelection(o, selectedCats));
    }

    if (mainGroup && mainGroup !== 'All') {
      welfareOpps = welfareOpps.filter((o: any) => o.mainBeneficiaryCategory === mainGroup);
    }

    if (ageBracket && ageBracket !== 'All') {
      welfareOpps = welfareOpps.filter((o: any) => doesAgeRangeMatchBracket(o.ageMin, o.ageMax, ageBracket as AgeBracket));
    }

    if (governmentType && governmentType !== 'All') {
      welfareOpps = welfareOpps.filter((o: any) => {
        const gType = o.governmentType || (o.state === 'Tamil Nadu' ? 'State' : 'Central');
        if (governmentType === 'State') return gType === 'State' || gType === 'Central + State';
        if (governmentType === 'Central') return gType === 'Central' || gType === 'Central + State';
        return gType === governmentType;
      });
    }

    if (schemeStatus && schemeStatus !== 'All') {
      welfareOpps = welfareOpps.filter((o: any) => (o.schemeApplicationStatus || 'Open') === schemeStatus);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      welfareOpps = welfareOpps.filter((o: any) => {
        const hay = `${o.schemeId || ''} ${o.title} ${o.description || ''} ${o.targetBeneficiary || ''} ${o.implementingDepartment || ''} ${o.benefits || ''} ${(o.beneficiaryCategories || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
    }

    // Evaluate eligibility against user profile (or strict guest state -> More Information Required)
    let evaluated = welfareOpps.map((opp: any) => {
      const evalResult = evaluateWelfareSchemeEligibility(req.user, opp);
      return {
        ...opp,
        welfareMatchStatus: evalResult.status,
        eligibilityReason: evalResult.reason,
        welfareUnmetCriteria: evalResult.unmetCriteria,
        welfareMissingFields: evalResult.missingFields,
        matchedCriteria: evalResult.matchedCriteria,
        needsConfirmation: evalResult.needsConfirmation,
        matchScore: evalResult.score
      };
    });

    if (mode === 'personalized' && req.user) {
      evaluated = evaluated.filter((s: any) => s.welfareMatchStatus !== 'Not Eligible');
    }

    if (matchStatus && matchStatus !== 'All') {
      evaluated = evaluated.filter((s: any) => s.welfareMatchStatus === matchStatus);
    }

    const statusOrder: Record<string, number> = {
      Eligible: 5,
      'Potentially Eligible': 4,
      'More Information Required': 3,
      'Application Not Open': 2,
      'Not Eligible': 1
    };

    evaluated.sort((a: any, b: any) => {
      const diff = (statusOrder[b.welfareMatchStatus] || 0) - (statusOrder[a.welfareMatchStatus] || 0);
      if (diff !== 0) return diff;
      return String(a.schemeId || a.title).localeCompare(String(b.schemeId || b.title));
    });

    const missingFieldsSet = new Set<string>();
    evaluated.forEach((s: any) => {
      if (s.welfareMatchStatus !== 'Not Eligible') {
        (s.welfareMissingFields || []).forEach((f: string) => missingFieldsSet.add(f));
      }
    });

    const countsByMatchStatus = {
      Eligible: evaluated.filter((s: any) => s.welfareMatchStatus === 'Eligible').length,
      'Potentially Eligible': evaluated.filter((s: any) => s.welfareMatchStatus === 'Potentially Eligible').length,
      'More Information Required': evaluated.filter((s: any) => s.welfareMatchStatus === 'More Information Required').length,
      'Application Not Open': evaluated.filter((s: any) => s.welfareMatchStatus === 'Application Not Open').length,
      'Not Eligible': evaluated.filter((s: any) => s.welfareMatchStatus === 'Not Eligible').length
    };

    res.status(200).json({
      success: true,
      count: evaluated.length,
      countsByMatchStatus,
      missingProfileFields: Array.from(missingFieldsSet),
      schemes: evaluated
    });
  } catch (error: any) {
    console.error('[WelfareController.getWelfareSchemes] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve Tamil Nadu welfare schemes.' });
  }
};

export const getWelfareSchemeById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const allOpps = await dbRepository.opportunities.find({});
    const opp =
      allOpps.find((o: any) => o._id.toString() === id || o.schemeId === id) ||
      (await dbRepository.opportunities.findById(id));

    if (!opp) {
      res.status(404).json({ success: false, message: 'Welfare scheme not found.' });
      return;
    }

    const evalResult = evaluateWelfareSchemeEligibility(req.user, opp);
    res.status(200).json({
      success: true,
      scheme: {
        ...opp,
        welfareMatchStatus: evalResult.status,
        eligibilityReason: evalResult.reason,
        welfareUnmetCriteria: evalResult.unmetCriteria,
        welfareMissingFields: evalResult.missingFields,
        matchedCriteria: evalResult.matchedCriteria,
        needsConfirmation: evalResult.needsConfirmation,
        matchScore: evalResult.score
      }
    });
  } catch (error: any) {
    console.error('[WelfareController.getWelfareSchemeById] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load welfare scheme details.' });
  }
};

export const checkWelfareSchemeEligibility = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const allOpps = await dbRepository.opportunities.find({});
    const opp =
      allOpps.find((o: any) => o._id.toString() === id || o.schemeId === id) ||
      (await dbRepository.opportunities.findById(id));

    if (!opp) {
      res.status(404).json({ success: false, message: 'Welfare scheme not found.' });
      return;
    }

    const userContext = req.user ? { ...req.user, ...(req.body?.profileOverride || {}) } : req.body?.profileOverride || null;
    const evalResult = evaluateWelfareSchemeEligibility(userContext, opp);

    res.status(200).json({
      success: true,
      schemeId: opp.schemeId || opp._id,
      title: opp.title,
      evaluation: evalResult
    });
  } catch (error: any) {
    console.error('[WelfareController.checkWelfareSchemeEligibility] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to evaluate welfare scheme eligibility.' });
  }
};
