import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  MessageSquareHeart,
  CheckCircle2,
  AlertCircle,
  Send,
  ShieldCheck,
  Clock,
  Check,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { FeedbackSubmission } from '../types/index';

const USAGE_OPTIONS = [
  'Daily',
  'Several times a week',
  'Once a week',
  'Occasionally',
  'This is my first visit'
] as const;

const USEFUL_FEATURE_OPTIONS = [
  'Government Exam Notifications',
  'Scholarship Opportunities',
  'Government Schemes',
  'Personalized Recommendations',
  'Eligibility Checker',
  'Saved Opportunities',
  'Application Tracker',
  'Notification System',
  'Search and Filters',
  'Other'
];

const PROBLEM_OPTIONS = [
  'No Problems',
  'Login Issues',
  'Incorrect Opportunity Information',
  'Broken Application Links',
  'Notification Problems',
  'Eligibility Matching Problems',
  'Website Performance Issues',
  'Other'
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Significant Improvement',
  2: 'Below Expectations',
  3: 'Good / Helpful',
  4: 'Very Good Experience',
  5: 'Excellent & Empowering'
};

export const FeedbackPage: React.FC = () => {
  const { user } = useAuth();

  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [usageFrequency, setUsageFrequency] = useState<string>('');
  const [usefulFeatures, setUsefulFeatures] = useState<string[]>([]);
  const [discoveredOpportunity, setDiscoveredOpportunity] = useState<'Yes' | 'No' | 'Still Exploring' | ''>('');
  const [informationAccuracy, setInformationAccuracy] = useState<
    'Very Accurate' | 'Mostly Accurate' | 'Sometimes Incorrect' | 'Not Sure' | ''
  >('');
  const [suggestions, setSuggestions] = useState<string>('');
  const [reportedProblems, setReportedProblems] = useState<string[]>(['No Problems']);
  const [problemDescription, setProblemDescription] = useState<string>('');
  const [recommendation, setRecommendation] = useState<'Definitely' | 'Maybe' | 'No' | ''>('');
  const [contactPermission, setContactPermission] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [myHistory, setMyHistory] = useState<FeedbackSubmission[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadMyHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.feedback.getMy();
      if (res.success && Array.isArray(res.feedback)) {
        setMyHistory(res.feedback);
      }
    } catch {
      // Ignore if offline or guest
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadMyHistory();
  }, []);

  const toggleFeature = (feat: string) => {
    setUsefulFeatures(prev =>
      prev.includes(feat) ? prev.filter(f => f !== feat) : [...prev, feat]
    );
  };

  const toggleProblem = (prob: string) => {
    setReportedProblems(prev => {
      if (prob === 'No Problems') {
        return ['No Problems'];
      }
      const withoutNone = prev.filter(p => p !== 'No Problems');
      if (withoutNone.includes(prob)) {
        const next = withoutNone.filter(p => p !== prob);
        return next.length === 0 ? ['No Problems'] : next;
      }
      return [...withoutNone, prob];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (rating < 1 || rating > 5) {
      setErrorMsg('Please select an overall experience rating between 1 and 5 stars.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.feedback.submit({
        name: user?.name,
        email: user?.email,
        phone: contactPermission ? user?.phone : undefined,
        category: 'General Feedback',
        rating,
        usageFrequency: usageFrequency || undefined,
        usefulFeatures,
        discoveredOpportunity: discoveredOpportunity || undefined,
        informationAccuracy: informationAccuracy || undefined,
        suggestions: suggestions.trim() || undefined,
        reportedProblems,
        problemDescription: problemDescription.trim() || undefined,
        recommendation: recommendation || undefined,
        contactPermission
      });

      if (res.success) {
        setSuccessMsg(res.message || 'Thank you for helping us improve VetriVazhi! Your feedback matters.');
        setSubmittedRef(res.referenceCode || null);
        // Reset form cleanly
        setRating(0);
        setUsageFrequency('');
        setUsefulFeatures([]);
        setDiscoveredOpportunity('');
        setInformationAccuracy('');
        setSuggestions('');
        setReportedProblems(['No Problems']);
        setProblemDescription('');
        setRecommendation('');
        setContactPermission(false);
        await loadMyHistory();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to submit feedback right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeRating = hoverRating || rating;
  const hasReportedIssue = reportedProblems.some(p => p !== 'No Problems');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#582C83] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#582C83] flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Share Your Feedback
              </h1>
              <p className="text-xs text-slate-500">
                Help us make VetriVazhi more accurate, reliable, and impactful for citizens across India.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Banner */}
      {successMsg && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-emerald-950">{successMsg}</p>
            {submittedRef && (
              <p className="text-xs text-emerald-800 font-mono">
                Reference ID: {submittedRef}
              </p>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Structured 9-Part Feedback Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 space-y-7 shadow-xs"
      >
        {/* 1. Overall Experience (1-5 Stars) */}
        <div className="space-y-2.5 pb-6 border-b border-slate-100">
          <label className="block text-sm font-bold text-slate-900">
            1. How would you rate your overall experience with VetriVazhi? <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map(star => {
                const filled = star <= activeRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                    className="p-1.5 rounded-xl hover:bg-amber-50 transition-transform active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#582C83]"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        filled ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {activeRating > 0 && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                {activeRating}/5 — {RATING_LABELS[activeRating]}
              </span>
            )}
          </div>
        </div>

        {/* 2. Platform Usage */}
        <div className="space-y-2.5 pb-6 border-b border-slate-100">
          <label className="block text-sm font-bold text-slate-900">
            2. How often do you use VetriVazhi?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {USAGE_OPTIONS.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => setUsageFrequency(opt)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                  usageFrequency === opt
                    ? 'border-[#582C83] bg-purple-50 text-[#582C83] ring-1 ring-[#582C83]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Most Useful Features */}
        <div className="space-y-2.5 pb-6 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-slate-900">
              3. Which features do you find most useful?
            </label>
            <span className="text-[11px] font-medium text-slate-500">Select all that apply</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {USEFUL_FEATURE_OPTIONS.map(feat => {
              const checked = usefulFeatures.includes(feat);
              return (
                <button
                  key={feat}
                  type="button"
                  onClick={() => toggleFeature(feat)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-medium transition-all ${
                    checked
                      ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span>{feat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 & 5. Opportunity Discovery & Information Accuracy */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-slate-900">
              4. Have you discovered any useful opportunity through VetriVazhi?
            </label>
            <div className="space-y-2">
              {(['Yes', 'No', 'Still Exploring'] as const).map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDiscoveredOpportunity(opt)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                    discoveredOpportunity === opt
                      ? 'border-[#582C83] bg-purple-50 text-[#582C83] ring-1 ring-[#582C83]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-slate-900">
              5. How accurate and useful do you find the information provided?
            </label>
            <div className="space-y-2">
              {(['Very Accurate', 'Mostly Accurate', 'Sometimes Incorrect', 'Not Sure'] as const).map(opt => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setInformationAccuracy(opt)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold text-left transition-all ${
                    informationAccuracy === opt
                      ? 'border-[#582C83] bg-purple-50 text-[#582C83] ring-1 ring-[#582C83]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 6. Suggestions and Improvements */}
        <div className="space-y-2.5 pb-6 border-b border-slate-100">
          <label className="block text-sm font-bold text-slate-900">
            6. What improvements would you like to see in VetriVazhi?
          </label>
          <textarea
            rows={4}
            value={suggestions}
            onChange={e => setSuggestions(e.target.value)}
            placeholder="Share ideas on new exams, regional schemes, eligibility accuracy, or features you wish to see..."
            className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] bg-slate-50/40"
          />
        </div>

        {/* 7. Problems or Issues */}
        <div className="space-y-3 pb-6 border-b border-slate-100">
          <label className="block text-sm font-bold text-slate-900">
            7. Did you face any problems while using VetriVazhi?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PROBLEM_OPTIONS.map(prob => {
              const checked = reportedProblems.includes(prob);
              return (
                <button
                  key={prob}
                  type="button"
                  onClick={() => toggleProblem(prob)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left text-xs font-medium transition-all ${
                    checked
                      ? prob === 'No Problems'
                        ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-semibold'
                        : 'border-rose-500 bg-rose-50 text-rose-950 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? prob === 'No Problems'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-rose-600 border-rose-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span>{prob}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-1">
            <textarea
              rows={3}
              value={problemDescription}
              onChange={e => setProblemDescription(e.target.value)}
              placeholder={
                hasReportedIssue
                  ? 'Please describe the issue (page name, broken link, or what went wrong)...'
                  : 'Optional: describe any bug, broken link, or mismatch you noticed...'
              }
              className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#582C83] focus:border-[#582C83] bg-slate-50/40"
            />
          </div>
        </div>

        {/* 8. Recommendation */}
        <div className="space-y-2.5 pb-6 border-b border-slate-100">
          <label className="block text-sm font-bold text-slate-900">
            8. Would you recommend VetriVazhi to your friends?
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(['Definitely', 'Maybe', 'No'] as const).map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => setRecommendation(opt)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  recommendation === opt
                    ? 'border-[#582C83] bg-purple-50 text-[#582C83] ring-1 ring-[#582C83]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* 9. Optional Contact Permission & Privacy Guarantee */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={contactPermission}
              onChange={e => setContactPermission(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#582C83] focus:ring-[#582C83]"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Optional Contact Permission:</strong> You may contact me regarding my feedback or reported issue. VetriVazhi never shares your contact details with third parties.
            </span>
          </label>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 pl-6">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              Your public identity is never displayed. Protected under our{' '}
              <Link to="/privacy" className="underline font-semibold">
                Privacy Policy
              </Link>
              .
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-white bg-[#582C83] hover:bg-purple-900 disabled:bg-slate-400 transition-colors shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Submitting Feedback...' : 'Submit Feedback'}</span>
          </button>
        </div>
      </form>

      {/* Previous Submissions by Authenticated User */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Your Feedback History</h2>
            <p className="text-[11px] text-slate-500">Private view of feedback you have submitted to the VetriVazhi team</p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded">
            {myHistory.length}
          </span>
        </div>

        {loadingHistory ? (
          <p className="text-xs text-slate-500 py-4 text-center">Loading your submissions...</p>
        ) : myHistory.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">You haven&apos;t submitted feedback yet.</p>
        ) : (
          <div className="space-y-3">
            {myHistory.map(item => (
              <div key={item._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700">{item.referenceCode}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                      {item.rating}/5 ★
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        item.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'reviewed' || item.status === 'in_review'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                {(item.suggestions || item.message) && (
                  <p className="text-slate-700">{item.suggestions || item.message}</p>
                )}
                {item.adminResponse && (
                  <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-100 text-purple-950">
                    <strong className="font-semibold">Team Response:</strong> {item.adminResponse}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackPage;
