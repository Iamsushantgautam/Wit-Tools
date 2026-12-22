import { useState, useRef } from 'react';
import './GooglDriveLinkConvertTODownoaldable.css';

const SAMPLE_LINKS = [
    'https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view?usp=sharing',
    'https://docs.google.com/document/d/1DocExampleId123456/edit',
    'https://docs.google.com/spreadsheets/d/1SheetExampleId789/edit'
].join('\n');

const parseDriveLinks = (rawInput) => {
    const lines = rawInput
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    return lines.map((link, idx) => {
        const driveFileMatch = link.match(
            /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#\s]*&)?id=))([a-zA-Z0-9_-]+)/
        );
        const docsMatch = link.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
        const sheetsMatch = link.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
        const slidesMatch = link.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
        const folderMatch = link.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/);

        if (driveFileMatch) {
            const fileId = driveFileMatch[1];
            return {
                id: `${idx}-${fileId}`,
                original: link,
                type: 'file',
                typeName: 'Google Drive File',
                downloads: [
                    { label: 'Direct Download', url: `https://drive.google.com/uc?export=download&id=${fileId}` }
                ]
            };
        }
        if (docsMatch) {
            const docId = docsMatch[1];
            return {
                id: `${idx}-${docId}`,
                original: link,
                type: 'doc',
                typeName: 'Google Document',
                downloads: [
                    { label: 'Download PDF', url: `https://docs.google.com/document/d/${docId}/export?format=pdf` },
                    { label: 'Download Word (DOCX)', url: `https://docs.google.com/document/d/${docId}/export?format=docx` }
                ]
            };
        }
        if (sheetsMatch) {
            const sheetId = sheetsMatch[1];
            return {
                id: `${idx}-${sheetId}`,
                original: link,
                type: 'sheet',
                typeName: 'Google Spreadsheet',
                downloads: [
                    { label: 'Download PDF', url: `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=pdf` },
                    { label: 'Download Excel (XLSX)', url: `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx` }
                ]
            };
        }
        if (slidesMatch) {
            const slideId = slidesMatch[1];
            return {
                id: `${idx}-${slideId}`,
                original: link,
                type: 'slide',
                typeName: 'Google Presentation',
                downloads: [
                    { label: 'Download PDF', url: `https://docs.google.com/presentation/d/${slideId}/export?format=pdf` },
                    { label: 'Download PowerPoint (PPTX)', url: `https://docs.google.com/presentation/d/${slideId}/export?format=pptx` }
                ]
            };
        }
        if (folderMatch) {
            return {
                id: `${idx}-folder`,
                original: link,
                type: 'invalid',
                typeName: 'Folder Link',
                error: 'Google Drive folders cannot be converted into a single direct file download link.',
                downloads: []
            };
        }
        return {
            id: `${idx}-invalid`,
            original: link,
            type: 'invalid',
            typeName: 'Invalid Link',
            error: 'Unable to extract a Google Drive, Docs, Sheets, or Slides ID from this URL.',
            downloads: []
        };
    });
};

const GooglDriveLinkConvertTODownoaldable = () => {
    const [inputText, setInputText] = useState('');
    const [results, setResults] = useState([]);
    const [copySuccessKey, setCopySuccessKey] = useState('');
    const [copyAllSuccess, setCopyAllSuccess] = useState(false);
    const [statusNote, setStatusNote] = useState('');

    const statusTimerRef = useRef(null);
    const copyTimerRef = useRef(null);

    const notify = (msg) => {
        setStatusNote(msg);
        window.clearTimeout(statusTimerRef.current);
        statusTimerRef.current = window.setTimeout(() => setStatusNote(''), 2400);
    };

    const lineCount = inputText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean).length;

    const validCount = results.filter((r) => r.type !== 'invalid').length;

    const handlePasteClipboard = async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (!text.trim()) {
                notify('Clipboard is empty');
                return;
            }
            setInputText(text);
            setResults(parseDriveLinks(text));
            notify('Pasted & converted');
        } catch {
            notify('Clipboard permission blocked — paste manually');
        }
    };

    const handleGenerate = () => {
        if (!inputText.trim()) return;
        setResults(parseDriveLinks(inputText));
    };

    const handleLoadSample = () => {
        setInputText(SAMPLE_LINKS);
        setResults(parseDriveLinks(SAMPLE_LINKS));
    };

    const handleCopyLink = async (text, key) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopySuccessKey(key);
            window.clearTimeout(copyTimerRef.current);
            copyTimerRef.current = window.setTimeout(() => setCopySuccessKey(''), 1800);
        } catch {
            notify('Failed to copy link');
        }
    };

    const handleCopyAll = async () => {
        const allUrls = results
            .filter((r) => r.type !== 'invalid')
            .flatMap((r) => r.downloads.map((d) => d.url))
            .join('\n');

        if (!allUrls) return;
        try {
            await navigator.clipboard.writeText(allUrls);
            setCopyAllSuccess(true);
            window.setTimeout(() => setCopyAllSuccess(false), 1800);
        } catch {
            notify('Failed to copy links');
        }
    };

    const handleReset = () => {
        setInputText('');
        setResults([]);
        setCopySuccessKey('');
        setCopyAllSuccess(false);
    };

    return (
        <div className="gd-studio">
            <div className="gd-workspace">
                {results.length === 0 ? (
                    <section className="gd-info-open">
                        <div className="gd-info-hero">
                            <span className="gd-header-badge">INSTANT · CLIENT-SIDE</span>
                            <h1 className="gd-title">Google Drive Link to Direct Download</h1>
                            <p className="gd-subtitle">
                                Convert Google Drive, Docs, Sheets, and Slides sharing URLs into instant direct download links.
                            </p>
                        </div>

                        <ol className="gd-steps">
                            <li>
                                <span className="gd-step-num">1</span>
                                <div>
                                    <strong>Set Drive access to public</strong>
                                    <p>In Google Drive, set sharing to <em>Anyone with the link</em> so direct downloads work without login prompts.</p>
                                </div>
                            </li>
                            <li>
                                <span className="gd-step-num">2</span>
                                <div>
                                    <strong>Paste one or multiple URLs</strong>
                                    <p>Add Drive, Docs, Sheets, or Slides sharing links (one per line) in the box on the right.</p>
                                </div>
                            </li>
                            <li>
                                <span className="gd-step-num">3</span>
                                <div>
                                    <strong>Download or copy instantly</strong>
                                    <p>Your converted direct download links will replace this guide here on the left.</p>
                                </div>
                            </li>
                        </ol>
                    </section>
                ) : (
                    <section className="gd-results-open">
                        <div className="gd-panel-head">
                            <div className="gd-results-title">
                                <h2>Direct Download Links</h2>
                                <span className="gd-count-pill">
                                    {validCount} ready
                                </span>
                            </div>
                            <button
                                type="button"
                                className="gd-btn-copy-all"
                                onClick={handleCopyAll}
                                disabled={validCount === 0}
                            >
                                {copyAllSuccess ? 'Copied All!' : 'Copy All'}
                            </button>
                        </div>

                        <div className="gd-results-list">
                            {results.map((item) => (
                                <article key={item.id} className={`gd-result-card gd-type-${item.type}`}>
                                    <div className="gd-result-top">
                                        <span className={`gd-badge gd-badge-${item.type}`}>{item.typeName}</span>
                                        <span className="gd-source-url" title={item.original}>
                                            {item.original}
                                        </span>
                                    </div>

                                    {item.type === 'invalid' ? (
                                        <p className="gd-error-text">{item.error}</p>
                                    ) : (
                                        <div className="gd-download-list">
                                            {item.downloads.map((dl, dlIdx) => {
                                                const key = `${item.id}-${dlIdx}`;
                                                const copied = copySuccessKey === key;
                                                return (
                                                    <div key={key} className="gd-download-row">
                                                        <div className="gd-download-meta">
                                                            <span className="gd-dl-label">{dl.label}</span>
                                                            <span className="gd-dl-url" title={dl.url}>
                                                                {dl.url}
                                                            </span>
                                                        </div>
                                                        <div className="gd-dl-actions">
                                                            <a
                                                                href={dl.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="gd-dl-btn gd-dl-btn-open"
                                                            >
                                                                Open
                                                            </a>
                                                            <button
                                                                type="button"
                                                                className={`gd-dl-btn gd-dl-btn-copy ${copied ? 'copied' : ''}`}
                                                                onClick={() => handleCopyLink(dl.url, key)}
                                                            >
                                                                {copied ? 'Copied!' : 'Copy'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>
                )}

                <section className={`gd-panel gd-input-panel ${results.length === 0 ? 'gd-input-mobile-first' : ''}`}>
                    <div className="gd-panel-head">
                        <h2>Paste Sharing Links</h2>
                        <div className="gd-head-actions">
                            {statusNote && (
                                <span className="gd-toast" role="status">
                                    {statusNote}
                                </span>
                            )}
                            <span className="gd-count-pill">
                                {lineCount} {lineCount === 1 ? 'link' : 'links'}
                            </span>
                            {inputText && (
                                <button type="button" className="gd-text-btn" onClick={handleReset}>
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="gd-field">
                        <label htmlFor="gd-links-input">Google Drive / Docs / Sheets / Slides URLs (one per line)</label>
                        <textarea
                            id="gd-links-input"
                            className="gd-textarea"
                            rows={4}
                            placeholder={'https://drive.google.com/file/d/FILE_ID/view?usp=sharing\nhttps://docs.google.com/document/d/DOC_ID/edit'}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                        />
                    </div>

                    <div className="gd-actions">
                        <button
                            type="button"
                            className="gd-btn-primary"
                            onClick={handleGenerate}
                            disabled={!inputText.trim()}
                        >
                            Generate Direct Links
                        </button>
                        <button type="button" className="gd-btn-secondary" onClick={handlePasteClipboard}>
                            Paste Clipboard
                        </button>
                        <button type="button" className="gd-btn-ghost" onClick={handleLoadSample}>
                            Try Sample
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default GooglDriveLinkConvertTODownoaldable;
