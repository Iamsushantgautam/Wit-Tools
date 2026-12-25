import React, { useState } from 'react';
import Button from '../Common/Button/Button';
import { Link, useSearchParams } from 'react-router-dom';
import './ComingSoon.css';

const ComingSoon = () => {
    const [searchParams] = useSearchParams();
    const toolName = searchParams.get('tool') || '';

    const [email, setEmail] = useState('');
    const [consent, setConsent] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (email.trim() && consent) {
            setSubmitted(true);
            setEmail('');
            setConsent(false);
        }
    };

    return (
        <div className="tool-container coming-soon-page-container">
            <div className="tool-card coming-soon-card">
                <div className="coming-soon-content">
                    <span className="cs-badge">Launching Soon</span>
                    <h2 className="cs-title">
                        {toolName ? (
                            <>
                                <span className="cs-highlight">{toolName}</span> is Coming Soon
                            </>
                        ) : (
                            <>
                                New Browser Tools <span className="cs-highlight">In Progress</span>
                            </>
                        )}
                    </h2>
                    <p className="cs-desc">
                        {toolName ? (
                            `We are building the client-side workspace for ${toolName}. It will run locally in your browser with no account required.`
                        ) : (
                            'We are building the next set of browser-based utilities. Fast, private, and free to use.'
                        )}
                    </p>

                    <div className="cs-notify-box">
                        {submitted ? (
                            <div className="cs-success-message" role="status">
                                <p>Added to early access updates for this tool.</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="cs-form-wrap">
                                <div className="cs-form">
                                    <input
                                        type="email"
                                        placeholder="Enter your email for release updates..."
                                        aria-label="Email for release updates"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        className="cs-input"
                                    />
                                    <Button type="submit" variant="primary" size="md" className="cs-btn">
                                        Notify Me
                                    </Button>
                                </div>
                                <label className="cs-consent-label" htmlFor="coming-soon-consent">
                                    <input
                                        id="coming-soon-consent"
                                        type="checkbox"
                                        checked={consent}
                                        onChange={(e) => setConsent(e.target.checked)}
                                        required
                                    />
                                    <span>
                                        I agree to the <Link to="/privacy">Privacy Policy</Link> to receive launch updates.
                                    </span>
                                </label>
                            </form>
                        )}
                    </div>

                    <div className="cs-actions">
                        <Button to="/" variant="outline" size="md">
                            Return to Dashboard
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ComingSoon;
