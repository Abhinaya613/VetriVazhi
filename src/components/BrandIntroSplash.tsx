import React, { useEffect, useState } from 'react';

export const BrandIntroSplash: React.FC = () => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 2600);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div className="brand-intro-splash" role="status" aria-label="Vetrivazhi loading">
      <div className="brand-intro-content">
        <div className="brand-intro-emblem" aria-hidden="true">
          <img className="brand-intro-rays" src="/brand/vetrivazhi-rays.png" alt="" />
          <img className="brand-intro-person" src="/brand/vetrivazhi-person.png" alt="" />
        </div>
        <img className="brand-intro-wordmark" src="/brand/vetrivazhi-wordmark.png" alt="Vetrivazhi" />
        <img className="brand-intro-tagline" src="/brand/vetrivazhi-tagline.png" alt="Your Gateway to Opportunities" />
      </div>
    </div>
  );
};
