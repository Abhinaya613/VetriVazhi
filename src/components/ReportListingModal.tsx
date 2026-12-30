import React, { useState } from 'react';
import { X, AlertTriangle, ShieldAlert, CheckCircle2, Send, ExternalLink } from 'lucide-react';
import { Opportunity } from '../types/index';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

interface ReportListingModalProps {
  opportunity: Opportunity;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportListingModal: React.FC<ReportListingModalProps> = ({
  opportunity,
  isOpen,
  onClose
}) => {
  const { language } = useLanguage();
  const [reason, setReason] = useState<string>('Broken Official Link');
  const [details, setDetails] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) {
      setError('Please provide specific details about the issue.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await api.feedback.reportListing({
        opportunityId: opportunity._id,
        reason,
        details: details.trim()
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-rose-900 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-rose-300 font-semibold uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" />
              <span>{language === 'ta' ? 'மோசடி தடுப்பு & தகவல் பிழை புகார்' : 'Scam Protection & Inaccuracy Report'}</span>
            </div>
            <h2 id="report-modal-title" className="text-base font-bold text-white line-clamp-1">
              {opportunity.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg text-rose-300 hover:text-white hover:bg-rose-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">
                {language === 'ta' ? 'புகார் பெறப்பட்டது' : 'Report Received'}
              </h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                {language === 'ta'
                  ? 'தங்கள் எச்சரிக்கைக்கு நன்றி. எங்கள் சரிபார்ப்புக் குழு இந்த வாய்ப்பை உடனடியாக ஆய்வு செய்து தேவையான திருத்தங்களை மேற்கொள்ளும்.'
                  : 'Thank you for protecting fellow citizens. Our verification team will review this official notice and update or archive the listing promptly.'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors"
            >
              {language === 'ta' ? 'மூடுக' : 'Close'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                {language === 'ta'
                  ? 'வெற்றிவழி அதிகாரப்பூர்வ அரசு வலைத்தளங்களுடன் மட்டுமே தகவல்களை இணைக்கிறது. கட்டணம் கேட்கும் போலி வலைத்தளங்களை உடனடியாக புகாரளிக்கவும்.'
                  : 'VetriVazhi strictly redirects to authentic government portals. We never charge for notifications, applications, or grant selection. Report any suspicious third-party claims or broken links.'}
              </p>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                {language === 'ta' ? 'புகாரின் வகை' : 'Reason for Report'}
              </label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500 font-medium text-slate-800"
              >
                <option value="Broken Official Link">Broken / 404 Official URL</option>
                <option value="Expired Listing">Opportunity Already Expired / Closed</option>
                <option value="Misleading Information">Misleading or Inaccurate Guidelines</option>
                <option value="Fake/Scam Attempt">Suspicious / Third-party Scam Attempt</option>
                <option value="Outdated Fee or Deadline">Outdated Fee, Qualification or Deadline</option>
                <option value="Other">Other Issues</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                {language === 'ta' ? 'விளக்கம் & சரியான அதிகாரப்பூர்வ தகவல்' : 'Details / What needs correction'}
              </label>
              <textarea
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={3}
                placeholder={
                  language === 'ta'
                    ? 'எ.கா. கடைசி தேதி முடிந்துவிட்டது அல்லது அறிவிப்பு இணைப்பு செயல்படவில்லை...'
                    : 'e.g. Official notification link is broken, or last date changed in latest corrigendum...'
                }
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500 text-slate-800 resize-none leading-relaxed"
                required
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-xl transition-colors"
              >
                {language === 'ta' ? 'ரத்து' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : language === 'ta' ? 'புகாரை அனுப்பு' : 'Submit Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
