import internalTools from './internalTools.json';
import shopifyTools from './shopifyTools.json';
import chromeExtensions from './chromeExtensions.json';
import usefulExtensions from './UsefullChromeExtensions.json';
import usefulWebsites from './usefulWebsites.json';
import myOwnWebsites from './myOwnWebsites.json';
import { TOOL_ICON_URLS } from '../components/Common/iconUrls';
import {
    IconMerge,
    IconPdfArranger,
    IconSplit,
    IconCompress,
    IconPdfCompressor,
    IconImgCompressor,
    IconImgOptimizer,
    IconImgGenerator,
    IconColorExtractor,
    IconImgResizer,
    IconPassportPhoto,
    IconSvgGenerator,
    IconInvoiceGenerator,
    IconMarkdownStudio,
    IconMetadataEditor,
    IconMetadataRemover,
    IconMetadataViewer,
    IconWitPin,
    IconDoc,
    IconPdfToWord,
    IconPptToPdf,
    IconBgRemover,
    IconImgUpscaler,
    IconImgToPdf,
    IconPdfToImg,
    IconImgConverter,
    IconPngToWebp,
    IconPdfToMarkdown,
    IconWordToPdf,
    IconPdf,
    IconImage,
    IconPageNum,
    IconWatermark,
    IconLock,
    IconCrop,
    IconQr,
    IconCloud,
    IconVideo,
    UserIcon,
    WitcetIcon,
    ScreelyIcon,
    ShopifyIcon,
    ChromeIcon,
    IconChatgpt,
    IconSkills
} from '../components/Common/Icons';

const iconMap = {
    witpin: <IconWitPin className="tool-favicon" style={{ width: '100%', height: '100%' }} />,
    IconWitPin: <IconWitPin />,
    IconMerge: <IconMerge />,
    IconPdfArranger: <IconPdfArranger />,
    IconSplit: <IconSplit />,
    IconCompress: <IconCompress />,
    IconPdfCompressor: <IconPdfCompressor />,
    IconImgCompressor: <IconImgCompressor />,
    IconImgOptimizer: <IconImgOptimizer />,
    IconImgGenerator: <IconImgGenerator />,
    IconColorExtractor: <IconColorExtractor />,
    IconImgResizer: <IconImgResizer />,
    IconPassportPhoto: <IconPassportPhoto />,
    IconSvgGenerator: <IconSvgGenerator />,
    IconInvoiceGenerator: <IconInvoiceGenerator />,
    IconMarkdownStudio: <IconMarkdownStudio />,
    IconMetadataEditor: <IconMetadataEditor />,
    IconMetadataRemover: <IconMetadataRemover />,
    IconMetadataViewer: <IconMetadataViewer />,
    IconDoc: <IconDoc />,
    IconPdfToWord: <IconPdfToWord />,
    IconPptToPdf: <IconPptToPdf />,
    IconBgRemover: <IconBgRemover />,
    IconImgUpscaler: <IconImgUpscaler />,
    IconImgToPdf: <IconImgToPdf />,
    IconPdfToImg: <IconPdfToImg />,
    IconImgConverter: <IconImgConverter />,
    IconPngToWebp: <IconPngToWebp />,
    IconPdfToMarkdown: <IconPdfToMarkdown />,
    IconWordToPdf: <IconWordToPdf />,
    IconPdf: <IconPdf />,
    IconImage: <IconImage />,
    IconPageNum: <IconPageNum />,
    IconWatermark: <IconWatermark />,
    IconLock: <IconLock />,
    IconCrop: <IconCrop />,
    IconQr: <IconQr />,
    IconCloud: <IconCloud />,
    IconVideo: <IconVideo />,
    UserIcon: <UserIcon />,
    WitcetIcon: <WitcetIcon />,
    ScreelyIcon: <ScreelyIcon />,
    ShopifyIcon: <ShopifyIcon />,
    ChromeIcon: <ChromeIcon />,
    IconChatgpt: <IconChatgpt />,
    ChatGPTIcon: <IconChatgpt />,
    IconSkills: <IconSkills />
};

export const HOME_CATEGORY_ORDER = [
    'Image Tools',
    'PDF Tools',
    'Utility Tools',
    'Shopify Tools',
    'My Websites',
    'Chrome Extension',
    'Useful Extensions',
    'Design & Icon Websites',
    'AI & Research Websites',
    'Developer & Cloud Websites'
];

const allRawTools = [
    ...internalTools,
    ...shopifyTools,
    ...myOwnWebsites,
    ...chromeExtensions,
    ...usefulExtensions,
    ...usefulWebsites
];

export const tools = allRawTools.map(tool => {
    const customIconUrl = TOOL_ICON_URLS[tool.id?.trim()];
    return {
        ...tool,
        iconUrl: customIconUrl || tool.iconUrl,
        icon: typeof tool.icon === 'string' && tool.icon.trim().startsWith('<svg')
            ? <span className="custom-svg-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} dangerouslySetInnerHTML={{ __html: tool.icon }} />
            : (iconMap[tool.icon] || tool.icon || <IconDoc />)
    };
});
