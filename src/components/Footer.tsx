import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { Logo } from './Logo';

export const Footer: React.FC = () => {
  const { t, language } = useLanguage();

  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Info & Official Logo */}
          <div className="md:col-span-1 space-y-3">
            <div className="bg-white/10 p-2.5 rounded-xl inline-block border border-white/10">
              <Logo variant="compact" size="md" lang={language} className="[&_span]:text-white" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              • {t('tagline')} • {t('taglineSubtitle')}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'அங்கீகரிக்கப்பட்ட குடிமக்கள் வாய்ப்பு கண்டறியும் தளம்' : 'Independent Citizen Discovery Initiative'}</span>
            </div>
          </div>

          {/* Opportunity Categories */}
          <div>
            <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-3">
              {language === 'ta' ? 'பிரிவுகள்' : 'Categories'}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/entrepreneurship" className="hover:text-white transition-colors">
                  {t('cat_entrepreneurship')}
                </Link>
              </li>
              <li>
                <Link to="/scholarships" className="hover:text-white transition-colors">
                  {t('cat_scholarships')}
                </Link>
              </li>
              <li>
                <Link to="/schemes" className="hover:text-white transition-colors">
                  {t('cat_schemes')}
                </Link>
              </li>
              <li>
                <Link to="/exams" className="hover:text-white transition-colors">
                  {t('cat_exams')}
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-white transition-colors">
                  {t('cat_jobs')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Access */}
          <div>
            <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-3">
              {language === 'ta' ? 'தளம்' : 'Platform'}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/opportunities" className="hover:text-white transition-colors">
                  {t('nav_explore')}
                </Link>
              </li>
              <li>
                <Link to="/international-scholarships" className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
                  {language === 'ta' ? 'வெளிநாட்டு கல்வி உதவித்தொகை' : 'International Scholarships'}
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition-colors">
                  {t('nav_profile')}
                </Link>
              </li>
              <li>
                <Link to="/tracker" className="hover:text-white transition-colors">
                  {language === 'ta' ? 'விண்ணப்ப டிராக்கர்' : 'Application Tracker'}
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-white transition-colors">
                  {t('nav_saved')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  {t('nav_login')}
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-white transition-colors">
                  {language === 'ta' ? 'கருத்துப் படிவம்' : 'Share Your Feedback'}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  {t('nav_admin')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Portals Directory */}
          <div>
            <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-3">
              {language === 'ta' ? 'அரசு இணையதளங்கள்' : 'Official Portals'}
            </h4>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://dst.gov.in/national-initiative-developing-and-harnessing-innovations-nidhi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>NIDHI (DST Portal)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://msmeonline.tn.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>IC & DIC (Tamil Nadu MSME)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://startuptn.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>StartupTN Portal</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://scholarships.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>National Scholarship Portal</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.chevening.org/scholarship/india/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>Chevening (UK Government)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.usief.org.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>USIEF (Fulbright India)</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.myscheme.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>MyScheme India</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer Notice */}
        <div className="pt-6 border-t border-slate-800 text-[11px] text-slate-500 leading-relaxed space-y-2">
          <p>
            <strong>{language === 'ta' ? 'சட்டப்பூர்வ அறிவிப்பு:' : 'Legal & Authority Disclaimer:'}</strong>{' '}
            {t('disclaimer_text')}
          </p>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2">
            <p>© {new Date().getFullYear()} Vetrivazhi • {t('tagline')}.</p>
            <div className="flex flex-wrap items-center gap-4 text-slate-400">
              <Link to="/privacy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-white transition-colors">
                Terms of Use
              </Link>
              <span className="font-mono tabular-nums text-slate-500">Bilingual Engine (English & தமிழ்)</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
