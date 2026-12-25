
import { TOOL_ICON_URLS } from './iconUrls';

const imgIconStyle = {
    width: '24px',
    height: '24px',
    objectFit: 'contain',
    display: 'block',
};

export const IconMerge = (props) => (
    <img src={TOOL_ICON_URLS['pdf-merge']} alt="Merge PDF" style={imgIconStyle} {...props} />
);

export const IconPdfArranger = (props) => (
    <img src={TOOL_ICON_URLS['pdf-page-arranger']} alt="PDF Page Arranger" style={imgIconStyle} {...props} />
);

export const IconSplit = (props) => (
    <img src={TOOL_ICON_URLS['pdf-split']} alt="Split PDF" style={imgIconStyle} {...props} />
);

export const IconPdfCompressor = (props) => (
    <img src={TOOL_ICON_URLS['pdf-compressor']} alt="Compress PDF" style={imgIconStyle} {...props} />
);

export const IconCompress = (props) => (
    <img src={TOOL_ICON_URLS['img-compressor']} alt="Compress" style={imgIconStyle} {...props} />
);

export const IconImgCompressor = IconCompress;

export const IconImgOptimizer = (props) => (
    <img src={TOOL_ICON_URLS['img-optimizer']} alt="Image Optimizer" style={imgIconStyle} {...props} />
);

export const IconImgGenerator = (props) => (
    <img src={TOOL_ICON_URLS['img-generator']} alt="AI Image Generator" style={imgIconStyle} {...props} />
);

export const IconColorExtractor = (props) => (
    <img src={TOOL_ICON_URLS['img-color-extractor']} alt="Image Color Extractor" style={imgIconStyle} {...props} />
);

export const IconImgResizer = (props) => (
    <img src={TOOL_ICON_URLS['img-resizer']} alt="Image Resizer" style={imgIconStyle} {...props} />
);

export const IconSvgGenerator = (props) => (
    <img src={TOOL_ICON_URLS['svg-generator']} alt="SVG Wave & Pattern Studio" style={imgIconStyle} {...props} />
);

export const IconInvoiceGenerator = (props) => (
    <img src={TOOL_ICON_URLS['invoice-generator']} alt="Invoice Generator" style={imgIconStyle} {...props} />
);

export const IconMarkdownStudio = (props) => (
    <img src={TOOL_ICON_URLS['markdown-studio']} alt="Markdown Generator and Viewer" style={imgIconStyle} {...props} />
);

export const IconMetadataEditor = (props) => (
    <img src={TOOL_ICON_URLS['metadata-editor']} alt="Metadata Editor" style={imgIconStyle} {...props} />
);

export const IconMetadataRemover = (props) => (
    <img src={TOOL_ICON_URLS['metadata-remover']} alt="Metadata Remover" style={imgIconStyle} {...props} />
);

export const IconMetadataViewer = (props) => (
    <img src={TOOL_ICON_URLS['metadata-viewer']} alt="Metadata Viewer" style={imgIconStyle} {...props} />
);

export const IconPassportPhoto = (props) => (
    <img src={TOOL_ICON_URLS['passport-photo-maker']} alt="Passport Photo Maker" style={imgIconStyle} {...props} />
);

export const IconWitPin = (props) => (
    <img src={TOOL_ICON_URLS.witpin} alt="WitPin" style={imgIconStyle} {...props} />
);

export const IconDoc = (props) => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
);

export const IconPdfToWord = (props) => (
    <img src={TOOL_ICON_URLS['pdf-to-word']} alt="PDF to Word" style={imgIconStyle} {...props} />
);

export const IconPptToPdf = (props) => (
    <img src={TOOL_ICON_URLS['ppt-to-pdf']} alt="PowerPoint to PDF" style={imgIconStyle} {...props} />
);

export const IconBgRemover = (props) => (
    <img src={TOOL_ICON_URLS['bg-remover']} alt="Remove BG" style={imgIconStyle} {...props} />
);

export const IconImgUpscaler = (props) => (
    <img src={TOOL_ICON_URLS['img-upscaler']} alt="Image Upscaler" style={imgIconStyle} {...props} />
);

export const IconImgToPdf = (props) => (
    <img src={TOOL_ICON_URLS['img-to-pdf']} alt="Image to PDF" style={imgIconStyle} {...props} />
);

export const IconPdfToImg = (props) => (
    <img src={TOOL_ICON_URLS['pdf-to-img']} alt="PDF to Image" style={imgIconStyle} {...props} />
);

export const IconImgConverter = (props) => (
    <img src={TOOL_ICON_URLS['img-converter']} alt="Image Converter" style={imgIconStyle} {...props} />
);

export const IconPngToWebp = (props) => (
    <img src={TOOL_ICON_URLS['png-to-webp']} alt="PNG to WEBP" style={imgIconStyle} {...props} />
);

export const IconPdfToMarkdown = (props) => (
    <img src={TOOL_ICON_URLS['pdf-to-markdown']} alt="PDF to Markdown" style={imgIconStyle} {...props} />
);

export const IconWordToPdf = (props) => (
    <img src={TOOL_ICON_URLS['word-to-pdf']} alt="Word to PDF" style={imgIconStyle} {...props} />
);

export const IconPdf = (props) => (
    <svg width="24" height="24" viewBox="0 0 400 400" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
        <path d="M325,105H250a5,5,0,0,1-5-5V25a5,5,0,0,1,10,0V95h70a5,5,0,0,1,0,10Z" />
        <path d="M325,154.83a5,5,0,0,1-5-5V102.07L247.93,30H100A20,20,0,0,0,80,50v98.17a5,5,0,0,1-10,0V50a30,30,0,0,1,30-30H250a5,5,0,0,1,3.54,1.46l75,75A5,5,0,0,1,330,100v49.83A5,5,0,0,1,325,154.83Z" />
        <path d="M300,380H100a30,30,0,0,1-30-30V275a5,5,0,0,1,10,0v75a20,20,0,0,0,20,20H300a20,20,0,0,0,20-20V275a5,5,0,0,1,10,0v75A30,30,0,0,1,300,380Z" />
        <path d="M275,280H125a5,5,0,0,1,0-10H275a5,5,0,0,1,0,10Z" />
        <path d="M200,330H125a5,5,0,0,1,0-10h75a5,5,0,0,1,0,10Z" />
        <path d="M325,280H75a30,30,0,0,1-30-30V173.17a30,30,0,0,1,30-30h.2l250,1.66a30.09,30.09,0,0,1,29.81,30V250A30,30,0,0,1,325,280ZM75,153.17a20,20,0,0,0-20,20V250a20,20,0,0,0,20,20H325a20,20,0,0,0,20-20V174.83a20.06,20.06,0,0,0-19.88-20l-250-1.66Z" />
        <path d="M145,236h-9.61V182.68h21.84q9.34,0,13.85,4.71a16.37,16.37,0,0,1-.37,22.95,17.49,17.49,0,0,1-12.38,4.53H145Zm0-29.37h11.37q4.45,0,6.8-2.19a7.58,7.58,0,0,0,2.34-5.82,8,8,0,0,0-2.17-5.62q-2.17-2.34-7.83-2.34H145Z" />
        <path d="M183,236V182.68H202.7q10.9,0,17.5,7.71t6.6,19q0,11.33-6.8,18.95T200.55,236Zm9.88-7.85h8a14.36,14.36,0,0,0,10.94-4.84q4.49-4.84,4.49-14.41a21.91,21.91,0,0,0-3.93-13.22,12.22,12.22,0,0,0-10.37-5.41h-9.14Z" />
        <path d="M245.59,236H235.7V182.68h33.71v8.24H245.59v14.57h18.75v8H245.59Z" />
    </svg>
);

export const IconImage = (props) => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
    </svg>
);

export const IconPageNum = (props) => (
    <img src={TOOL_ICON_URLS['pdf-page-number']} alt="Add Page Numbers" style={imgIconStyle} {...props} />
);

export const IconWatermark = (props) => (
    <img src={TOOL_ICON_URLS.watermark} alt="Watermark" style={imgIconStyle} {...props} />
);

export const IconLock = (props) => (
    <img src={TOOL_ICON_URLS['pdf-security']} alt="PDF Lock & Unlock" style={imgIconStyle} {...props} />
);

export const IconCrop = IconImgResizer;

export const IconQr = (props) => (
    <img src={TOOL_ICON_URLS['qr-generator']} alt="QR Generator" style={imgIconStyle} {...props} />
);

export const IconCloud = (props) => (
    <img src={TOOL_ICON_URLS['google-drive-downloader']} alt="Google Drive Direct Link" style={imgIconStyle} {...props} />
);

export const IconVideo = (props) => (
    <img src={TOOL_ICON_URLS['yt-screenshot']} alt="Video Screenshot" style={imgIconStyle} {...props} />
);

export const UserIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" width="24" height="24" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
);

export const WitcetIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" width="24" height="24" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9s-2.015-9-4.5-9m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 18c-5.922 0-9-7-9-9s3.078-9 9-9 9 7 9 9-3.078 9-9 9z" />
    </svg>
);

export const ScreelyIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" width="24" height="24" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316A2.192 2.192 0 0014.502 4h-5c-.75 0-1.42.424-1.785 1.077l-.89 1.098zM12 15.75a3 3 0 100-6 3 3 0 000 6z" />
    </svg>
);

export const IconShopify = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="24" height="24" {...props}>
        <path fill="#7cb342" d="M37.216,11.78c-0.023-0.211-0.211-0.305-0.351-0.305s-3.21-0.234-3.21-0.234s-2.132-2.132-2.39-2.343c-0.234-0.234-0.68-0.164-0.867-0.117c-0.023,0-0.469,0.141-1.195,0.375c-0.726-2.086-1.968-3.984-4.194-3.984h-0.211C24.187,4.375,23.391,4,22.735,4c-5.155,0-7.639,6.444-8.412,9.725c-2.015,0.633-3.445,1.054-3.609,1.125c-1.125,0.351-1.148,0.375-1.289,1.429c-0.117,0.797-3.046,23.456-3.046,23.456L29.179,44l12.373-2.671C41.575,41.282,37.24,11.991,37.216,11.78z M27.937,9.483c-0.562,0.164-1.242,0.375-1.921,0.609V9.671c0-1.265-0.164-2.296-0.469-3.117C26.718,6.695,27.445,7.984,27.937,9.483L27.937,9.483z M24.117,6.812c0.305,0.797,0.516,1.922,0.516,3.468v0.234c-1.265,0.398-2.601,0.797-3.984,1.242C21.422,8.804,22.899,7.351,24.117,6.812L24.117,6.812z M22.617,5.359c0.234,0,0.469,0.094,0.656,0.234c-1.664,0.773-3.421,2.718-4.148,6.655	c-1.101,0.351-2.156,0.656-3.163,0.984C16.806,10.233,18.915,5.359,22.617,5.359z"></path>
        <path fill="#558b2f" d="M36.865,11.428c-0.141,0-3.21-0.234-3.21-0.234s-2.132-2.132-2.39-2.343C31.17,8.757,31.053,8.71,30.96,8.71L29.249,44l12.373-2.671c0,0-4.335-29.338-4.359-29.549C37.169,11.569,37.005,11.475,36.865,11.428z"></path>
        <path fill="#fff" d="M24.792,18.593l-1.475,4.449c0,0-1.337-0.715-2.927-0.715c-2.374,0-2.489,1.498-2.489,1.867c0,2.028,5.301,2.812,5.301,7.583c0,3.757-2.374,6.177-5.578,6.177c-3.872,0-5.808-2.397-5.808-2.397l1.037-3.411c0,0,2.028,1.752,3.734,1.752c1.129,0,1.59-0.876,1.59-1.521c0-2.651-4.333-2.766-4.333-7.145c0-3.665,2.628-7.214,7.952-7.214C23.777,17.994,24.792,18.593,24.792,18.593z"></path>
    </svg>
);
export const ShopifyIcon = IconShopify;

export const ChromeIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24" {...props}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" />
        <path d="M12 8c2.2 0 4 1.8 4 4" />
        <path d="M12 2v6" />
        <path d="M12 16v6" />
        <path d="M2 12h6" />
        <path d="M16 12h6" />
    </svg>
);

export const IconChatgpt = (props) => (
    <img src={TOOL_ICON_URLS['chatgpt-tools']} alt="ChatGPT Secret Codes" style={imgIconStyle} {...props} />
);
export const ChatGPTIcon = IconChatgpt;

export const IconSkills = (props) => (
    <img src={TOOL_ICON_URLS['useful-skills']} alt="Useful Skills" style={imgIconStyle} {...props} />
);
