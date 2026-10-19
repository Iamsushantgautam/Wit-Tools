import { useState, useEffect } from 'react';
import witpinPreview from '../assets/WitPin-img/witpin.webp';
import witpinLogo from '../assets/WitPin-img/witpin-logo.png';
import './WitPin.css';

const REPO_URL = 'https://github.com/Iamsushantgautam/WitPin--Tab-and-Website-Organizer';
const ZIP_URL = `${REPO_URL}/archive/refs/heads/main.zip`;
const EDGE_URL = 'https://microsoftedge.microsoft.com/addons/detail/witpin/cmfbfakjahjmmmahmcpllpbnofbkccll';

const PinMark = ({ size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M8 4.5h8l-1.2 5.1 3.2 3.2v1.1H6v-1.1l3.2-3.2L8 4.5Z" fill="currentColor" />
        <path d="m12 14-.5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
);

const ArrowIcon = () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const DownloadIcon = () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v3h14v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const EdgeIcon = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="none" aria-hidden="true">
        <defs>
            <linearGradient id="edge-linear-1" gradientUnits="userSpaceOnUse" x1="63.334" y1="757.83" x2="241.617" y2="757.83" gradientTransform="matrix(1 0 0 1 -4.63 -580.81)">
                <stop offset="0" stopColor="#0C59A4" />
                <stop offset="1" stopColor="#114A8B" />
            </linearGradient>
            <radialGradient id="edge-radial-1" cx="161.83" cy="788.4" r="95.38" gradientTransform="matrix(1 0 0 0.95 -4.62 -570.39)" gradientUnits="userSpaceOnUse">
                <stop offset="0.72" stopColor="#000000" stopOpacity="0" />
                <stop offset="0.95" stopColor="#000000" stopOpacity="0.53" />
                <stop offset="1" stopColor="#000000" />
            </radialGradient>
            <linearGradient id="edge-linear-2" gradientUnits="userSpaceOnUse" x1="157.4" y1="680.56" x2="46.03" y2="801.87" gradientTransform="matrix(1 0 0 1 -4.63 -580.81)">
                <stop offset="0" stopColor="#1B9DE2" />
                <stop offset="0.16" stopColor="#1595DF" />
                <stop offset="0.67" stopColor="#0680D7" />
                <stop offset="1" stopColor="#0078D4" />
            </linearGradient>
            <radialGradient id="edge-radial-2" cx="-773.64" cy="746.71" r="143.24" gradientTransform="matrix(0.15 -0.99 0.8 0.12 -410.72 -656.34)" gradientUnits="userSpaceOnUse">
                <stop offset="0.76" stopColor="#000000" stopOpacity="0" />
                <stop offset="0.95" stopColor="#000000" stopOpacity="0.5" />
                <stop offset="1" stopColor="#000000" />
            </radialGradient>
            <radialGradient id="edge-radial-3" cx="230.59" cy="-106.04" r="202.43" gradientTransform="matrix(-0.04 1 -2.13 -0.08 -190.77 -191.64)" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#35C1F1" />
                <stop offset="0.11" stopColor="#34C1ED" />
                <stop offset="0.23" stopColor="#2FC2DF" />
                <stop offset="0.31" stopColor="#2BC3D2" />
                <stop offset="0.67" stopColor="#36C752" />
            </radialGradient>
            <radialGradient id="edge-radial-4" cx="536.36" cy="-117.7" r="97.34" gradientTransform="matrix(0.28 0.96 -0.78 0.23 -1.93 -410.32)" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#66EB6E" />
                <stop offset="1" stopColor="#66EB6E" stopOpacity="0" />
            </radialGradient>
        </defs>
        <g>
            <path fill="url(#edge-linear-1)" d="M231 190.5c-3.4 1.8-6.9 3.4-10.5 4.7-11.5 4.3-23.6 6.5-35.9 6.5-47.3 0-88.5-32.5-88.5-74.3 0.1-11.4 6.4-21.9 16.4-27.3-42.8 1.8-53.8 46.4-53.8 72.5 0 73.9 68.1 81.4 82.8 81.4 7.9 0 19.8-2.3 27-4.6l1.3-0.4c27.6-9.5 51-28.1 66.6-52.8 1.2-1.9 0.6-4.3-1.2-5.5-1.9-1.2-3.5-1.3-4.8-0.6z" />
            <path opacity="0.35" fill="url(#edge-radial-1)" d="M231 190.5c-3.4 1.8-6.9 3.4-10.5 4.7-11.5 4.3-23.6 6.5-35.9 6.5-47.3 0-88.5-32.5-88.5-74.3 0.1-11.4 6.4-21.9 16.4-27.3-42.8 1.8-53.8 46.4-53.8 72.5 0 73.9 68.1 81.4 82.8 81.4 7.9 0 19.8-2.3 27-4.6l1.3-0.4c27.6-9.5 51-28.1 66.6-52.8 1.2-1.9 0.6-4.3-1.2-5.5-1.9-1.2-3.5-1.3-4.8-0.6z" />
            <path fill="url(#edge-linear-2)" d="M105.7 241.4c-8.9-5.5-16.6-12.8-22.7-21.3-26.3-36-18.4-86.5 17.6-112.8 3.8-2.7 7.7-5.2 11.9-7.2 3.1-1.5 8.4-4.1 15.5-4 10.1 0.1 19.6 4.9 25.7 13 4 5.4 6.3 11.9 6.4 18.7 0-0.2 24.5-79.6-80-79.6-43.9 0-80 41.7-80 78.2-0.2 19.3 4 38.5 12.1 56 27.6 58.8 94.8 87.6 156.4 67.1-10.7-5.7-33.7-8.6-52.5-20.4z" />
            <path opacity="0.41" fill="url(#edge-radial-2)" d="M105.7 241.4c-8.9-5.5-16.6-12.8-22.7-21.3-26.3-36-18.4-86.5 17.6-112.8 3.8-2.7 7.7-5.2 11.9-7.2 3.1-1.5 8.4-4.1 15.5-4 10.1 0.1 19.6 4.9 25.7 13 4 5.4 6.3 11.9 6.4 18.7 0-0.2 24.5-79.6-80-79.6-43.9 0-80 41.7-80 78.2-0.2 19.3 4 38.5 12.1 56 27.6 58.8 94.8 87.6 156.4 67.1-10.7-5.7-33.7-8.6-52.5-20.4z" />
            <path fill="url(#edge-radial-3)" d="M152.3 148.9c-0.8 1-3.3 2.5-3.3 5.7 0 2.6 1.7 5.1 4.7 7.2 14.4 10 41.5 8.7 41.6 8.7 10.7 0 21.1-2.9 30.3-8.3 18.8-11 30.4-31.1 30.4-52.9 0.3-22.4-8-37.3-11.3-43.9C223.5 23.9 177.7 0 128 0 58 0 1 56.2 0 126.2c0.5-36.5 36.8-66 80-66 3.5 0 23.5 0.3 42 10.1 16.3 8.6 24.9 18.9 30.8 29.2 6.2 10.7 7.3 24.1 7.3 29.5 0 4.3-2.7 12.3-7.8 18.9z" />
            <path fill="url(#edge-radial-4)" d="M152.3 148.9c-0.8 1-3.3 2.5-3.3 5.7 0 2.6 1.7 5.1 4.7 7.2 14.4 10 41.5 8.7 41.6 8.7 10.7 0 21.1-2.9 30.3-8.3 18.8-11 30.4-31.1 30.4-52.9 0.3-22.4-8-37.3-11.3-43.9C223.5 23.9 177.7 0 128 0 58 0 1 56.2 0 126.2c0.5-36.5 36.8-66 80-66 3.5 0 23.5 0.3 42 10.1 16.3 8.6 24.9 18.9 30.8 29.2 6.2 10.7 7.3 24.1 7.3 29.5 0 4.3-2.7 12.3-7.8 18.9z" />
        </g>
    </svg>
);

const CheckIcon = ({ size = 14 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const features = [
    {
        number: '01',
        title: 'Your favorite sites, one click away',
        text: 'Pin the websites you reach for every day. Switch between a tidy list and a compact grid, then open any site in a new tab.',
        icon: 'pin'
    },
    {
        number: '02',
        title: 'Keep related links together',
        text: 'Make colorful groups for work, research, or whatever is on your mind. Reorder them, add links, and open a whole group at once.',
        icon: 'group'
    },
    {
        number: '03',
        title: 'Pick up right where you left off',
        text: 'Save every tab in your current window as a named workspace. Bring that collection back whenever it is time to focus again.',
        icon: 'layers'
    }
];

const shortcuts = [
    { keys: ['Alt', 'Shift', 'P'], action: 'Open WitPin' },
    { keys: ['Alt', 'Shift', 'S'], action: 'Save the current tab' },
    { keys: ['Alt', 'Shift', 'G'], action: 'Save this window as a workspace' }
];

const WitPin = () => {
    const [isEdge, setIsEdge] = useState(false);

    useEffect(() => {
        if (typeof navigator !== 'undefined') {
            setIsEdge(/Edg\//i.test(navigator.userAgent));
        }
    }, []);

    return (
        <main className="witpin-page">
            <section className="wp-hero">
                <div className="wp-hero-inner">
                    <div className="wp-hero-copy">
                        <a className="wp-back-link" href="/" aria-label="Back to Wit Tools">
                            <img className="wp-back-logo" src={witpinLogo} alt="WitPin Logo" width="28" height="28" />
                            A small tool by Wit Tools
                        </a>
                        <div className="wp-kicker"><span /> TAB & WEBSITE ORGANIZER</div>
                        <h1>Keep the good tabs.<br /><em>Lose the clutter.</em></h1>
                        <p className="wp-hero-description">
                            The browser gets busy. WitPin keeps your favorite websites, tab groups, and workspaces close at hand.
                        </p>
                        <div className="wp-hero-actions">
                            <a
                                className="wp-button wp-button-edge"
                                href={EDGE_URL}
                                target="_blank"
                                rel="noreferrer"
                                title="Direct install on Microsoft Edge Add-ons (Edge browser only)"
                            >
                                <EdgeIcon size={18} /> Get for Microsoft Edge <ArrowIcon />
                            </a>
                            <a className="wp-button wp-button-dark" href={ZIP_URL}>
                                <DownloadIcon /> Download ZIP <ArrowIcon />
                            </a>
                            <a className="wp-source-link" href={REPO_URL} target="_blank" rel="noreferrer">
                                Explore the source <ArrowIcon />
                            </a>
                        </div>
                        <div className="wp-trust-line">
                            <span className="wp-check">✓</span> Available on Edge Add-ons
                            <span className="wp-trust-divider" />
                            <span className="wp-check">✓</span> Free and open source
                            <span className="wp-trust-divider" />
                            <span className="wp-check">✓</span> Your data stays in your browser
                        </div>
                    </div>

                    <div className="wp-preview-wrap" aria-label="Preview of the WitPin browser extension">
                        <div className="wp-preview-note"><span className="wp-note-dot" /> YOUR BROWSER, A LITTLE TIDIER</div>
                        <img
                            className="wp-preview-image"
                            src={witpinPreview}
                            alt="WitPin extension popup showing grouped websites and pinned links"
                            decoding="async"
                        />
                    </div>
                </div>
                <div className="wp-hero-ruler"><span>01 / YOUR BROWSER, ORGANIZED</span><span>SCROLL TO EXPLORE ↓</span></div>
            </section>

            <section className="wp-features" id="features">
                <div className="wp-section-heading">
                    <span className="wp-section-label">LESS HUNTING, MORE DOING</span>
                    <h2>A home for the tabs<br />you meant to keep.</h2>
                    <p>Useful when your browser is doing a little too much.</p>
                </div>
                <div className="wp-feature-list">
                    {features.map((feature) => (
                        <article className="wp-feature-row" key={feature.number}>
                            <span className="wp-feature-number">{feature.number}</span>
                            <span className={`wp-feature-symbol wp-symbol-${feature.icon}`} aria-hidden="true">
                                {feature.icon === 'pin' ? <PinMark size={21} /> : feature.icon === 'group' ? '▦' : '▤'}
                            </span>
                            <div><h3>{feature.title}</h3><p>{feature.text}</p></div>
                            <ArrowIcon />
                        </article>
                    ))}
                </div>
            </section>

            <section className="wp-shortcuts" id="shortcuts">
                <div className="wp-shortcut-intro">
                    <span className="wp-section-label">NO MOUSE REQUIRED</span>
                    <h2>Three little<br />shortcuts. Big flow.</h2>
                    <p>Save a tab or bring up WitPin without breaking your stride.</p>
                </div>
                <div className="wp-shortcut-list">
                    {shortcuts.map((shortcut) => (
                        <div className="wp-shortcut-row" key={shortcut.action}>
                            <span className="wp-shortcut-action">{shortcut.action}</span>
                            <span className="wp-key-group">{shortcut.keys.map((key) => <kbd key={key}>{key}</kbd>)}</span>
                        </div>
                    ))}
                    <span className="wp-shortcut-footnote">Keyboard shortcuts can be changed in your browser’s extension settings.</span>
                </div>
            </section>

            {/* Dedicated Microsoft Edge Add-ons Section */}
            <section className="wp-edge" id="edge">
                <div className="wp-edge-heading">
                    <span className="wp-section-label">
                        <span className="wp-edge-badge">MICROSOFT EDGE</span>
                        OFFICIAL STORE RELEASE
                    </span>
                    <h2>Install directly<br /><em>on Microsoft Edge.</em></h2>
                    <p>
                        WitPin is officially available on the Microsoft Edge Add-ons store. Enjoy automatic updates and instant 1-click setup.
                    </p>
                    <div className="wp-edge-restriction-tag">
                        <span className="wp-edge-alert-dot" />
                        <span><strong>Edge Only:</strong> This direct store installation is exclusively for the <strong>Microsoft Edge</strong> browser.</span>
                    </div>
                </div>

                <div className="wp-edge-content">
                    <div className={`wp-edge-card ${isEdge ? 'wp-edge-detected' : ''}`}>
                        {isEdge ? (
                            <div className="wp-edge-status-banner">
                                <CheckIcon size={14} />
                                <span>Detected: You are using Microsoft Edge — ready for 1-click install!</span>
                            </div>
                        ) : (
                            <div className="wp-edge-notice-banner">
                                <span className="wp-edge-notice-dot" />
                                <span>Using Microsoft Edge? Click below to install directly with one click.</span>
                            </div>
                        )}

                        <div className="wp-edge-card-header">
                            <div className="wp-edge-brand">
                                <img className="wp-edge-brand-logo" src={witpinLogo} alt="WitPin Logo" width="44" height="44" />
                                <div>
                                    <h3>WitPin on Microsoft Edge Add-ons</h3>
                                    <p>Official release • Automatic updates • Verified by Microsoft</p>
                                </div>
                            </div>
                            <span className="wp-edge-pill">Edge Browser Only</span>
                        </div>

                        <div className="wp-edge-card-body">
                            <p>
                                Skip unzipping files and manual developer mode. Add WitPin directly to your Microsoft Edge browser in seconds:
                            </p>
                            <ul className="wp-edge-perks">
                                <li>
                                    <span className="wp-check">✓</span>
                                    <span><strong>1-Click Install:</strong> No zip extraction or developer mode needed</span>
                                </li>
                                <li>
                                    <span className="wp-check">✓</span>
                                    <span><strong>Automatic Updates:</strong> Always stay on the latest version seamlessly</span>
                                </li>
                                <li>
                                    <span className="wp-check">✓</span>
                                    <span><strong>Official & Safe:</strong> Reviewed and hosted on Microsoft Edge Add-ons</span>
                                </li>
                            </ul>
                        </div>

                        <div className="wp-edge-card-footer">
                            <a
                                className="wp-button wp-button-edge"
                                href={EDGE_URL}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <EdgeIcon size={18} /> Add to Microsoft Edge <ArrowIcon />
                            </a>
                            <span className="wp-edge-link-hint">
                                Direct store link: <code>microsoftedge.microsoft.com</code>
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="wp-install" id="install">
                <div className="wp-install-heading">
                    <span className="wp-section-label">FOR CHROME, BRAVE & OTHER BROWSERS</span>
                    <h2>Manual install<br /><em>via project ZIP.</em></h2>
                </div>
                <div className="wp-install-content">
                    <p>
                        Using Google Chrome, Brave, Opera, or Vivaldi? Install WitPin via the unpacked ZIP method below (or use the Microsoft Edge link above if on Edge).
                    </p>
                    <ol className="wp-install-steps">
                        <li><span>01</span><div><strong>Download and unzip</strong><p>Get the WitPin project ZIP and extract it on your computer.</p></div></li>
                        <li><span>02</span><div><strong>Open your extensions page</strong><p>Visit <code>chrome://extensions</code> in Chrome, Brave, or other Chromium browsers.</p></div></li>
                        <li><span>03</span><div><strong>Turn on Developer mode</strong><p>Enable the switch near the top of the extensions page.</p></div></li>
                        <li><span>04</span><div><strong>Load the extension</strong><p>Choose “Load unpacked” and select the extracted folder containing <code>manifest.json</code>.</p></div></li>
                    </ol>
                    <a className="wp-button wp-button-blue" href={ZIP_URL}><DownloadIcon /> Download WitPin ZIP <ArrowIcon /></a>
                </div>
            </section>

            <footer className="wp-footer">
                <a className="wp-footer-brand" href="/">
                    <img className="wp-footer-logo" src={witpinLogo} alt="WitPin Logo" width="28" height="28" />
                    <span>witPin <small>BY WIT TOOLS</small></span>
                </a>
                <span>Keep your favorite corners of the internet close.</span>
                <div className="wp-footer-links">
                    <a className="wp-footer-edge" href={EDGE_URL} target="_blank" rel="noreferrer"><EdgeIcon size={13} /> EDGE ADD-ONS <ArrowIcon /></a>
                    <a className="wp-footer-github" href={REPO_URL} target="_blank" rel="noreferrer">OPEN SOURCE ON GITHUB <ArrowIcon /></a>
                </div>
            </footer>
        </main>
    );
};

export default WitPin;