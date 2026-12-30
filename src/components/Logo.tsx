import React from 'react';

interface LogoProps {
  variant?: 'full' | 'compact' | 'icon' | 'image';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tagline?: string;
  className?: string;
  lang?: 'en' | 'ta';
}

const sizes = {
  sm: { emblem: 'h-7 w-7', word: 'text-base' },
  md: { emblem: 'h-9 w-9', word: 'text-xl' },
  lg: { emblem: 'h-12 w-12', word: 'text-2xl' },
  xl: { emblem: 'h-16 w-16', word: 'text-3xl' },
};

export const Logo: React.FC<LogoProps> = ({
  variant = 'compact',
  size = 'md',
  tagline,
  className = '',
  lang = 'en',
}) => {
  const label = lang === 'ta' ? 'வெற்றிவழி' : 'Vetrivazhi';
  const defaultTagline = lang === 'ta' ? 'வாய்ப்புகளுக்கான உங்கள் நுழைவாயில்' : 'Your Gateway to Opportunities';
  const dimensions = sizes[size];

  if (variant === 'icon' || variant === 'image') {
    return (
      <span className={`inline-flex items-center justify-center ${className}`}>
        <img src="/brand/vetrivazhi-emblem.png" alt="Vetrivazhi logo" className={`${dimensions.emblem} object-contain shrink-0`} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src="/brand/vetrivazhi-emblem.png" alt="" aria-hidden="true" className={`${dimensions.emblem} object-contain shrink-0`} />
      <span className="flex flex-col text-left">
        <span className={`${dimensions.word} font-extrabold tracking-tight text-[#432874] leading-tight`}>
          {label}
        </span>
        {variant === 'full' && (
          <span className="font-medium text-slate-500 tracking-normal text-[11px]">
            {tagline || defaultTagline}
          </span>
        )}
      </span>
    </span>
  );
};
