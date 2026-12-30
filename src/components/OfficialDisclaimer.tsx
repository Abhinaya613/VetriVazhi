import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface OfficialDisclaimerProps {
  compact?: boolean;
}

export const OfficialDisclaimer: React.FC<OfficialDisclaimerProps> = ({ compact = false }) => {
  const { t, language } = useLanguage();

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50/80 border border-amber-200/80 px-3 py-2 rounded-lg">
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
        <span>
          <strong>{language === 'ta' ? 'அதிகாரப்பூர்வ அறிவிப்பு:' : 'Official Authority Notice:'}</strong>{' '}
          {t('disclaimer_compact')}
        </span>
      </div>
    );
  }

  return (
    <div className="bg-amber-50/60 border border-amber-200/90 rounded-xl p-4 text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-amber-100/80 text-amber-800 rounded-lg shrink-0 mt-0.5 sm:mt-0">
          <AlertCircle className="w-4 h-4" />
        </div>
        <div className="space-y-0.5">
          <p className="font-semibold text-amber-950">{t('disclaimer_title')}</p>
          <p className="text-amber-800 leading-relaxed">
            {t('disclaimer_text')}
          </p>
        </div>
      </div>
    </div>
  );
};
