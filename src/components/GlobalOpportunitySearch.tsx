import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Mic, MicOff, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface GlobalOpportunitySearchProps {
  category?: string;
  placeholder?: string;
  value: string;
  onChange: (val: string) => void;
  onClear?: () => void;
  onSearch?: (term: string) => void;
}

export const GlobalOpportunitySearch: React.FC<GlobalOpportunitySearchProps> = ({
  category,
  placeholder,
  value,
  onChange,
  onClear,
  onSearch
}) => {
  const { language } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check Web Speech API availability for Voice-Based Opportunity Search
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      // Support English & Tamil speech recognition
      recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceNotice(
          language === 'ta'
            ? 'கேட்கிறது... தமிழில் அல்லது ஆங்கிலத்தில் பேசவும்'
            : 'Listening... Speak your query clearly (audio processed locally in browser)'
        );
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          onChange(transcript);
          onSearch?.(transcript);
          setVoiceNotice(
            language === 'ta'
              ? `கேட்கப்பட்டது: "${transcript}"`
              : `Heard: "${transcript}"`
          );
          setTimeout(() => setVoiceNotice(null), 3500);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error !== 'no-speech') {
          setVoiceNotice(
            language === 'ta'
              ? 'குரல் உள்ளீடு பிழை. தட்டச்சு செய்து தேடவும்.'
              : 'Voice recognition unavailable. Please type your query.'
          );
          setTimeout(() => setVoiceNotice(null), 3500);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
    };
  }, [language, onChange, onSearch]);

  const toggleVoiceSearch = () => {
    if (!recognitionRef.current) {
      alert(
        language === 'ta'
          ? 'உங்கள் உலாவியில் குரல் தேடல் ஆதரிக்கப்படவில்லை. தட்டச்சு செய்து தேடவும்.'
          : 'Voice search is not supported by your current browser. Please type your search query.'
      );
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceNotice(null);
    } else {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn('Speech recognition error:', err);
      }
    }
  };

  const defaultPlaceholder = placeholder || (
    language === 'ta'
      ? 'அரசு வேலைகள், தேர்வுகள், உதவித்தொகை, மானியங்கள் தேடுக (தமிழ்/English/Tanglish)...'
      : 'Search government jobs, exams, scholarships, loans & schemes (Tamil/English)...'
  );

  const quickPills = [
    { label: 'TNPSC Group 1 & 2', query: 'TNPSC' },
    { label: language === 'ta' ? 'அரசு வேலை' : 'Govt Jobs', query: 'Government Job' },
    { label: language === 'ta' ? 'பொறியியல் பட்டதாரிகள்' : 'B.Tech / Engineering', query: 'Engineering' },
    { label: language === 'ta' ? 'மகளிர் தொழில் மானியம்' : 'Women Business Loan', query: 'Women' },
    { label: language === 'ta' ? '12th முடித்தவர்களுக்கு' : 'After 12th', query: '12th' },
    { label: 'NEEDS & PMEGP', query: 'NEEDS' },
  ];

  return (
    <div className="bg-white border-b border-slate-200/90 shadow-2xs py-3 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-2">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onSearch?.(value);
              }
            }}
            placeholder={defaultPlaceholder}
            className="w-full pl-10 pr-24 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-xl outline-hidden focus:border-[#582C83] focus:ring-2 focus:ring-purple-100 transition-all"
          />

          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  onClear?.();
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Voice Search Button (Feature 12: Voice-Based Opportunity Search) */}
            <button
              type="button"
              onClick={toggleVoiceSearch}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-xs'
                  : 'text-slate-500 hover:text-[#582C83] hover:bg-purple-50'
              }`}
              title={isListening ? 'Stop listening' : 'Search with Voice (English / தமிழ்)'}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[10px] font-bold">Listening</span>
                </>
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {voiceNotice && (
          <div className="text-[11px] font-medium text-purple-900 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 animate-fadeIn">
            <Sparkles className="w-3 h-3 text-[#582C83] shrink-0" />
            <span>{voiceNotice}</span>
          </div>
        )}

        {/* Quick Suggestion Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] scrollbar-none">
          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px] shrink-0">
            {language === 'ta' ? 'பரிந்துரைகள்:' : 'Quick Searches:'}
          </span>
          {quickPills.map((pill, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onChange(pill.query);
                onSearch?.(pill.query);
              }}
              className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-purple-50 hover:text-[#582C83] hover:border-purple-200 text-slate-600 border border-slate-200 whitespace-nowrap transition-colors"
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
