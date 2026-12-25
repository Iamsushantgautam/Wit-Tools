import { Link } from 'react-router-dom';
import ToolHeader from '../../components/ToolHeader/ToolHeader';
import { openCookieBanner } from '../../utils/consent';
import './Legal.css';

const PrivacyPolicy = () => {
    const updateDate = 'December 25, 2026';

    return (
        <main className="tool-container legal-page-wrapper">
            <ToolHeader
                title="Privacy Policy"
                subtitle={`Last Updated: ${updateDate} · Aligned with India's Digital Personal Data Protection (DPDP) Act, 2023`}
            />

            <div className="legal-card">
                <div className="legal-content">
                    <section>
                        <h2>1. Data Fiduciary &amp; Privacy-First Architecture</h2>
                        <p>
                            Wit Tools (operated by Sushant Gautam) treats user privacy as a foundational design requirement. No user account or sign-up is required to use any PDF, image, developer, Markdown, or Shopify Liquid tool.
                        </p>
                        <p>
                            Most utilities run 100% locally in your web browser, meaning documents, invoices, passwords, metadata, and generated files remain strictly in your device memory and are never transmitted to Wit Tools servers.
                        </p>
                    </section>

                    <section>
                        <h2>2. Data Minimization &amp; Information We Collect</h2>
                        <p>
                            In compliance with the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and the <strong>Information Technology Act, 2000 (SPDI Rules, 2011)</strong>, we collect only the minimum personal data necessary for the specific purpose you choose:
                        </p>
                        <ul>
                            <li><strong>Contact &amp; Release Notification Forms:</strong> Name (if requested), email address, and your inquiry details submitted voluntarily with your explicit opt-in consent, used solely to respond to you.</li>
                            <li><strong>Feedback Form:</strong> Feedback category, rating, and message. Name and email are completely optional unless you ask for a reply.</li>
                            <li><strong>No Sensitive Personal Data:</strong> We never ask for financial credentials, Aadhaar, PAN, health records, or biometric identifiers.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. Third-Party Services, AI APIs &amp; Analytics</h2>
                        <p>
                            Certain optional features interact with vetted third-party services only when triggered or consented to by you:
                        </p>
                        <ul>
                            <li><strong>Analytics (Opt-In Only):</strong> Google Analytics (Google Consent Mode v2) and Vercel Web Analytics remain disabled for non-essential tracking until you click &ldquo;Accept Analytics&rdquo; on our cookie banner.</li>
                            <li><strong>Form Delivery:</strong> Contact and Feedback submissions are delivered via <strong>Web3Forms</strong> over encrypted HTTPS solely to route your message to our support inbox.</li>
                            <li><strong>Optional AI Tools:</strong> When you choose to run AI Background Removal, Image Upscaling, Image Generation, or AI Liquid Assistant (with your own Gemini API key), the submitted prompt or image is processed via Google Gemini API or Cloudinary AI pipelines and is not stored in any Wit Tools database.</li>
                            <li><strong>Fonts &amp; External Directory Icons:</strong> Google Fonts and domain favicons (for developer directory listings) may load directly from CDN endpoints using standard browser requests.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Cookies &amp; Browser Storage</h2>
                        <p>
                            We use minimal local browser storage (<code>wt_cookie_consent</code>) to remember your privacy preference and local tool conveniences (such as QR generator history, Markdown drafts, and favicon caching), all of which can be cleared anytime in your browser settings.
                        </p>
                        <p>
                            You can change or withdraw your analytics cookie consent at any time using{' '}
                            <button type="button" className="legal-inline-btn" onClick={openCookieBanner}>
                                Cookie Settings
                            </button>.
                        </p>
                    </section>

                    <section>
                        <h2>5. Your Rights &amp; Grievance Redressal (DPDP Act, 2023)</h2>
                        <p>
                            Under applicable Indian law, you have the right to request access to personal data you shared, request correction or deletion (erasure) of your contact/feedback messages, and withdraw consent at any time.
                        </p>
                        <p>
                            To exercise your rights or contact our Grievance Redressal Officer, please submit a request via the{' '}
                            <Link to="/contact">Contact page</Link>. We aim to acknowledge and resolve privacy grievances promptly in accordance with statutory timelines.
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
};

export default PrivacyPolicy;
