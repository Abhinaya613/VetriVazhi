import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, UserCheck, FileText, ArrowLeft } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#582C83] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to VetriVazhi</span>
      </Link>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#582C83] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy & Citizen Data Protection</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              How VetriVazhi collects, protects, and uses your account, profile, and feedback data.
            </p>
          </div>
        </div>

        <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#582C83]" />
              <span>1. Information We Collect & Purpose</span>
            </h2>
            <p>
              VetriVazhi collects only the account, profile, and eligibility fields required to match you accurately with verified government exams, scholarships, welfare schemes, internships, and entrepreneurship grants:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600 pl-2">
              <li>Identity & Contact: Full Name, Email Address, and Mobile Number (collected with consent for account verification and critical deadline alerts when enabled).</li>
              <li>Eligibility & Domicile: Date of Birth / Age, State, District, Education Level, Course, Community Category, Family Income Range, and Optional Disability Status.</li>
              <li>Preferences & Feedback: Selected Opportunity Categories, Exam Subscriptions, Saved Bookmarks, Application Tracker states, and voluntary Platform Feedback responses.</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span>2. Security & Zero Third-Party Sharing</span>
            </h2>
            <p>
              Passwords are hashed using industry-standard bcrypt cryptography and are never stored in plain text or exposed in APIs or administrative exports. Authenticated sessions use secure HttpOnly cookies and signed JWT tokens. We never sell, rent, or share citizen contact details or personal records with third-party marketers or private agencies.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>3. Engagement Metrics & Feedback Privacy</span>
            </h2>
            <p>
              VetriVazhi monitors non-sensitive platform engagement (login timestamps, active usage days, bookmark counts, and feedback volume) strictly to measure platform reliability and improve public opportunity discovery. Your feedback responses are visible only to authorized VetriVazhi administrators and are never published with your personal details.
            </p>
          </section>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>Questions? Use the Feedback page after signing in.</span>
          <Link to="/terms" className="font-semibold text-[#582C83] hover:underline">
            View Terms of Use →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;
