import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  ArrowRight, 
  Target, 
  Sparkles, 
  ShieldCheck, 
  FileText,
  Briefcase,
  GraduationCap
} from 'lucide-react';
import { Opportunity, UserProfile } from '../types/index';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { resolveEffectiveQualification } from '../utils/qualificationHelper';

export interface OpportunityGapAnalyzerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetOpportunity?: Opportunity | null;
  careerGoal?: string;
}

export const OpportunityGapAnalyzerModal: React.FC<OpportunityGapAnalyzerModalProps> = ({
  isOpen,
  onClose,
  targetOpportunity,
  careerGoal
}) => {
  const { user } = useAuth();
  const { language } = useLanguage();

  const [selectedGoal, setSelectedGoal] = useState<string>(
    careerGoal || targetOpportunity?.title || 'Civil Services & Public Administration'
  );

  if (!isOpen) return null;

  // Analysis logic comparing user profile against known criteria
  const satisfied: string[] = [];
  const missing: string[] = [];
  const needsVerification: string[] = [];
  const nextSteps: { title: string; action: string; portal?: string }[] = [];

  const qual = resolveEffectiveQualification(user);
  const userEdu = qual.effectiveEducationLevel || 'Undergraduate';
  const userEduLabel = qual.displayLabel;
  const userAge = user?.age || 21;
  const userState = user?.state || 'Tamil Nadu';

  if (targetOpportunity) {
    // 1. Specific opportunity gap analysis
    // Education Check
    if (targetOpportunity.education && targetOpportunity.education.length > 0) {
      const eduLow = userEdu.toLowerCase();
      const isHSC = eduLow === 'hsc' || eduLow.includes('12th');
      const isDegreeReq = targetOpportunity.education.some(e =>
        /undergraduate|degree|bachelor|postgraduate|master|phd|doctorate|graduate/i.test(e)
      );
      const allowsSchool = targetOpportunity.education.some(e =>
        /school|10th|12th|10\+2|sslc|hsc|matric|higher secondary|intermediate/i.test(e)
      );
      const eduMatch =
        targetOpportunity.education.includes('All') ||
        (!(qual.isDowngradedTo12th && isDegreeReq && !allowsSchool) &&
          targetOpportunity.education.some(e => {
            const el = e.toLowerCase();
            return (
              el === eduLow ||
              eduLow.includes(el) ||
              (isHSC && /12th|hsc|10\+2|higher secondary|intermediate|school|10th|sslc/i.test(el))
            );
          }));
      if (eduMatch) {
        satisfied.push(`Highest completed qualification (${userEduLabel}) matches required qualification (${targetOpportunity.education.join(', ')}).`);
      } else if (qual.isDowngradedTo12th && isDegreeReq && !allowsSchool) {
        missing.push(
          `Requires ${targetOpportunity.education.join(', ')} (completed degree). Since Degree Certificate Obtained is No while pursuing ${user?.educationLevel}, your highest completed qualification is 12th Standard (HSC).`
        );
        nextSteps.push({
          title: 'Complete Your Degree Certificate',
          action: 'Update "Degree Certificate Obtained?" to Yes in your profile once your degree certificate is awarded, or explore 12th-pass exams in the meantime.'
        });
      } else {
        missing.push(`Required education level: ${targetOpportunity.education.join(', ')}. Highest completed qualification: ${userEduLabel}.`);
        nextSteps.push({
          title: 'Educational Qualification Gap',
          action: `Verify if equivalent degrees or lateral entry diplomas are permitted in the official notification.`
        });
      }
    } else {
      satisfied.push('Open qualification entry or general eligibility criteria.');
    }

    // Age Check
    const minAge = targetOpportunity.ageMin ?? 18;
    const maxAge = targetOpportunity.ageMax ?? 40;
    if (userAge >= minAge && userAge <= maxAge) {
      satisfied.push(`Candidate age (${userAge} yrs) falls inside the standard bracket of ${minAge} to ${maxAge} years.`);
    } else {
      missing.push(`Candidate age (${userAge} yrs) is outside the typical bracket of ${minAge}-${maxAge} years without relaxation.`);
      nextSteps.push({
        title: 'Check Age Relaxation Norms',
        action: 'Review social category age relaxation rules (OBC: +3 yrs, SC/ST: +5 yrs, PwD: +10 yrs) in the official bulletin.'
      });
    }

    // State / Domicile Check
    if (targetOpportunity.state === 'All India' || targetOpportunity.state === 'All') {
      satisfied.push('Citizen jurisdiction is All India (open nationwide).');
    } else if (targetOpportunity.state.toLowerCase() === userState.toLowerCase()) {
      satisfied.push(`State of domicile matches conducting state: ${targetOpportunity.state}.`);
    } else {
      missing.push(`Notification is geographically specific to ${targetOpportunity.state}. Your registered state is ${userState}.`);
      nextSteps.push({
        title: 'Domicile / Nativity Certification',
        action: `Confirm whether non-domicile candidates or All-India quota seats are available for this opportunity.`
      });
    }

    // Documents to verify
    if (targetOpportunity.requiredDocuments && targetOpportunity.requiredDocuments.length > 0) {
      needsVerification.push(`Confirm readiness of required documents: ${targetOpportunity.requiredDocuments.slice(0, 3).join(', ')}.`);
      nextSteps.push({
        title: 'Prepare Mandatory Documents',
        action: `Organize self-attested copies of ${targetOpportunity.requiredDocuments[0]} and verify validity dates before applying.`
      });
    } else {
      needsVerification.push('Verify community certificate, nativity certificate, and latest annual income certificate.');
    }

    needsVerification.push('Check conducting authority cutoff dates and exact fee concession criteria.');
  } else {
    // 2. Goal-based general gap analysis
    satisfied.push(`Highest completed qualification: ${userEduLabel}${qual.isDowngradedTo12th ? ` (Pursuing ${user?.educationLevel})` : user?.course ? ` (${user.course})` : ''}.`);
    satisfied.push(`Domicile state confirmed: ${userState}.`);

    if (selectedGoal.toLowerCase().includes('civil') || selectedGoal.toLowerCase().includes('ias') || selectedGoal.toLowerCase().includes('tnpsc')) {
      if (userEdu === 'School' || userEdu === 'HSC' || userEdu === 'SSLC' || qual.isDowngradedTo12th) {
        missing.push(
          qual.isDowngradedTo12th
            ? 'Graduate-level Civil Services examinations (UPSC / TNPSC Group 1) require a completed Bachelor’s Degree certificate.'
            : 'Civil Services examinations (UPSC / TNPSC Group 1) require a recognized Bachelor’s Degree.'
        );
        nextSteps.push({
          title: qual.isDowngradedTo12th ? 'Complete Degree Certificate' : 'Enroll in Degree Program',
          action: qual.isDowngradedTo12th
            ? 'Prepare for 12th-level exams (such as TNPSC Group IV / SSC CHSL) now and update Degree Certificate Obtained to Yes upon graduation.'
            : 'Complete an accredited undergraduate degree while preparing foundational General Studies.'
        });
      } else {
        satisfied.push('Undergraduate qualification satisfied for Combined Civil Services exams.');
      }
      needsVerification.push('Verify regional language qualification (Tamil paper / compulsory regional language rules).');
      needsVerification.push('Check current year attempt count limits based on reservation norms.');
      nextSteps.push({
        title: 'General Studies Foundation',
        action: 'Download previous 5 years official prelims question papers and NCERT foundation curriculum.'
      });
    } else if (selectedGoal.toLowerCase().includes('startup') || selectedGoal.toLowerCase().includes('entrepreneur') || selectedGoal.toLowerCase().includes('msme')) {
      needsVerification.push('Determine whether Udyam MSME Registration or Startup India DPIIT recognition is required.');
      needsVerification.push('Verify promoter margin contribution (usually 5% to 10% for schemes like NEEDS / PMEGP).');
      nextSteps.push({
        title: 'Draft Project Report (DPR)',
        action: 'Prepare a Detailed Project Report including machine quotations, working capital, and break-even projection.'
      });
      nextSteps.push({
        title: 'Consult District Industries Centre (DIC)',
        action: 'Visit your local DIC or TIIC branch to verify pre-sanction EDP training requirements.'
      });
    } else {
      needsVerification.push('Check official syllabus and minimum cutoff marks for candidate evaluation.');
      nextSteps.push({
        title: 'Verify Notification Guidelines',
        action: 'Consult the conducting authority portal for updated eligibility guidelines and circular dates.'
      });
    }
  }

  const satisfiedCount = satisfied.length;
  const missingCount = missing.length;
  const verifyCount = needsVerification.length;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#582C83] flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
                <span>{language === 'ta' ? 'வாய்ப்பு இடைவெளி பகுப்பாய்வி' : 'Opportunity Gap Analyzer'}</span>
                <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                  Feature 1
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                {targetOpportunity ? targetOpportunity.title : `Goal: ${selectedGoal}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Progress / Readiness Summary Banner */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl p-4 border border-purple-100 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <span className="text-[11px] font-bold text-purple-900 uppercase tracking-wider">
                {language === 'ta' ? 'தகுதி இடைவெளி கண்ணோட்டம்' : 'Readiness Assessment'}
              </span>
              <p className="text-xs text-slate-700">
                {missingCount === 0
                  ? (language === 'ta' ? 'அடிப்படை நிபந்தனைகள் பூர்த்தி செய்யப்பட்டுள்ளன. கூடுதல் ஆவணங்களைச் சரிபார்க்கவும்.' : 'Known primary prerequisites are satisfied. Verify specific certificates before applying.')
                  : (language === 'ta' ? `${missingCount} தேவைகள் பூர்த்தி செய்யப்பட வேண்டும்.` : `${missingCount} confirmed requirement(s) need attention.`)}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-center">
                <span className="block font-mono text-base font-bold text-emerald-700">{satisfiedCount}</span>
                <span className="text-[10px] text-slate-500">Satisfied</span>
              </div>
              <div className="text-center">
                <span className="block font-mono text-base font-bold text-rose-700">{missingCount}</span>
                <span className="text-[10px] text-slate-500">Missing</span>
              </div>
              <div className="text-center">
                <span className="block font-mono text-base font-bold text-blue-700">{verifyCount}</span>
                <span className="text-[10px] text-slate-500">Verify</span>
              </div>
            </div>
          </div>

          {/* 1. Requirements Already Satisfied */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 uppercase tracking-wide">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{language === 'ta' ? 'பூர்த்தி செய்யப்பட்ட தேவைகள்' : 'Requirements Already Satisfied'}</span>
            </h3>
            <div className="space-y-1.5">
              {satisfied.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Requirements Still Missing */}
          {missing.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-rose-900 flex items-center gap-1.5 uppercase tracking-wide">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{language === 'ta' ? 'நிலுவையில் உள்ள தேவைகள் (இடைவெளிகள்)' : 'Requirements Still Missing'}</span>
              </h3>
              <div className="space-y-1.5">
                {missing.map((item, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-950 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Requirements That Need Verification */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-blue-900 flex items-center gap-1.5 uppercase tracking-wide">
              <HelpCircle className="w-4 h-4 text-blue-600" />
              <span>{language === 'ta' ? 'சரிபார்க்க வேண்டிய நிபந்தனைகள்' : 'Requirements That Need Official Verification'}</span>
            </h3>
            <div className="space-y-1.5">
              {needsVerification.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Practical Next Steps to Address Each Gap */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide">
              <ArrowRight className="w-4 h-4 text-purple-600" />
              <span>{language === 'ta' ? 'இடைவெளிகளை சரிசெய்ய நடைமுறை படிகள்' : 'Practical Next Steps to Address Each Gap'}</span>
            </h3>
            <div className="space-y-2">
              {nextSteps.map((step, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                  <p className="font-bold text-slate-900">{step.title}</p>
                  <p className="text-slate-600 leading-relaxed">{step.action}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Statutory Advisory Disclaimer */}
          <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Important Guidance: </strong>
              VetriVazhi Gap Analysis is an educational preparation tool based on published circular criteria. Fulfilling suggested steps does not guarantee selection, loan sanction, or government benefit approval. Final decisions are solely at the discretion of the conducting official department.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
          >
            {language === 'ta' ? 'மூடுக' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
