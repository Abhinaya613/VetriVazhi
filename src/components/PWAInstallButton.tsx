import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../context/LanguageContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { language } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running in standalone app mode, hide
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#582C83] hover:bg-[#47226c] text-white text-xs font-semibold shadow-xs transition-colors"
        title={language === 'ta' ? 'செயலியை நிறுவவும்' : 'Install VetriVazhi app on your device'}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{language === 'ta' ? 'செயலியை நிறுவு' : 'Install App'}</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          title="Install on iPhone / iPad"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#582C83]" />
          <span>{language === 'ta' ? 'iOS செயலி' : 'Install on iOS'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {language === 'ta' ? 'iPhone / iPad இல் நிறுவுதல்' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs text-slate-600 space-y-2">
                <p>
                  1. Safari உலாவியில் <strong>பகிர் (Share)</strong> பொத்தானைத் தொடவும்.<br />
                  <span className="text-[11px] text-slate-400">1. Tap the Share button in the Safari toolbar.</span>
                </p>
                <p>
                  2. கீழே உருட்டி <strong>'முகப்புத் திரையில் சேர்' (Add to Home Screen)</strong> என்பதைத் தேர்ந்தெடுக்கவும்.<br />
                  <span className="text-[11px] text-slate-400">2. Scroll down and tap 'Add to Home Screen'.</span>
                </p>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800"
              >
                {language === 'ta' ? 'சரி' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
