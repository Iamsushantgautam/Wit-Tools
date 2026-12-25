import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getCookieConsent,
  onOpenCookieBanner,
  setCookieConsent,
} from '../../utils/consent';
import Button from '../Common/Button/Button';
import './CookieConsent.css';

export default function CookieConsent() {
  const [visible, setVisible] = useState(() => getCookieConsent() === null);

  useEffect(() => {
    return onOpenCookieBanner(() => setVisible(true));
  }, []);

  if (!visible) return null;

  const handleChoice = (status) => {
    setCookieConsent(status);
    setVisible(false);
  };

  return (
    <aside
      className="wt-cookie-banner"
      role="dialog"
      aria-label="Cookie and analytics preferences"
      aria-live="polite"
    >
      <div className="wt-cookie-body">
        <p className="wt-cookie-title">Cookies &amp; Privacy Preferences</p>
        <p className="wt-cookie-text">
          Wit Tools uses essential browser storage so client-side tools work properly. With your permission, we also enable Google Analytics and Vercel Analytics to measure usage and improve tools. Read our{' '}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </div>

      <div className="wt-cookie-actions">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => handleChoice('rejected')}
        >
          Reject Non-Essential
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => handleChoice('accepted')}
        >
          Accept Analytics
        </Button>
      </div>
    </aside>
  );
}
