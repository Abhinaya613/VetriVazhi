import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { dbRepository } from '../services/dbRepository';
import { AuthenticatedRequest, JWT_SECRET } from '../middleware/auth';
import { FeedbackAnalytics } from '../../src/types/index';

const DUPLICATE_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes minimum cooldown between submissions

const extractOptionalUserId = (req: Request): string | undefined => {
  let token: string | undefined;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if ((req as any).cookies && (req as any).cookies.vetrivazhi_session) {
    token = (req as any).cookies.vetrivazhi_session;
  }
  if (!token) return undefined;
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    return decoded.id?.toString();
  } catch {
    return undefined;
  }
};

const computeFeedbackAnalytics = (allFeedback: any[]): FeedbackAnalytics => {
  const totalFeedback = allFeedback.length;
  const unreadCount = allFeedback.filter(f => !f.adminRead).length;
  const pendingCount = allFeedback.filter(f => f.status === 'pending').length;
  const reviewedCount = allFeedback.filter(f => f.status === 'reviewed' || f.status === 'in_review').length;
  const resolvedCount = allFeedback.filter(f => f.status === 'resolved' || f.status === 'closed').length;

  const rated = allFeedback.filter(f => typeof f.rating === 'number' && f.rating >= 1 && f.rating <= 5);
  const averageRating =
    rated.length > 0
      ? Math.round((rated.reduce((sum, f) => sum + Number(f.rating), 0) / rated.length) * 100) / 100
      : 0;

  const positiveReviews = rated.filter(f => Number(f.rating) >= 4).length;
  const neutralReviews = rated.filter(f => Number(f.rating) === 3).length;
  const negativeReviews = rated.filter(f => Number(f.rating) <= 2).length;

  const withRecommend = allFeedback.filter(f => Boolean(f.recommendation));
  const definitelyCount = withRecommend.filter(f => f.recommendation === 'Definitely').length;
  const positiveRecCount = withRecommend.filter(
    f => f.recommendation === 'Definitely' || f.recommendation === 'Maybe'
  ).length;

  const definitelyRecommendPercentage =
    withRecommend.length > 0 ? Math.round((definitelyCount / withRecommend.length) * 100) : 0;
  const positiveRecommendPercentage =
    withRecommend.length > 0 ? Math.round((positiveRecCount / withRecommend.length) * 100) : 0;

  const discoveryBreakdown = {
    yes: allFeedback.filter(f => f.discoveredOpportunity === 'Yes').length,
    no: allFeedback.filter(f => f.discoveredOpportunity === 'No').length,
    exploring: allFeedback.filter(f => f.discoveredOpportunity === 'Still Exploring').length
  };

  const accuracyBreakdown: Record<string, number> = {};
  const featureCounts = new Map<string, number>();
  const problemCounts = new Map<string, number>();

  for (const fb of allFeedback) {
    if (fb.informationAccuracy) {
      accuracyBreakdown[fb.informationAccuracy] = (accuracyBreakdown[fb.informationAccuracy] || 0) + 1;
    }
    if (Array.isArray(fb.usefulFeatures)) {
      for (const feat of fb.usefulFeatures) {
        if (!feat) continue;
        featureCounts.set(feat, (featureCounts.get(feat) || 0) + 1);
      }
    }
    if (Array.isArray(fb.reportedProblems)) {
      for (const prob of fb.reportedProblems) {
        if (!prob || prob === 'No Problems') continue;
        problemCounts.set(prob, (problemCounts.get(prob) || 0) + 1);
      }
    }
  }

  const mostRequestedFeatures = Array.from(featureCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const mostReportedProblems = Array.from(problemCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalFeedback,
    unreadCount,
    pendingCount,
    reviewedCount,
    resolvedCount,
    averageRating,
    positiveReviews,
    neutralReviews,
    negativeReviews,
    definitelyRecommendPercentage,
    positiveRecommendPercentage,
    discoveryBreakdown,
    accuracyBreakdown,
    mostRequestedFeatures,
    mostReportedProblems
  };
};

export const submitFeedback = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = extractOptionalUserId(req);
    const authUser = userId ? await dbRepository.users.findById(userId) : null;

    const {
      name,
      email,
      phone,
      category,
      subject,
      message,
      opportunityTitle,
      rating,
      usageFrequency,
      usefulFeatures,
      discoveredOpportunity,
      informationAccuracy,
      suggestions,
      reportedProblems,
      problemDescription,
      recommendation,
      contactPermission
    } = req.body;

    const resolvedName = (name || authUser?.name || '').trim();
    const resolvedEmail = (email || authUser?.email || '').trim().toLowerCase();
    const resolvedPhone = (phone || authUser?.phone || '').trim() || undefined;
    const numericRating = Number(rating);

    if (!resolvedName || !resolvedEmail) {
      res.status(400).json({
        success: false,
        message: 'Name and email are required to submit feedback.'
      });
      return;
    }

    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({
        success: false,
        message: 'Please select an overall experience rating between 1 and 5 stars.'
      });
      return;
    }

    // Duplicate protection: block rapid accidental re-submissions or exact identical consecutive repeats
    const recentDup = await dbRepository.feedback.findRecentDuplicate(
      { userId, email: resolvedEmail },
      DUPLICATE_COOLDOWN_MS
    );

    const normalizedSuggestions = String(suggestions || message || '').trim();
    const normalizedProblemDesc = String(problemDescription || '').trim();

    if (recentDup) {
      const sameRating = Number(recentDup.rating) === numericRating;
      const sameText =
        String(recentDup.suggestions || recentDup.message || '').trim() === normalizedSuggestions &&
        String(recentDup.problemDescription || '').trim() === normalizedProblemDesc;

      res.status(409).json({
        success: false,
        message: sameRating && sameText
          ? 'Your feedback was already received. Thank you for helping us improve VetriVazhi!'
          : 'You recently submitted feedback. Please wait a short interval before submitting another response.'
      });
      return;
    }

    const referenceCode = 'VV-FB-' + Math.floor(100000 + Math.random() * 900000);
    const cleanProblems = Array.isArray(reportedProblems)
      ? Array.from(new Set(reportedProblems.filter(Boolean)))
      : [];
    const cleanFeatures = Array.isArray(usefulFeatures)
      ? Array.from(new Set(usefulFeatures.filter(Boolean)))
      : [];

    const combinedMessage =
      String(message || '').trim() ||
      normalizedSuggestions ||
      normalizedProblemDesc ||
      `Rated ${numericRating}/5 stars (${usageFrequency || 'Platform User'})`;

    const feedback = await dbRepository.feedback.create({
      referenceCode,
      userId: userId || undefined,
      name: resolvedName,
      email: resolvedEmail,
      phone: contactPermission ? resolvedPhone : undefined,
      category: category || 'General Feedback',
      subject: subject ? String(subject).trim() : `Citizen Experience Feedback (${numericRating}/5 ★)`,
      message: combinedMessage,
      opportunityTitle: opportunityTitle ? String(opportunityTitle).trim() : undefined,
      rating: numericRating,
      usageFrequency: usageFrequency || undefined,
      usefulFeatures: cleanFeatures,
      discoveredOpportunity: discoveredOpportunity || undefined,
      informationAccuracy: informationAccuracy || undefined,
      suggestions: normalizedSuggestions || undefined,
      reportedProblems: cleanProblems,
      problemDescription: normalizedProblemDesc || undefined,
      recommendation: recommendation || undefined,
      contactPermission: Boolean(contactPermission),
      adminRead: false,
      status: 'pending'
    });

    if (userId) {
      await dbRepository.userActivities.record(userId, 'submit_feedback').catch(() => {});
    }

    // Notify ONLY authorized administrators (never normal users)
    const admins = await dbRepository.users.findAdmins();
    const reportedIssueSummary =
      cleanProblems.filter(p => p !== 'No Problems').length > 0
        ? ` • Issue: ${cleanProblems.filter(p => p !== 'No Problems').join(', ')}`
        : '';

    for (const admin of admins) {
      await dbRepository.notifications.create({
        userId: admin._id.toString(),
        title: `New User Feedback (${numericRating}★) from ${resolvedName}`,
        message: `${resolvedName} submitted feedback (${numericRating}/5 stars${reportedIssueSummary}). ${
          normalizedSuggestions ? `Suggestion: "${normalizedSuggestions.slice(0, 120)}"` : ''
        }`.trim(),
        type: 'ADMIN_FEEDBACK_ALERT',
        milestone: 'UPDATE',
        eventKey: `ADMIN_FEEDBACK:${feedback._id}:${admin._id}`,
        category: 'User Feedback',
        subcategory: `${numericRating} Star Rating`,
        opportunityTitle: `Feedback #${feedback.referenceCode}`,
        currentStatus: 'Unread Feedback',
        channel: 'in_app',
        deliveryStatus: 'delivered',
        read: false
      });
    }

    res.status(201).json({
      success: true,
      message: 'Thank you for helping us improve VetriVazhi! Your feedback matters.',
      referenceCode: feedback.referenceCode,
      feedback
    });
  } catch (error: any) {
    console.error('[FeedbackController.submitFeedback] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit feedback. Please try again later.'
    });
  }
};

export const getAllFeedback = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, category, rating, issue, search, dateFrom, dateTo, unreadOnly } = req.query;

    const allFeedback = await dbRepository.feedback.find({});
    const analytics = computeFeedbackAnalytics(allFeedback);

    let filtered = [...allFeedback];

    if (status && status !== 'all') {
      filtered = filtered.filter(f => f.status === status);
    }
    if (category && category !== 'all') {
      filtered = filtered.filter(f => f.category === category);
    }
    if (rating && rating !== 'all') {
      const targetRating = Number(rating);
      if (Number.isFinite(targetRating)) {
        filtered = filtered.filter(f => Number(f.rating) === targetRating);
      }
    }
    if (issue && issue !== 'all') {
      const issueLow = String(issue).toLowerCase();
      filtered = filtered.filter(f =>
        Array.isArray(f.reportedProblems) &&
        f.reportedProblems.some((p: string) => p.toLowerCase().includes(issueLow))
      );
    }
    if (unreadOnly === 'true') {
      filtered = filtered.filter(f => !f.adminRead);
    }
    if (dateFrom) {
      const from = new Date(String(dateFrom));
      if (!Number.isNaN(from.getTime())) {
        from.setHours(0, 0, 0, 0);
        filtered = filtered.filter(f => new Date(f.createdAt).getTime() >= from.getTime());
      }
    }
    if (dateTo) {
      const to = new Date(String(dateTo));
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filtered = filtered.filter(f => new Date(f.createdAt).getTime() <= to.getTime());
      }
    }
    if (search) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter(f =>
        [
          f.name,
          f.email,
          f.referenceCode,
          f.suggestions,
          f.problemDescription,
          f.message,
          f.subject,
          ...(Array.isArray(f.reportedProblems) ? f.reportedProblems : []),
          ...(Array.isArray(f.usefulFeatures) ? f.usefulFeatures : [])
        ]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(q))
      );
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      totalCount: analytics.totalFeedback,
      unreadCount: analytics.unreadCount,
      pendingCount: analytics.pendingCount,
      analytics,
      feedback: filtered
    });
  } catch (error: any) {
    console.error('[FeedbackController.getAllFeedback] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load feedback entries.'
    });
  }
};

export const markFeedbackRead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updated = await dbRepository.feedback.markRead(id);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Feedback entry not found.' });
      return;
    }
    res.status(200).json({ success: true, feedback: updated });
  } catch (error: any) {
    console.error('[FeedbackController.markFeedbackRead] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark feedback as read.' });
  }
};

export const updateFeedbackStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminResponse } = req.body;

    if (!status) {
      res.status(400).json({ success: false, message: 'Status is required.' });
      return;
    }

    const updated = await dbRepository.feedback.updateStatus(id, status, adminResponse, {
      adminId: req.user?.id,
      adminRead: true
    });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Feedback entry not found.' });
      return;
    }

    await dbRepository.auditLogs.create({
      action: status === 'resolved' ? 'RESOLVE_FEEDBACK' : 'REVIEW_FEEDBACK',
      adminId: req.user.id,
      adminEmail: req.user.email,
      targetId: id,
      details: `Marked feedback ${updated.referenceCode || id} as "${status}"`
    });

    res.status(200).json({
      success: true,
      message: `Feedback marked as ${status}.`,
      feedback: updated
    });
  } catch (error: any) {
    console.error('[FeedbackController.updateFeedbackStatus] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update feedback status.'
    });
  }
};

export const getMyFeedback = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = (req.user?._id || req.user?.id)?.toString();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }
    const list = await dbRepository.feedback.findByUserId(userId);
    res.status(200).json({
      success: true,
      feedback: list
    });
  } catch (error: any) {
    console.error('[FeedbackController.getMyFeedback] Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load your submitted feedback.'
    });
  }
};

export const reportListing = async (req: Request, res: Response): Promise<void> => {
  try {
    const { opportunityId, reason, details } = req.body;
    if (!opportunityId || !reason || !details) {
      res.status(400).json({
        success: false,
        message: 'Opportunity ID, reason, and details are required.'
      });
      return;
    }

    const opp = await dbRepository.opportunities.findById(opportunityId);
    const userId = extractOptionalUserId(req);
    let userEmail: string | undefined;
    if (userId) {
      const u = await dbRepository.users.findById(userId);
      if (u) userEmail = u.email;
    }

    const report = await dbRepository.reportedListings.create({
      opportunityId,
      opportunityTitle: opp ? opp.title : 'Unknown Listing',
      userId,
      userEmail,
      reason,
      details: details.trim(),
      status: 'Pending Review'
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted. Our verification team will review the listing promptly.',
      report
    });
  } catch (error: any) {
    console.error('[FeedbackController.reportListing] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit listing report.' });
  }
};

export const getAllReportedListings = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const reports = await dbRepository.reportedListings.find({});
    res.status(200).json({ success: true, count: reports.length, reports });
  } catch (error: any) {
    console.error('[FeedbackController.getAllReportedListings] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to load reports.' });
  }
};

export const updateReportedListingStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    const updated = await dbRepository.reportedListings.updateStatus(id, status, adminNotes);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Report not found.' });
      return;
    }
    res.status(200).json({ success: true, message: 'Report status updated.', report: updated });
  } catch (error: any) {
    console.error('[FeedbackController.updateReportedListingStatus] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update report status.' });
  }
};
