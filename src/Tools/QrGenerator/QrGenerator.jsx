import { useState, useRef, useMemo, useEffect } from 'react';
import QrDesignPreview from './QrDesignPreview';
import { QR_TEMPLATES, QR_DOT_STYLES, QR_CORNER_STYLES, getTemplateById } from './qrTemplates';
import './QrGenerator.css';

const CONTENT_TYPES = [
    { id: 'url', label: 'URL / Link' },
    { id: 'vcard', label: 'vCard' },
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'whatsapp', label: 'WhatsApp' },
    { id: 'email', label: 'Email' },
    { id: 'text', label: 'Text' }
];

const COLOR_PRESETS = [
    { name: 'Classic', fg: '#000000', bg: '#ffffff' },
    { name: 'Wit Red', fg: '#e5322d', bg: '#ffffff' },
    { name: 'Royal Navy', fg: '#1e1b4b', bg: '#ffffff' },
    { name: 'Emerald', fg: '#065f46', bg: '#ffffff' },
    { name: 'Warm Gold', fg: '#78350f', bg: '#ffffff' },
    { name: 'Crimson', fg: '#881337', bg: '#ffffff' }
];

const FRAME_PRESETS = ['SCAN ME', 'MENU', 'WI-FI', 'CONTACT US', ''];
const STORAGE_KEY = 'wittools_saved_qr_codes_v1';

const loadSavedQrs = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const createSavedEntry = ({
    type,
    label,
    value,
    templateId,
    fgColor,
    bgColor,
    cornerColor,
    dotStyle,
    cornerStyle,
    frameColor,
    frameAccentColor,
    frameTextColor,
    topText,
    frameText
}) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    label,
    value,
    templateId,
    fgColor,
    bgColor,
    cornerColor,
    dotStyle,
    cornerStyle,
    frameColor,
    frameAccentColor,
    frameTextColor,
    topText,
    frameText,
    createdAt: new Date().toLocaleDateString()
});

const PatternGlyph = ({ id }) => {
    if (id === 'dots') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="5" r="2.2" />
                <circle cx="15" cy="5" r="2.2" />
                <circle cx="10" cy="10" r="2.2" />
                <circle cx="5" cy="15" r="2.2" />
                <circle cx="15" cy="15" r="2.2" />
            </svg>
        );
    }
    if (id === 'rounded') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <rect x="2.5" y="2.5" width="6" height="6" rx="1.8" />
                <rect x="11.5" y="2.5" width="6" height="6" rx="1.8" />
                <rect x="2.5" y="11.5" width="6" height="6" rx="1.8" />
                <rect x="11.5" y="11.5" width="6" height="6" rx="1.8" />
            </svg>
        );
    }
    if (id === 'diamond') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <polygon points="5.5,2.5 8.5,5.5 5.5,8.5 2.5,5.5" />
                <polygon points="14.5,2.5 17.5,5.5 14.5,8.5 11.5,5.5" />
                <polygon points="10,7.5 12.8,10 10,12.5 7.2,10" />
                <polygon points="5.5,11.5 8.5,14.5 5.5,17.5 2.5,14.5" />
                <polygon points="14.5,11.5 17.5,14.5 14.5,17.5 11.5,14.5" />
            </svg>
        );
    }
    if (id === 'bars') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <rect x="3" y="2.5" width="3.6" height="15" rx="1.8" />
                <rect x="8.2" y="5" width="3.6" height="10" rx="1.8" />
                <rect x="13.4" y="2.5" width="3.6" height="9" rx="1.8" />
                <rect x="13.4" y="13.5" width="3.6" height="4" rx="1.8" />
            </svg>
        );
    }
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <rect x="3" y="3" width="5.5" height="5.5" />
            <rect x="11.5" y="3" width="5.5" height="5.5" />
            <rect x="3" y="11.5" width="5.5" height="5.5" />
            <rect x="11.5" y="11.5" width="5.5" height="5.5" />
        </svg>
    );
};

const CornerGlyph = ({ id }) => {
    if (id === 'circle') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2.2" />
                <circle cx="10" cy="10" r="3.2" fill="currentColor" />
            </svg>
        );
    }
    if (id === 'rounded') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="14" height="14" rx="4" stroke="currentColor" strokeWidth="2.2" />
                <rect x="7" y="7" width="6" height="6" rx="1.8" fill="currentColor" />
            </svg>
        );
    }
    if (id === 'leaf') {
        return (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M8 3H12A5 5 0 0 1 17 8V17H8A5 5 0 0 1 3 12V8A5 5 0 0 1 8 3Z" stroke="currentColor" strokeWidth="2.2" />
                <path d="M9 7H10A3 3 0 0 1 13 10V13H10A3 3 0 0 1 7 10V9A2 2 0 0 1 9 7Z" fill="currentColor" />
            </svg>
        );
    }
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="14" height="14" stroke="currentColor" strokeWidth="2.2" />
            <rect x="7" y="7" width="6" height="6" fill="currentColor" />
        </svg>
    );
};

const renderSvgToPng = (svgEl, targetWidth = 1024) =>
    new Promise((resolve) => {
        if (!svgEl) {
            resolve(null);
            return;
        }
        const clone = svgEl.cloneNode(true);
        const vb = svgEl.viewBox?.baseVal;
        const aspect = vb && vb.width ? vb.height / vb.width : 1;
        const targetHeight = Math.round(targetWidth * aspect);
        clone.setAttribute('width', String(targetWidth));
        clone.setAttribute('height', String(targetHeight));

        const xml = new XMLSerializer().serializeToString(clone);
        const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;

        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(null);
                return;
            }
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            canvas.toBlob((blob) => {
                resolve({ blob, dataUrl: canvas.toDataURL('image/png') });
            }, 'image/png');
        };
        img.onerror = () => resolve(null);
        img.src = svgDataUrl;
    });

const QrGenerator = () => {
    const [activeType, setActiveType] = useState('url');

    // Content inputs
    const [urlValue, setUrlValue] = useState('https://example.com');
    const [textValue, setTextValue] = useState('');
    const [vcard, setVcard] = useState({ name: '', phone: '', email: '', org: '', url: '' });
    const [wifi, setWifi] = useState({ ssid: '', password: '', encryption: 'WPA', hidden: false });
    const [whatsapp, setWhatsapp] = useState({ phone: '', message: '' });
    const [emailData, setEmailData] = useState({ to: '', subject: '', body: '' });

    // Visual customization & design template
    const [templateId, setTemplateId] = useState('classic');
    const [fgColor, setFgColor] = useState('#000000');
    const [bgColor, setBgColor] = useState('#ffffff');
    const [cornerColor, setCornerColor] = useState('#000000');
    const [dotStyle, setDotStyle] = useState('square');
    const [cornerStyle, setCornerStyle] = useState('square');
    const [frameColor, setFrameColor] = useState('#000000');
    const [frameAccentColor, setFrameAccentColor] = useState('#000000');
    const [frameTextColor, setFrameTextColor] = useState('#ffffff');
    const [errorLevel, setErrorLevel] = useState('H');
    const [topFrameText, setTopFrameText] = useState('');
    const [frameText, setFrameText] = useState('SCAN ME');
    const [logoSrc, setLogoSrc] = useState('');
    const [logoName, setLogoName] = useState('');

    // Feedback & local saved items
    const [statusNote, setStatusNote] = useState('');
    const [savedItems, setSavedItems] = useState(loadSavedQrs);
    const [mobileTypeOpen, setMobileTypeOpen] = useState(false);

    const previewSvgRef = useRef(null);
    const logoInputRef = useRef(null);
    const notifyTimerRef = useRef(null);
    const mobileDropdownRef = useRef(null);

    useEffect(() => {
        if (!mobileTypeOpen) return undefined;
        const handleOutside = (e) => {
            if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target)) {
                setMobileTypeOpen(false);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setMobileTypeOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileTypeOpen]);

    const effectiveLevel = logoSrc ? 'H' : errorLevel;
    const activeTemplate = getTemplateById(templateId);
    const activeTypeLabel = CONTENT_TYPES.find((t) => t.id === activeType)?.label || 'URL / Link';

    const qrValue = useMemo(() => {
        switch (activeType) {
            case 'url':
                return urlValue.trim();
            case 'text':
                return textValue.trim();
            case 'vcard': {
                const { name, phone, email, org, url } = vcard;
                if (!name.trim() && !phone.trim() && !email.trim()) return '';
                const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
                if (name.trim()) lines.push(`FN:${name.trim()}`);
                if (org.trim()) lines.push(`ORG:${org.trim()}`);
                if (phone.trim()) lines.push(`TEL:${phone.trim()}`);
                if (email.trim()) lines.push(`EMAIL:${email.trim()}`);
                if (url.trim()) lines.push(`URL:${url.trim()}`);
                lines.push('END:VCARD');
                return lines.join('\n');
            }
            case 'wifi': {
                if (!wifi.ssid.trim()) return '';
                const esc = (v) => v.replace(/([\\;,:"])/g, '\\$1');
                const passPart = wifi.encryption === 'nopass' ? '' : `P:${esc(wifi.password)};`;
                const hiddenPart = wifi.hidden ? 'H:true;' : '';
                return `WIFI:T:${wifi.encryption};S:${esc(wifi.ssid.trim())};${passPart}${hiddenPart};`;
            }
            case 'whatsapp': {
                const digits = whatsapp.phone.replace(/[^\d]/g, '');
                if (!digits) return '';
                const msg = whatsapp.message.trim();
                return msg
                    ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
                    : `https://wa.me/${digits}`;
            }
            case 'email': {
                if (!emailData.to.trim()) return '';
                const params = new URLSearchParams();
                if (emailData.subject.trim()) params.set('subject', emailData.subject.trim());
                if (emailData.body.trim()) params.set('body', emailData.body.trim());
                const query = params.toString();
                return `mailto:${emailData.to.trim()}${query ? `?${query}` : ''}`;
            }
            default:
                return '';
        }
    }, [activeType, urlValue, textValue, vcard, wifi, whatsapp, emailData]);

    const isReady = Boolean(qrValue);
    const trimmedFrameText = frameText.trim();

    const notify = (msg) => {
        setStatusNote(msg);
        window.clearTimeout(notifyTimerRef.current);
        notifyTimerRef.current = window.setTimeout(() => setStatusNote(''), 2400);
    };

    const handleSelectTemplate = (tpl) => {
        setTemplateId(tpl.id);
        setFgColor(tpl.fgColor);
        setBgColor(tpl.bgColor);
        setCornerColor(tpl.cornerColor || tpl.fgColor);
        setDotStyle(tpl.dotStyle || 'square');
        setCornerStyle(tpl.cornerStyle || 'square');
        setFrameColor(tpl.frameBg || tpl.fgColor);
        setFrameAccentColor(
            tpl.kind === 'gradient-square'
                ? (tpl.frameBgEnd || tpl.accentColor || tpl.frameBg)
                : (tpl.accentColor || tpl.frameBg || tpl.fgColor)
        );
        setFrameTextColor(tpl.textColor || '#ffffff');
        setTopFrameText(tpl.topText || '');
        setFrameText(tpl.bottomText || '');
    };

    const handleResetDesignColors = () => {
        setFgColor(activeTemplate.fgColor);
        setBgColor(activeTemplate.bgColor);
        setCornerColor(activeTemplate.cornerColor || activeTemplate.fgColor);
        setFrameColor(activeTemplate.frameBg || activeTemplate.fgColor);
        setFrameAccentColor(
            activeTemplate.kind === 'gradient-square'
                ? (activeTemplate.frameBgEnd || activeTemplate.accentColor || activeTemplate.frameBg)
                : (activeTemplate.accentColor || activeTemplate.frameBg || activeTemplate.fgColor)
        );
        setFrameTextColor(activeTemplate.textColor || '#ffffff');
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setLogoSrc(reader.result);
                setLogoName(file.name);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveLogo = () => {
        setLogoSrc('');
        setLogoName('');
        if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const handleClearCurrent = () => {
        if (activeType === 'url') setUrlValue('');
        else if (activeType === 'text') setTextValue('');
        else if (activeType === 'vcard') setVcard({ name: '', phone: '', email: '', org: '', url: '' });
        else if (activeType === 'wifi') setWifi({ ssid: '', password: '', encryption: 'WPA', hidden: false });
        else if (activeType === 'whatsapp') setWhatsapp({ phone: '', message: '' });
        else if (activeType === 'email') setEmailData({ to: '', subject: '', body: '' });
    };

    const handleDownloadPng = async () => {
        if (!isReady) return;
        const result = await renderSvgToPng(previewSvgRef.current, 1024);
        if (!result?.dataUrl) return;
        const link = document.createElement('a');
        link.href = result.dataUrl;
        link.download = `wittools-qr-${templateId}-${activeType}.png`;
        link.click();
        notify('PNG downloaded');
    };

    const handleDownloadSvg = () => {
        if (!isReady || !previewSvgRef.current) return;
        const clone = previewSvgRef.current.cloneNode(true);
        const vb = previewSvgRef.current.viewBox?.baseVal;
        if (vb && vb.width) {
            clone.setAttribute('width', String(vb.width));
            clone.setAttribute('height', String(vb.height));
        }
        const svgMarkup = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `wittools-qr-${templateId}-${activeType}.svg`;
        link.click();
        URL.revokeObjectURL(url);
        notify('SVG downloaded');
    };

    const handleCopyImage = async () => {
        if (!isReady) return;
        if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
            if (navigator.clipboard) {
                await navigator.clipboard.writeText(qrValue);
                notify('QR content copied');
            }
            return;
        }
        const result = await renderSvgToPng(previewSvgRef.current, 1024);
        if (!result?.blob) return;
        try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': result.blob })]);
            notify('PNG copied to clipboard');
        } catch {
            await navigator.clipboard.writeText(qrValue);
            notify('QR content copied');
        }
    };

    const handlePrint = () => {
        if (!isReady) return;
        window.print();
    };

    const handleSaveLocal = () => {
        if (!isReady) return;
        const label =
            activeType === 'url'
                ? urlValue.trim()
                : activeType === 'wifi'
                    ? `Wi-Fi: ${wifi.ssid.trim()}`
                    : activeType === 'vcard'
                        ? vcard.name.trim() || vcard.email.trim() || 'Contact Card'
                        : activeType === 'whatsapp'
                            ? `WhatsApp: ${whatsapp.phone.trim()}`
                            : activeType === 'email'
                                ? `Email: ${emailData.to.trim()}`
                                : textValue.trim();

        const entry = createSavedEntry({
            type: activeType,
            label,
            value: qrValue,
            templateId,
            fgColor,
            bgColor,
            cornerColor,
            dotStyle,
            cornerStyle,
            frameColor,
            frameAccentColor,
            frameTextColor,
            topText: topFrameText.trim(),
            frameText: trimmedFrameText
        });
        const updated = [entry, ...savedItems].slice(0, 8);
        setSavedItems(updated);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
            // Ignore storage quota issues
        }
        notify('Saved in browser');
    };

    const handleLoadSaved = (item) => {
        const tpl = getTemplateById(item.templateId || 'classic');
        setActiveType('text');
        setTextValue(item.value);
        setTemplateId(tpl.id);
        setFgColor(item.fgColor || tpl.fgColor);
        setBgColor(item.bgColor || tpl.bgColor);
        setCornerColor(item.cornerColor || tpl.cornerColor || item.fgColor || tpl.fgColor);
        setDotStyle(item.dotStyle || tpl.dotStyle || 'square');
        setCornerStyle(item.cornerStyle || tpl.cornerStyle || 'square');
        setFrameColor(item.frameColor || tpl.frameBg || tpl.fgColor);
        setFrameAccentColor(
            item.frameAccentColor ||
            (tpl.kind === 'gradient-square' ? (tpl.frameBgEnd || tpl.accentColor) : tpl.accentColor) ||
            tpl.fgColor
        );
        setFrameTextColor(item.frameTextColor || tpl.textColor || '#ffffff');
        setTopFrameText(item.topText ?? '');
        setFrameText(item.frameText ?? '');
        notify('Loaded saved QR');
    };

    const handleDeleteSaved = (id) => {
        const updated = savedItems.filter((item) => item.id !== id);
        setSavedItems(updated);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
            // Ignore storage errors
        }
    };

    return (
        <div className="qr-studio">
            <header className="qr-header">
                <div className="qr-header-inner">
                    <div>
                        <div className="qr-header-badge">INSTANT · CLIENT-SIDE</div>
                        <h1>QR Code Generator </h1>
                        <p>Create scannable QR codes for links, Wi-Fi, contacts, and more — directly in your browser.</p>
                    </div>
                    {statusNote && <span className="qr-toast" role="status">{statusNote}</span>}
                </div>
            </header>

            <div className="qr-workspace">
                {/* Left Column: Content & Visual Customization */}
                <div className="qr-controls-col">
                    <section className="qr-panel">
                        <div className="qr-panel-head">
                            <h2>1. Choose Content Type &amp; Enter Data</h2>
                            <button type="button" className="qr-text-btn" onClick={handleClearCurrent}>
                                Clear
                            </button>
                        </div>

                        <div className="qr-type-tabs" role="tablist" aria-label="QR content type">
                            {CONTENT_TYPES.map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeType === t.id}
                                    className={`qr-type-tab ${activeType === t.id ? 'active' : ''}`}
                                    onClick={() => setActiveType(t.id)}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div className="qr-type-select-wrap qr-field" ref={mobileDropdownRef}>
                            <span className="qr-select-label" id="qr-type-dropdown-label">Content Type</span>
                            <div className={`qr-custom-select ${mobileTypeOpen ? 'open' : ''}`}>
                                <button
                                    type="button"
                                    className="qr-custom-select-btn"
                                    aria-haspopup="listbox"
                                    aria-expanded={mobileTypeOpen}
                                    aria-labelledby="qr-type-dropdown-label"
                                    onClick={() => setMobileTypeOpen((prev) => !prev)}
                                >
                                    <span>{activeTypeLabel}</span>
                                    <svg className="qr-custom-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </button>
                                {mobileTypeOpen && (
                                    <ul className="qr-custom-select-menu" role="listbox" aria-labelledby="qr-type-dropdown-label">
                                        {CONTENT_TYPES.map((t) => {
                                            const selected = activeType === t.id;
                                            return (
                                                <li key={t.id} role="presentation">
                                                    <button
                                                        type="button"
                                                        role="option"
                                                        aria-selected={selected}
                                                        className={`qr-custom-select-option ${selected ? 'selected' : ''}`}
                                                        onClick={() => {
                                                            setActiveType(t.id);
                                                            setMobileTypeOpen(false);
                                                        }}
                                                    >
                                                        <span>{t.label}</span>
                                                        {selected && (
                                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                                <polyline points="20 6 9 17 4 12" />
                                                            </svg>
                                                        )}
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </div>
                        </div>

                        {activeType === 'url' && (
                            <div className="qr-field">
                                <label htmlFor="qr-url-input">Website, Menu, or Map Link</label>
                                <textarea
                                    id="qr-url-input"
                                    rows={2}
                                    placeholder="https://example.com"
                                    value={urlValue}
                                    onChange={(e) => setUrlValue(e.target.value)}
                                />
                            </div>
                        )}

                        {activeType === 'text' && (
                            <div className="qr-field">
                                <label htmlFor="qr-text-input">Plain Text or Note</label>
                                <textarea
                                    id="qr-text-input"
                                    rows={2}
                                    placeholder="Type any text, code, or message..."
                                    value={textValue}
                                    onChange={(e) => setTextValue(e.target.value)}
                                />
                            </div>
                        )}

                        {activeType === 'vcard' && (
                            <div className="qr-form-grid">
                                <div className="qr-field">
                                    <label htmlFor="qr-vc-name">Full Name</label>
                                    <input
                                        id="qr-vc-name"
                                        type="text"
                                        placeholder="Alex Morgan"
                                        value={vcard.name}
                                        onChange={(e) => setVcard({ ...vcard, name: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field">
                                    <label htmlFor="qr-vc-phone">Phone Number</label>
                                    <input
                                        id="qr-vc-phone"
                                        type="tel"
                                        placeholder="+1 555 234 5678"
                                        value={vcard.phone}
                                        onChange={(e) => setVcard({ ...vcard, phone: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field">
                                    <label htmlFor="qr-vc-email">Email Address</label>
                                    <input
                                        id="qr-vc-email"
                                        type="email"
                                        placeholder="alex@company.com"
                                        value={vcard.email}
                                        onChange={(e) => setVcard({ ...vcard, email: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field">
                                    <label htmlFor="qr-vc-org">Company / Role</label>
                                    <input
                                        id="qr-vc-org"
                                        type="text"
                                        placeholder="Wit Studio"
                                        value={vcard.org}
                                        onChange={(e) => setVcard({ ...vcard, org: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field qr-field-span">
                                    <label htmlFor="qr-vc-url">Website</label>
                                    <input
                                        id="qr-vc-url"
                                        type="url"
                                        placeholder="https://company.com"
                                        value={vcard.url}
                                        onChange={(e) => setVcard({ ...vcard, url: e.target.value })}
                                    />
                                </div>
                            </div>
                        )}

                        {activeType === 'wifi' && (
                            <div className="qr-form-grid">
                                <div className="qr-field">
                                    <label htmlFor="qr-wifi-ssid">Network Name (SSID)</label>
                                    <input
                                        id="qr-wifi-ssid"
                                        type="text"
                                        placeholder="Office_Guest_WiFi"
                                        value={wifi.ssid}
                                        onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field">
                                    <label htmlFor="qr-wifi-enc">Security</label>
                                    <select
                                        id="qr-wifi-enc"
                                        value={wifi.encryption}
                                        onChange={(e) => setWifi({ ...wifi, encryption: e.target.value })}
                                    >
                                        <option value="WPA">WPA / WPA2 / WPA3</option>
                                        <option value="WEP">WEP</option>
                                        <option value="nopass">No Password</option>
                                    </select>
                                </div>
                                {wifi.encryption !== 'nopass' && (
                                    <div className="qr-field qr-field-span">
                                        <label htmlFor="qr-wifi-pass">Password</label>
                                        <input
                                            id="qr-wifi-pass"
                                            type="text"
                                            placeholder="Enter Wi-Fi password"
                                            value={wifi.password}
                                            onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                                        />
                                    </div>
                                )}
                                <label className="qr-checkbox qr-field-span">
                                    <input
                                        type="checkbox"
                                        checked={wifi.hidden}
                                        onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })}
                                    />
                                    <span>Hidden Wi-Fi network</span>
                                </label>
                            </div>
                        )}

                        {activeType === 'whatsapp' && (
                            <div className="qr-form-grid">
                                <div className="qr-field qr-field-span">
                                    <label htmlFor="qr-wa-phone">Phone Number (with country code)</label>
                                    <input
                                        id="qr-wa-phone"
                                        type="tel"
                                        placeholder="15551234567"
                                        value={whatsapp.phone}
                                        onChange={(e) => setWhatsapp({ ...whatsapp, phone: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field qr-field-span">
                                    <label htmlFor="qr-wa-msg">Pre-filled Message (Optional)</label>
                                    <textarea
                                        id="qr-wa-msg"
                                        rows={2}
                                        placeholder="Hi! I'd like to know more..."
                                        value={whatsapp.message}
                                        onChange={(e) => setWhatsapp({ ...whatsapp, message: e.target.value })}
                                    />
                                </div>
                            </div>
                        )}

                        {activeType === 'email' && (
                            <div className="qr-form-grid">
                                <div className="qr-field">
                                    <label htmlFor="qr-em-to">Recipient Email</label>
                                    <input
                                        id="qr-em-to"
                                        type="email"
                                        placeholder="hello@example.com"
                                        value={emailData.to}
                                        onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field">
                                    <label htmlFor="qr-em-sub">Subject</label>
                                    <input
                                        id="qr-em-sub"
                                        type="text"
                                        placeholder="Quick inquiry"
                                        value={emailData.subject}
                                        onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                                    />
                                </div>
                                <div className="qr-field qr-field-span">
                                    <label htmlFor="qr-em-body">Message</label>
                                    <textarea
                                        id="qr-em-body"
                                        rows={2}
                                        placeholder="Write an optional message..."
                                        value={emailData.body}
                                        onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                                    />
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="qr-panel">
                        <div className="qr-panel-head">
                            <h2>2. QR Design &amp; Customization</h2>
                            <span className="qr-pill-muted">Error Correction: {effectiveLevel}</span>
                        </div>

                        <div className="qr-subsection">
                            <span className="qr-sublabel">QR Design Style</span>
                            <div className="qr-template-grid" role="radiogroup" aria-label="QR design template">
                                {QR_TEMPLATES.map((tpl) => {
                                    const active = templateId === tpl.id;
                                    return (
                                        <button
                                            key={tpl.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            className={`qr-template-card ${active ? 'active' : ''}`}
                                            onClick={() => handleSelectTemplate(tpl)}
                                        >
                                            <span className="qr-template-thumb">
                                                <QrDesignPreview
                                                    templateId={tpl.id}
                                                    value="https://wittools.vercel.app"
                                                    fgColor={tpl.fgColor}
                                                    bgColor={tpl.bgColor}
                                                    cornerColor={tpl.cornerColor}
                                                    dotStyle={tpl.dotStyle}
                                                    cornerStyle={tpl.cornerStyle}
                                                    errorLevel="M"
                                                    topText={tpl.topText}
                                                    bottomText={tpl.bottomText}
                                                    size={84}
                                                    uid={`thumb-${tpl.id}`}
                                                />
                                            </span>
                                            <span className="qr-template-name">{tpl.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="qr-subsection">
                            <span className="qr-sublabel">QR Pattern (Dots Style)</span>
                            <div className="qr-style-grid" role="radiogroup" aria-label="QR dot pattern">
                                {QR_DOT_STYLES.map((style) => {
                                    const active = dotStyle === style.id;
                                    return (
                                        <button
                                            key={style.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            className={`qr-style-chip ${active ? 'active' : ''}`}
                                            onClick={() => setDotStyle(style.id)}
                                        >
                                            <PatternGlyph id={style.id} />
                                            <span>{style.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="qr-subsection">
                            <span className="qr-sublabel">Corner Design (Finder Eyes)</span>
                            <div className="qr-style-grid qr-style-grid--4" role="radiogroup" aria-label="QR corner eye style">
                                {QR_CORNER_STYLES.map((corner) => {
                                    const active = cornerStyle === corner.id;
                                    return (
                                        <button
                                            key={corner.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={active}
                                            className={`qr-style-chip ${active ? 'active' : ''}`}
                                            onClick={() => setCornerStyle(corner.id)}
                                        >
                                            <CornerGlyph id={corner.id} />
                                            <span>{corner.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="qr-subsection">
                            <span className="qr-sublabel">Color Presets</span>
                            <div className="qr-presets-row">
                                {COLOR_PRESETS.map((preset) => {
                                    const active = fgColor.toLowerCase() === preset.fg && bgColor.toLowerCase() === preset.bg;
                                    return (
                                        <button
                                            key={preset.name}
                                            type="button"
                                            className={`qr-preset-chip ${active ? 'active' : ''}`}
                                            onClick={() => {
                                                setFgColor(preset.fg);
                                                setBgColor(preset.bg);
                                                setCornerColor(preset.fg);
                                            }}
                                        >
                                            <span className="qr-swatch" style={{ backgroundColor: preset.fg }} />
                                            {preset.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="qr-custom-row qr-custom-row--4">
                            <div className="qr-field">
                                <label htmlFor="qr-fg-color">QR Color</label>
                                <div className="qr-color-box">
                                    <input
                                        id="qr-fg-color"
                                        type="color"
                                        value={fgColor}
                                        onChange={(e) => {
                                            const next = e.target.value;
                                            setFgColor(next);
                                            if (cornerColor === fgColor) setCornerColor(next);
                                        }}
                                    />
                                    <span>{fgColor.toUpperCase()}</span>
                                </div>
                            </div>

                            <div className="qr-field">
                                <label htmlFor="qr-corner-color">Corner Color</label>
                                <div className="qr-color-box">
                                    <input
                                        id="qr-corner-color"
                                        type="color"
                                        value={cornerColor}
                                        onChange={(e) => setCornerColor(e.target.value)}
                                    />
                                    <span>{cornerColor.toUpperCase()}</span>
                                </div>
                            </div>

                            <div className="qr-field">
                                <label htmlFor="qr-bg-color">Background</label>
                                <div className="qr-color-box">
                                    <input
                                        id="qr-bg-color"
                                        type="color"
                                        value={bgColor}
                                        onChange={(e) => setBgColor(e.target.value)}
                                    />
                                    <span>{bgColor.toUpperCase()}</span>
                                </div>
                            </div>

                            <div className="qr-field">
                                <label htmlFor="qr-ec-level">Error Correction</label>
                                <select
                                    id="qr-ec-level"
                                    value={effectiveLevel}
                                    disabled={Boolean(logoSrc)}
                                    onChange={(e) => setErrorLevel(e.target.value)}
                                >
                                    <option value="L">Low (7%)</option>
                                    <option value="M">Medium (15%)</option>
                                    <option value="Q">Quartile (25%)</option>
                                    <option value="H">High (30%)</option>
                                </select>
                            </div>
                        </div>

                        {activeTemplate.kind !== 'classic' && (
                            <div className="qr-subsection">
                                <div className="qr-panel-head">
                                    <span className="qr-sublabel">Design Frame Colors</span>
                                    <button type="button" className="qr-text-btn" onClick={handleResetDesignColors}>
                                        Reset Colors
                                    </button>
                                </div>

                                <div className="qr-custom-row qr-custom-row--flush">
                                    <div className="qr-field">
                                        <label htmlFor="qr-frame-color">Frame Color</label>
                                        <div className="qr-color-box">
                                            <input
                                                id="qr-frame-color"
                                                type="color"
                                                value={frameColor}
                                                onChange={(e) => setFrameColor(e.target.value)}
                                            />
                                            <span>{frameColor.toUpperCase()}</span>
                                        </div>
                                    </div>

                                    <div className="qr-field">
                                        <label htmlFor="qr-frame-accent">
                                            {activeTemplate.kind === 'gradient-square' ? 'Gradient End' : 'Ring / Accent'}
                                        </label>
                                        <div className="qr-color-box">
                                            <input
                                                id="qr-frame-accent"
                                                type="color"
                                                value={frameAccentColor}
                                                onChange={(e) => setFrameAccentColor(e.target.value)}
                                            />
                                            <span>{frameAccentColor.toUpperCase()}</span>
                                        </div>
                                    </div>

                                    <div className="qr-field">
                                        <label htmlFor="qr-frame-text-color">Frame Text</label>
                                        <div className="qr-color-box">
                                            <input
                                                id="qr-frame-text-color"
                                                type="color"
                                                value={frameTextColor}
                                                onChange={(e) => setFrameTextColor(e.target.value)}
                                            />
                                            <span>{frameTextColor.toUpperCase()}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTemplate.kind !== 'classic' && (
                            <div className="qr-subsection">
                                <label htmlFor="qr-top-label" className="qr-sublabel">
                                    Top Frame Text
                                </label>
                                <input
                                    id="qr-top-label"
                                    type="text"
                                    className="qr-frame-input qr-frame-input--flush"
                                    maxLength={24}
                                    placeholder="Brand or heading text"
                                    value={topFrameText}
                                    onChange={(e) => setTopFrameText(e.target.value)}
                                />
                            </div>
                        )}

                        <div className="qr-subsection">
                            <span className="qr-sublabel">Bottom Frame Label (Call to Action)</span>
                            <div className="qr-frame-chips">
                                {FRAME_PRESETS.map((label) => {
                                    const display = label || 'No Text';
                                    const active = frameText === label;
                                    return (
                                        <button
                                            key={display}
                                            type="button"
                                            className={`qr-mini-chip ${active ? 'active' : ''}`}
                                            onClick={() => setFrameText(label)}
                                        >
                                            {display}
                                        </button>
                                    );
                                })}
                            </div>
                            <input
                                type="text"
                                className="qr-frame-input"
                                maxLength={26}
                                placeholder="Custom label (leave empty to hide)"
                                value={frameText}
                                onChange={(e) => setFrameText(e.target.value)}
                                aria-label="Bottom frame label text"
                            />
                        </div>

                        <div className="qr-subsection">
                            <div className="qr-panel-head">
                                <span className="qr-sublabel">Center Logo (Optional)</span>
                                {logoSrc && (
                                    <button type="button" className="qr-text-btn" onClick={handleRemoveLogo}>
                                        Remove Logo
                                    </button>
                                )}
                            </div>

                            <input
                                ref={logoInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                                className="qr-hidden-input"
                                onChange={handleLogoUpload}
                                id="qr-logo-upload"
                            />
                            <label htmlFor="qr-logo-upload" className="qr-upload-zone">
                                {logoSrc ? (
                                    <span className="qr-upload-preview">
                                        <img src={logoSrc} alt="Uploaded logo" />
                                        <span>{logoName || 'Logo active'} — Click to change</span>
                                    </span>
                                ) : (
                                    <span>Choose Logo Image (PNG, JPG, SVG)</span>
                                )}
                            </label>
                            <p className="qr-hint">
                                Adding a logo automatically locks Error Correction to Level H for reliable scanning.
                            </p>
                        </div>
                    </section>
                </div>

                {/* Right Column: Sticky Live Preview & Browser History */}
                <aside className="qr-preview-col">
                    <section className="qr-panel qr-preview-panel">
                        <div className="qr-panel-head">
                            <span className="qr-preview-kicker">LIVE PREVIEW · {activeTemplate.name.toUpperCase()}</span>
                            <span className={`qr-status-pill ${isReady ? 'ready' : 'empty'}`}>
                                <span className="qr-status-dot" />
                                {isReady ? 'Ready' : 'Enter data'}
                            </span>
                        </div>

                        <div className="qr-stage">
                            {isReady ? (
                                <QrDesignPreview
                                    svgRef={previewSvgRef}
                                    templateId={templateId}
                                    value={qrValue}
                                    fgColor={fgColor}
                                    bgColor={bgColor}
                                    cornerColor={cornerColor}
                                    dotStyle={dotStyle}
                                    cornerStyle={cornerStyle}
                                    frameColor={frameColor}
                                    frameAccentColor={frameAccentColor}
                                    frameTextColor={frameTextColor}
                                    errorLevel={effectiveLevel}
                                    topText={topFrameText}
                                    bottomText={trimmedFrameText}
                                    logoSrc={logoSrc}
                                    size={276}
                                    uid="main"
                                />
                            ) : (
                                <div className="qr-empty-stage">
                                    <p>Enter a link, text, or details on the left to generate your QR code live.</p>
                                </div>
                            )}
                        </div>

                        <div className="qr-export-actions">
                            <button
                                type="button"
                                className="qr-btn-download"
                                disabled={!isReady}
                                onClick={handleDownloadPng}
                            >
                                Download High-Res PNG
                            </button>

                            <div className="qr-export-row">
                                <button type="button" className="qr-btn-sub" disabled={!isReady} onClick={handleDownloadSvg}>
                                    SVG
                                </button>
                                <button type="button" className="qr-btn-sub" disabled={!isReady} onClick={handleCopyImage}>
                                    Copy
                                </button>
                                <button type="button" className="qr-btn-sub" disabled={!isReady} onClick={handlePrint}>
                                    Print
                                </button>
                                <button type="button" className="qr-btn-sub" disabled={!isReady} onClick={handleSaveLocal}>
                                    Save
                                </button>
                            </div>
                        </div>
                    </section>

                    <section className="qr-panel qr-saved-panel">
                        <div className="qr-panel-head">
                            <h3>Saved in Browser</h3>
                            <span className="qr-pill-muted">{savedItems.length}</span>
                        </div>

                        {savedItems.length === 0 ? (
                            <p className="qr-saved-empty">
                                Click <strong>Save</strong> above to keep quick presets in your browser for later.
                            </p>
                        ) : (
                            <ul className="qr-saved-list">
                                {savedItems.map((item) => (
                                    <li key={item.id} className="qr-saved-item">
                                        <button
                                            type="button"
                                            className="qr-saved-load"
                                            onClick={() => handleLoadSaved(item)}
                                            title={item.value}
                                        >
                                            <span className="qr-swatch" style={{ backgroundColor: item.fgColor || '#000000' }} />
                                            <span className="qr-saved-label">{item.label || item.value}</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="qr-saved-del"
                                            onClick={() => handleDeleteSaved(item.id)}
                                            aria-label="Delete saved QR"
                                        >
                                            ×
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
};

export default QrGenerator;
