import ToolHeader from '../../components/ToolHeader/ToolHeader';
import './About.css';

const About = () => {
    return (
        <div className="about-page-wrapper">
            <ToolHeader
                title="About Wit Tools"
                subtitle="The zero-latency, privacy-first developer & web utility suite"
            />

            <div className="about-card">
                <div className="about-content">
                    <section className="about-section">
                        <h2>1. Platform Mission & Vision</h2>
                        <p>
                            Wit Tools solves a common developer and creator workflow bottleneck. Essential daily utilities,
                            such as compressing PDFs, removing image backgrounds, converting assets to modern WebP formats,
                            or generating QR codes, are often locked behind monthly subscriptions, slow cloud queues, or
                            intrusive ads.
                        </p>
                        <p>
                            We built Wit Tools as a high-density, browser-native utility workspace that runs operations 
                            locally on your device with 0ms server latency, complete privacy, and zero fees.
                        </p>
                    </section>

                    <section className="about-section">
                        <h2>2. Architectural Pillars</h2>
                        <div className="features-grid">
                            <div className="feature-item">
                                <strong>Client-Side Processing</strong>
                                <span>Most tools run directly inside your web browser, keeping files in local memory.</span>
                            </div>
                            <div className="feature-item">
                                <strong>Zero-Data Retention</strong>
                                <span>Client-side tools never upload your documents or generated assets to external servers.</span>
                            </div>
                            <div className="feature-item">
                                <strong>PWA & Offline Support</strong>
                                <span>Install Wit Tools to your desktop or mobile device for quick access anytime.</span>
                            </div>
                            <div className="feature-item">
                                <strong>Flat, Focused Interface</strong>
                                <span>Built with consistent spacing, responsive layouts, and readable typography for long sessions.</span>
                            </div>
                        </div>
                    </section>

                    <section className="about-section">
                        <h2>3. Comprehensive Utility Toolsets</h2>
                        <p>
                            Wit Tools powers dozens of production-ready micro-applications categorized into targeted functional suites:
                        </p>
                        <ul>
                            <li><strong>PDF Suite:</strong> Compress PDF file sizes, merge multiple PDFs, split documents into custom page ranges, convert images to PDF, and extract high-resolution pages instantly.</li>
                            <li><strong>Image & Media Utilities:</strong> AI-powered background removal, lossless image compression, profile photo maker, format converters (PNG, JPG, WebP, GIF), and precision image resizing.</li>
                            <li><strong>Developer & Shopify Ecosystem:</strong> Liquid code generators, theme configuration tools, JSON tools, SVG optimizers, and copy-paste code snippets for web developers.</li>
                            <li><strong>Web & Productivity Tools:</strong> High-resolution QR code generator with custom logos, password generators, word counters, and markdown utilities.</li>
                        </ul>
                    </section>

                    <section className="about-section">
                        <h2>4. Why Creators & Developers Choose Wit Tools</h2>
                        <p>
                            Traditional web utility sites clutter your screen with popups, countdown timers, and strict daily conversion limits. 
                            Wit Tools operates under a strict community-first philosophy:
                        </p>
                        <ul className="about-bullets">
                            <li><strong>Zero Account Barrier:</strong> No signups, passwords, or credit card requirements to unlock full features.</li>
                            <li><strong>Unrestricted Processing:</strong> Process unlimited files without artificial daily caps or file size paywalls.</li>
                            <li><strong>Clean & Ad-Free Experience:</strong> High-density UI engineered for maximum focus and rapid workflow execution.</li>
                        </ul>
                    </section>

                    <div className="about-footer">
                        <p>Designed and built by <strong>Sushant Gautam</strong> for creators and developers.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default About;
