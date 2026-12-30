import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileText,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  ArrowRight,
  BookmarkPlus
} from 'lucide-react';
import { Opportunity, EligibilityCheckResult } from '../types/index';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';
import { sanitizeOfficialUrl } from '../utils/safeLinks';
import { resolveEffectiveQualification } from '../utils/qualificationHelper';

interface EligibilityModalProps {
  opportunity: Opportunity;
  isOpen: boolean;
  onClose: () => void;
  onTrackAdded?: () => void;
}

export const EligibilityModal: React.FC<EligibilityModalProps> = ({
  opportunity,
  isOpen,
  onClose,
  onTrackAdded
}) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [loading, setLoading] = useState<boolean>(true);
  const [result, setResult] = useState<EligibilityCheckResult | null>(null);
  const [tracking, setTracking] = useState<boolean>(false);
  const [trackedSuccess, setTrackedSuccess] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setTrackedSuccess(false);
      return;
    }

    const checkEligibility = async () => {
      try {
        setLoading(true);
        if (opportunity.isTNWelfareScheme || opportunity.schemeId) {
          const welfareRes = await api.welfareSchemes.checkEligibility(opportunity._id);
          if (welfareRes?.success && welfareRes.evaluation) {
            const ev = welfareRes.evaluation;
            setResult({
              status: ev.status,
              strictStatus:
                ev.status === 'Eligible'
                  ? 'Eligible'
                  : ev.status === 'Not Eligible'
                  ? 'Not Eligible'
                  : 'Possibly Eligible',
              reason: ev.reason,
              score: ev.score ?? 50,
              criteriaSatisfied: ev.matchedCriteria || [],
              criteriaNotSatisfied: ev.unmetCriteria || [],
              needsConfirmation: ev.needsConfirmation || [],
              missingFields: ev.missingFields || [],
              documentsRequired: opportunity.requiredDocuments || [
                'Aadhaar Card',
                'Community / Income / Domicile Certificate'
              ],
              officialSourceName: opportunity.officialSourceName,
              officialSourceUrl: opportunity.officialSourceUrl,
              officialDetailsUrl: opportunity.officialDetailsUrl || opportunity.officialSourceUrl,
              officialApplicationUrl: opportunity.officialApplicationUrl || opportunity.officialSourceUrl,
              lastVerified: opportunity.lastVerified,
              sourceLastChecked: opportunity.sourceLastChecked,
              isDeadlineVerified: opportunity.isDeadlineVerified,
              disclaimer:
                opportunity.verificationNotes ||
                'Strict rule-based Tamil Nadu Welfare Scheme eligibility evaluation grounded in official department rules.'
            });
            return;
          }
        }
        if (user) {
          const res = await api.opportunities.checkEligibility(opportunity._id);
          if (res.success && res.result) {
            setResult(res.result);
            return;
          }
        }

        // Fallback calculation for guests or offline
        const satisfied: string[] = [];
        const notSatisfied: string[] = [];
        const confirmation: string[] = [];
        const missing: string[] = [];

        if (opportunity.state === 'All India') {
          satisfied.push('Open to citizens nationwide (All India)');
        } else if (user?.state && opportunity.state.toLowerCase() === user.state.toLowerCase()) {
          satisfied.push(`State of residence matches: ${opportunity.state}`);
        } else if (!user?.state) {
          missing.push('State of residence');
          confirmation.push(`Opportunity specifies: ${opportunity.state}`);
        } else {
          notSatisfied.push(`Targeted to ${opportunity.state} residents.`);
        }

        if (opportunity.education && opportunity.education.length > 0) {
          const qual = resolveEffectiveQualification(user);
          const isBroad = opportunity.education.some(e =>
            ['all', 'other', 'general', 'open'].includes(e.toLowerCase())
          );
          if (isBroad) {
            satisfied.push('Open qualification eligibility');
          } else if (qual.effectiveEducationLevel) {
            const isDegreeRequired = opportunity.education.some(e =>
              /undergraduate|degree|bachelor|postgraduate|master|phd|doctorate|graduate/i.test(e)
            );
            const allowsSchool = opportunity.education.some(e =>
              /school|10th|12th|10\+2|sslc|hsc|matric|higher secondary|intermediate/i.test(e)
            );
            if (qual.isDowngradedTo12th && isDegreeRequired && !allowsSchool) {
              notSatisfied.push(
                `Mandatory educational qualification not met: Requires ${opportunity.education.join(', ')} (completed degree). Since Degree Certificate Obtained is No while pursuing ${user?.educationLevel}, your highest completed qualification is 12th Standard (HSC).`
              );
            } else {
              satisfied.push(`Highest completed qualification: ${qual.displayLabel}`);
            }
          } else {
            missing.push('Education level');
            confirmation.push(`Required: ${opportunity.education.join(', ')}`);
          }
        } else {
          satisfied.push('General qualification eligibility');
        }

        confirmation.push('Verify exact minimum marks, degree certificate and cutoff dates.');

        const score = notSatisfied.length > 0 ? 15 : missing.length > 0 ? 60 : 95;
        const strictStatus: 'Eligible' | 'Possibly Eligible' | 'Not Eligible' | 'Unable to Verify' =
          notSatisfied.length > 0
            ? 'Not Eligible'
            : missing.length > 0
            ? 'Possibly Eligible'
            : 'Eligible';

        setResult({
          status: strictStatus,
          strictStatus,
          reason:
            notSatisfied.length > 0
              ? notSatisfied[0]
              : missing.length > 0
              ? `Requires confirmation of ${missing.join(', ')} from official circular.`
              : 'All mandatory qualification and domicile criteria verified.',
          score,
          criteriaSatisfied: satisfied,
          criteriaNotSatisfied: notSatisfied,
          needsConfirmation: confirmation,
          missingFields: missing,
          documentsRequired: opportunity.requiredDocuments || ['Identity Proof', 'Educational certificates', 'Bank passbook'],
          officialSourceName: opportunity.officialSourceName,
          officialSourceUrl: opportunity.officialSourceUrl,
          officialDetailsUrl: opportunity.officialDetailsUrl || opportunity.officialSourceUrl,
          officialApplicationUrl: opportunity.officialApplicationUrl || opportunity.officialSourceUrl,
          lastVerified: opportunity.lastVerified,
          sourceLastChecked: opportunity.sourceLastChecked,
          isDeadlineVerified: opportunity.isDeadlineVerified,
          disclaimer: 'Strict rule-based eligibility verification grounded in official circular guidelines.'
        });
      } catch (err) {
        console.error('Failed to run eligibility check:', err);
      } finally {
        setLoading(false);
      }
    };

    checkEligibility();
  }, [isOpen, opportunity, user]);

  if (!isOpen) return null;

  const handleTrackApplication = async () => {
    if (!user) {
      window.location.href = '/login';
      return;
    }
    try {
      setTracking(true);
      await api.applications.track({
        opportunityId: opportunity._id,
        status: 'Planning to Apply',
        stageName: 'Eligibility checked - Planning application',
        notes: `Checked eligibility on ${new Date().toLocaleDateString()}. Status: ${result?.status || 'Planning'}.`
      });
      setTrackedSuccess(true);
      onTrackAdded?.();
    } catch (err) {
      console.error('Failed to track application:', err);
    } finally {
      setTracking(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'eligible' || s === 'likely eligible') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{language === 'ta' ? 'தகுதியுடையவர்' : 'Eligible'}</span>
        </span>
      );
    }
    if (s === 'more information required') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-900 border border-sky-300">
          <HelpCircle className="w-4 h-4 text-sky-600" />
          <span>{language === 'ta' ? 'கூடுதல் தகவல் தேவை' : 'More Information Required'}</span>
        </span>
      );
    }
    if (s === 'application not open') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-900 border border-orange-300">
          <AlertTriangle className="w-4 h-4 text-orange-600" />
          <span>{language === 'ta' ? 'விண்ணப்பம் திறக்கப்படவில்லை' : 'Application Not Open'}</span>
        </span>
      );
    }
    if (s === 'possibly eligible' || s === 'potentially eligible') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
          <HelpCircle className="w-4 h-4 text-amber-600" />
          <span>{status}</span>
        </span>
      );
    }
    if (s === 'unable to verify') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          <span>{language === 'ta' ? 'சரிபார்க்க முடியவில்லை' : 'Unable to Verify'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
        <AlertCircle className="w-4 h-4 text-rose-600" />
        <span>{language === 'ta' ? 'தகுதியற்றவர்' : 'Not Eligible'}</span>
      </span>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eligibility-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>{language === 'ta' ? 'அறிவார்ந்த தகுதி சரிபார்ப்பு' : 'Smart Eligibility Checker'}</span>
            </div>
            <h2 id="eligibility-modal-title" className="text-base sm:text-lg font-bold text-white line-clamp-1">
              {opportunity.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-slate-600 font-medium">
                {language === 'ta' ? 'சுயவிவரம் மற்றும் அதிகாரப்பூர்வ விதிகள் ஒப்பிடப்படுகின்றன...' : 'Comparing your profile against published criteria...'}
              </p>
            </div>
          ) : result ? (
            <>
              {/* Status & Match Banner */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">
                    {language === 'ta' ? 'தகுதி மதிப்பீடு' : 'Eligibility Assessment'}
                  </p>
                  <div>{getStatusBadge(result.status)}</div>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs text-slate-500 block">
                    {language === 'ta' ? 'பொருத்த அளவு' : 'Match Score'}
                  </span>
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {result.score}%
                  </span>
                </div>
              </div>

              {/* Criteria Satisfied */}
              {result.criteriaSatisfied.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{language === 'ta' ? 'பூர்த்தியான தகுதிகள்' : 'Criteria Satisfied'} ({result.criteriaSatisfied.length})</span>
                  </h3>
                  <div className="space-y-1.5 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                    {result.criteriaSatisfied.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-800">
                        <span className="text-emerald-600 font-bold shrink-0 mt-0.5">•</span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Criteria Not Satisfied */}
              {result.criteriaNotSatisfied.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-rose-800 uppercase tracking-wide flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{language === 'ta' ? 'பொருந்தாத நிபந்தனைகள்' : 'Criteria Not Satisfied'} ({result.criteriaNotSatisfied.length})</span>
                  </h3>
                  <div className="space-y-1.5 bg-rose-50/60 p-3 rounded-xl border border-rose-100">
                    {result.criteriaNotSatisfied.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-rose-900 font-medium">
                        <span className="text-rose-600 font-bold shrink-0 mt-0.5">•</span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Information Requiring Confirmation */}
              {result.needsConfirmation.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-sky-800 uppercase tracking-wide flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{language === 'ta' ? 'உறுதிப்படுத்த வேண்டிய தகவல்கள்' : 'Requires Confirmation with Notification'}</span>
                  </h3>
                  <div className="space-y-1.5 bg-sky-50/60 p-3 rounded-xl border border-sky-100">
                    {result.needsConfirmation.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <span className="text-sky-600 font-bold shrink-0 mt-0.5">•</span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing Profile Fields */}
              {result.missingFields.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-amber-900 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>{language === 'ta' ? 'சுயவிவரத்தில் விடுபட்ட விவரங்கள்' : 'Missing Information in Your Profile'}</span>
                    </p>
                    <p className="text-amber-800">
                      {result.missingFields.join(', ')}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    className="shrink-0 px-3 py-1.5 bg-white text-amber-900 font-semibold rounded-lg border border-amber-300 hover:bg-amber-100 text-[11px] transition-colors"
                  >
                    {language === 'ta' ? 'சுயவிவரத்தை நிரப்புக' : 'Update Profile'}
                  </Link>
                </div>
              )}

              {/* Required Documents Checklist */}
              {result.documentsRequired.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>{language === 'ta' ? 'தேவைப்படும் அதிகாரப்பூர்வ ஆவணங்கள்' : 'Documents That May Be Required'}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {result.documentsRequired.map((doc, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 flex items-center gap-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0"></span>
                        <span className="truncate">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Statutory Disclaimer */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-500 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>{result.disclaimer}</p>
              </div>
            </>
          ) : null}
        </div>

        {/* Modal Footer / CTAs */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {trackedSuccess ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                <span>{language === 'ta' ? 'டிராக்கரில் சேர்க்கப்பட்டது' : 'Added to Tracker'}</span>
              </span>
            ) : (
              <button
                onClick={handleTrackApplication}
                disabled={tracking}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                <BookmarkPlus className="w-4 h-4 text-emerald-600" />
                <span>{tracking ? 'Saving...' : language === 'ta' ? 'விண்ணப்ப டிராக்கரில் சேர்' : 'Add to Application Tracker'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <a
              href={sanitizeOfficialUrl(opportunity.officialDetailsUrl || opportunity.officialSourceUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs"
            >
              <span>{language === 'ta' ? 'அதிகாரப்பூர்வ அறிவிப்பு' : 'Official Notification'}</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors"
            >
              {language === 'ta' ? 'மூடுக' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
