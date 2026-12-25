import { Link } from 'react-router-dom';
import ToolHeader from '../../components/ToolHeader/ToolHeader';
import './Legal.css';

const Terms = () => {
    const updateDate = 'December 25, 2026';

    return (
        <main className="tool-container legal-page-wrapper">
            <ToolHeader
                title="Terms & Conditions"
                subtitle={`Effective Date: ${updateDate} · Governed by the Laws of India`}
            />

            <div className="legal-card">
                <div className="legal-content">
                    <section>
                        <h2>1. Acceptance of Terms</h2>
                        <p>
                            By accessing or using Wit Tools, you agree to be bound by these Terms &amp; Conditions and our{' '}
                            <Link to="/privacy">Privacy Policy</Link>. If you do not agree, please discontinue use of the website.
                        </p>
                    </section>

                    <section>
                        <h2>2. Free License &amp; Acceptable Use Rules</h2>
                        <p>
                            Wit Tools grants you a free, non-exclusive, revocable license to use our browser utilities and copy or download Free Shopify Liquid Sections for personal and commercial storefront projects. In compliance with Rule 3(1)(b) of India&apos;s <strong>IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong>, you agree NOT to use any tool to:
                        </p>
                        <ul>
                            <li>Upload, generate, or process content that is unlawful, obscene, defamatory, infringes third-party copyright/trademarks, depicts CSAM, or involves non-consensual synthetic media (deepfakes).</li>
                            <li>Bypass copyright protection or unauthorized document passwords using PDF unlock or watermark tools where you lack legal authorization from the rights holder.</li>
                            <li>Launch automated scraping, denial-of-service requests, or abuse third-party AI API quotas.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. User Content &amp; Professional Verification</h2>
                        <p>
                            You retain 100% ownership and legal responsibility for all files, text, code, and images you upload or generate on Wit Tools.
                        </p>
                        <ul>
                            <li><strong>Passport Photo &amp; Document Tools:</strong> Templates help crop and format sizes, but official acceptance depends on current government authority rules.</li>
                            <li><strong>Invoice Generator:</strong> Generated invoices are formatting aids only and do not constitute tax, legal, or GST filing advice under the CGST Act, 2017. You are solely responsible for verifying tax rates, HSN/SAC codes, and regulatory accuracy.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Intellectual Property &amp; Preview Disclaimers</h2>
                        <p>
                            The Wit Tools platform UI, source code, and branding belong to Sushant Gautam (<strong>Copyright Act, 1957</strong>).
                        </p>
                        <p>
                            Any third-party brand names, product photography, store previews, or app favicons displayed in visual UI showcases (such as Shopify section previews or directory listings) are shown purely for illustrative and educational demonstration. All third-party trademarks remain the property of their respective owners, and their display implies no affiliation, sponsorship, or endorsement.
                        </p>
                    </section>

                    <section>
                        <h2>5. Disclaimer of Warranties &amp; Limitation of Liability</h2>
                        <p>
                            All tools and downloadable Liquid files are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of merchantability, uninterrupted uptime, or theme compatibility. Always test Shopify sections on a duplicate theme and retain backups of original files. To the maximum extent permitted under Indian law, Wit Tools shall not be liable for indirect, incidental, or consequential damages arising from tool usage.
                        </p>
                    </section>

                    <section>
                        <h2>6. Governing Law &amp; Grievance Contact</h2>
                        <p>
                            These Terms are governed by and construed in accordance with the laws of India, including the <strong>Information Technology Act, 2000</strong> and the <strong>Consumer Protection Act, 2019</strong>, with disputes subject to the exclusive jurisdiction of competent courts in India. For questions or takedown notices, reach us via the{' '}
                            <Link to="/contact">Contact page</Link>.
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
};

export default Terms;
