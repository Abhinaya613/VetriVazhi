import { Request, Response } from 'express';
import { dbRepository } from '../services/dbRepository';
import {
  calculateOpportunityMatch,
  computeMissingProfileFieldsSummary,
  getEffectiveOpportunityStatus,
  isOpportunityExpired,
  rankOpportunitiesForUser,
  verifyOpportunityEligibility
} from '../services/recommendationEngine';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middleware/auth';
import { EntrepreneurshipCategory } from '../../src/types/index';

const ENTREPRENEURSHIP_CATEGORIES: { id: EntrepreneurshipCategory; title: string; description: string; icon: string }[] = [
  {
    id: 'Student Innovation & Project Funding',
    title: 'Student Innovation & Project Funding',
    description: 'Grant vouchers and prototype funds for college students, project teams, and novel ideas without requiring company registration.',
    icon: 'GraduationCap'
  },
  {
    id: 'Startup Grants & Seed Funding',
    title: 'Startup Grants & Seed Funding',
    description: 'Equity-free seed grants, validation capital, and catalytic early-stage funding for promising startups (TANSEED, SISFS).',
    icon: 'Rocket'
  },
  {
    id: 'Research Grants & Fellowships',
    title: 'Research Grants & Fellowships',
    description: 'Scientific research funding, EIR fellowships (₹30,000/mo), and biotech ignition grants for researchers, faculty, and scholars.',
    icon: 'Microscope'
  },
  {
    id: 'Incubation & Accelerator Programmes',
    title: 'Incubation & Accelerator Programmes',
    description: 'Government-supported academic TBIs, co-working networks, cloud credits, IP labs, and structured acceleration cohorts.',
    icon: 'Building2'
  },
  {
    id: 'MSME & Small Business Support',
    title: 'MSME & Small Business Support',
    description: 'Support schemes from Ministry of MSME & EDII-TN for manufacturing, design innovation, testing, and enterprise development.',
    icon: 'Briefcase'
  },
  {
    id: 'Agriculture & Rural Entrepreneurship',
    title: 'Agriculture & Rural Entrepreneurship',
    description: 'ASPIRE, PMFME, and agritech funds accelerating rural innovators, food processing units, and village micro-enterprises.',
    icon: 'Sprout'
  },
  {
    id: 'Women Entrepreneurship',
    title: 'Women Entrepreneurship',
    description: 'Dedicated funding quotas, soft loans, and mentoring missions for women-led startups (TN Women Startup Mission, Stand-Up India).',
    icon: 'HeartHandshake'
  },
  {
    id: 'Technology & Innovation Funding',
    title: 'Technology & Innovation Funding',
    description: 'Hardware, DeepTech, AI, robotics, CleanTech, and patent-filing vouchers (IVP-B) to commercialize high-tech products.',
    icon: 'Cpu'
  },
  {
    id: 'Social Entrepreneurship',
    title: 'Social Entrepreneurship',
    description: 'Tamil Nadu SC/ST Startup Fund and impact venture capital supporting inclusive business models that solve civic challenges.',
    icon: 'Users'
  },
  {
    id: 'Loans, Subsidies & Credit Support',
    title: 'Loans, Subsidies & Credit Support',
    description: 'Credit-linked government subsidies up to 35% (PMEGP, NEEDS, CGTMSE) with collateral-free bank financing.',
    icon: 'Coins'
  },
  {
    id: 'Entrepreneurship Training & Mentorship',
    title: 'Entrepreneurship Training & Mentorship',
    description: 'Free intensive bootcamps, DPR business plan preparation, and investor-readiness programmes conducted by EDII-TN.',
    icon: 'BookOpen'
  },
  {
    id: 'Innovation Challenges & Calls for Proposals',
    title: 'Innovation Challenges & Calls for Proposals',
    description: 'State Hackathons, Grand Challenges, and pilot work-orders from Government of Tamil Nadu and central departments.',
    icon: 'Trophy'
  }
];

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

export const getEntrepreneurshipOpportunities = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      search,
      category,
      fundingType,
      state,
      source,
      sort = 'relevance'
    } = req.query;

    const all = await dbRepository.opportunities.find({
      type: 'Entrepreneurship'
    });

    const userId = getOptionalUserId(req);
    let userProfile: any = null;
    if (userId) {
      userProfile = await dbRepository.users.findById(userId);
    }

    let filtered = all.filter(o => !isOpportunityExpired(o));

    // Search query
    if (search && typeof search === 'string' && search.trim() !== '') {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        o =>
          o.title.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          o.eligibility.toLowerCase().includes(q) ||
          o.officialSourceName.toLowerCase().includes(q) ||
          (o.fundingAmount && o.fundingAmount.toLowerCase().includes(q)) ||
          (o.purpose && o.purpose.toLowerCase().includes(q))
      );
    }

    // Category filter
    if (category && typeof category === 'string' && category !== 'All' && category !== 'ALL') {
      filtered = filtered.filter(o => o.fundingCategory === category || o.entrepreneurCategory === category);
    }

    // Funding type filter
    if (fundingType && typeof fundingType === 'string' && fundingType !== 'All' && fundingType !== 'ALL') {
      filtered = filtered.filter(o => o.fundingType === fundingType);
    }

    // State filter
    if (state && typeof state === 'string' && state !== 'All India' && state !== 'All') {
      filtered = filtered.filter(o => o.state === state || o.state === 'All India');
    }

    // Source filter
    if (source && typeof source === 'string' && source !== 'All' && source !== 'ALL') {
      filtered = filtered.filter(o => o.officialSourceName.toLowerCase().includes(source.toLowerCase()));
    }

    // Metadata & Strict Eligibility check
    const mapped = await Promise.all(
      filtered.map(async opp => {
        const verified = verifyOpportunityEligibility(userProfile, opp);
        if (userProfile && verified.status === 'Not Eligible') {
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
        let missingProfileInfo = verified.missingFields;
        let matchBand = verified.status === 'Eligible' ? 'High profile match' : 'Moderate profile match';

        if (userProfile) {
          const match = calculateOpportunityMatch(userProfile, opp);
          matchScore = match.score;
          matchReasons = match.matchReasons;
          missingProfileInfo = match.missingProfileInfo;
          matchBand = match.matchBand;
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
          missingProfileInfo,
          matchScore,
          matchReasons,
          matchBand
        };
      })
    );

    const withMeta = mapped.filter((item): item is NonNullable<typeof item> => item !== null);

    if (sort === 'relevance' && userProfile) {
      withMeta.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    } else if (sort === 'deadline_asc') {
      withMeta.sort((a, b) => {
        const timeA = a.applicationDeadline ? new Date(a.applicationDeadline).getTime() : Infinity;
        const timeB = b.applicationDeadline ? new Date(b.applicationDeadline).getTime() : Infinity;
        return timeA - timeB;
      });
    } else if (sort === 'newest') {
      withMeta.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }

    const missingSummary = computeMissingProfileFieldsSummary(userProfile, withMeta);

    res.status(200).json({
      success: true,
      count: withMeta.length,
      missingProfileFields: missingSummary.missingFields,
      incompleteProfilePrompt: missingSummary.message,
      opportunities: withMeta
    });
  } catch (error: any) {
    console.error('[EntrepreneurshipController.getOpportunities] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve entrepreneurship opportunities.' });
  }
};

export const getEntrepreneurshipCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const all = await dbRepository.opportunities.find({
      type: 'Entrepreneurship'
    });

    const userId = getOptionalUserId(req);
    const userProfile = userId ? await dbRepository.users.findById(userId) : null;

    const eligibleAll = all.filter(o => {
      if (isOpportunityExpired(o)) return false;
      if (!userProfile) return true;
      return verifyOpportunityEligibility(userProfile, o).status !== 'Not Eligible';
    });

    const categoryStats = ENTREPRENEURSHIP_CATEGORIES.map(cat => {
      const count = eligibleAll.filter(o => o.fundingCategory === cat.title || o.entrepreneurCategory === cat.id).length;
      return {
        ...cat,
        opportunityCount: count
      };
    });

    res.status(200).json({
      success: true,
      categories: categoryStats
    });
  } catch (error: any) {
    console.error('[EntrepreneurshipController.getCategories] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve categories.' });
  }
};

export const getEntrepreneurshipSources = async (req: Request, res: Response): Promise<void> => {
  try {
    const allSources = await dbRepository.sources.find({});
    const entrepreneurshipSources = allSources.filter(s =>
      s.category === 'Entrepreneurship' ||
      s.name.includes('Startup') ||
      s.name.includes('EDII') ||
      s.name.includes('DIC') ||
      s.name.includes('MSME') ||
      s.name.includes('NIDHI') ||
      s.name.includes('DST') ||
      s.name.includes('NITI') ||
      s.name.includes('NSWS') ||
      s.name.includes('PMFME')
    );

    res.status(200).json({
      success: true,
      count: entrepreneurshipSources.length,
      sources: entrepreneurshipSources
    });
  } catch (error: any) {
    console.error('[EntrepreneurshipController.getSources] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve sources.' });
  }
};

export const getRecommendedEntrepreneurship = async (req: any, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    const user = userId ? await dbRepository.users.findById(userId) : null;
    if (!user) {
      res.status(404).json({ success: false, message: 'User profile not found.' });
      return;
    }

    const all = await dbRepository.opportunities.find({
      type: 'Entrepreneurship',
      status: { $ne: 'Closed' }
    });

    const ranked = rankOpportunitiesForUser(user, all, { respectSubscriptions: false });
    const withSaved = await Promise.all(
      ranked.map(async opp => {
        const isSaved = await dbRepository.saved.isSaved(user._id, opp._id);
        return {
          ...opp,
          isSaved
        };
      })
    );

    res.status(200).json({
      success: true,
      count: withSaved.length,
      recommendations: withSaved
    });
  } catch (error: any) {
    console.error('[EntrepreneurshipController.getRecommended] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to compute entrepreneurship recommendations.' });
  }
};

export const getEntrepreneurshipOpportunityById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await dbRepository.opportunities.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const userId = getOptionalUserId(req);
    let isSaved = false;
    let matchResult = null;
    let userProfile = null;

    if (userId) {
      isSaved = await dbRepository.saved.isSaved(userId, opp._id);
      userProfile = await dbRepository.users.findById(userId);
      if (userProfile) {
        matchResult = calculateOpportunityMatch(userProfile, opp);
      }
    }

    const verified = verifyOpportunityEligibility(userProfile, opp);

    res.status(200).json({
      success: true,
      opportunity: {
        ...opp,
        _id: opp._id.toString(),
        isSaved,
        effectiveStatus: getEffectiveOpportunityStatus(opp),
        strictEligibilityStatus: verified.status,
        eligibilityReason: verified.reason,
        missingProfileInfo: matchResult?.missingProfileInfo ?? verified.missingFields,
        matchScore: matchResult?.score ?? verified.score,
        matchReasons: matchResult?.matchReasons ?? verified.criteriaSatisfied,
        matchBand: matchResult?.matchBand,
        disclaimer: 'Matches your profile • Verify complete guidelines on the official portal.'
      }
    });
  } catch (error: any) {
    console.error('[EntrepreneurshipController.getOpportunityById] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve opportunity details.' });
  }
};
