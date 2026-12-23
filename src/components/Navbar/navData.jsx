import React from 'react';
import {
    IconMerge,
    IconPdfArranger,
    IconSplit,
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
    IconPageNum,
    IconWatermark,
    IconLock,
    IconQr,
    IconCloud,
    IconVideo,
    IconShopify,
    IconChatgpt
} from '../Common/Icons';

// Top direct navigation links
export const TOP_NAV_LINKS = [
    { title: 'HOME', path: '/' },
    { title: 'ABOUT', path: '/about' },
    { title: 'FAQ', path: '/faq' },
    { title: 'CONTACT', path: '/contact' },
    { title: 'CHATGPT CODES', path: '/chatgpt-tools', highlight: true }
];

// Convert PDF dropdown sections
export const CONVERT_PDF_DROPDOWN = [
    {
        title: 'CONVERT TO PDF',
        titleClass: 'title-yellow',
        badgeClass: 'badge-yellow',
        items: [
            { title: 'Image to PDF', path: '/img-to-pdf', icon: <IconImgToPdf /> },
            { title: 'Word to PDF', path: '/word-to-pdf', icon: <IconWordToPdf /> },
            { title: 'PowerPoint to PDF', path: '/ppt-to-pdf', icon: <IconPptToPdf /> }
        ]
    },
    {
        title: 'CONVERT FROM PDF',
        titleClass: 'title-yellow',
        badgeClass: 'badge-yellow',
        items: [
            { title: 'PDF to Image', path: '/pdf-to-img', icon: <IconPdfToImg /> },
            { title: 'PDF to Word', path: '/pdf-to-word', icon: <IconPdfToWord /> },
            { title: 'PDF to Markdown', path: '/pdf-to-markdown', icon: <IconPdfToMarkdown /> }
        ]
    }
];

// All Tools Mega Menu Categories (Desktop & Mobile)
export const NAV_TOOL_CATEGORIES = [
    {
        id: 'pdf',
        categoryTitle: 'PDF TOOLS',
        titleClass: 'title-red',
        items: [
            { title: 'Merge PDF', path: '/pdf-merge', iconBadgeClass: 'badge-red', icon: <IconMerge /> },
            { title: 'Split PDF', path: '/pdf-split', iconBadgeClass: 'badge-red', icon: <IconSplit /> },
            { title: 'Arrange PDF Pages', path: '/pdf-page-arranger', iconBadgeClass: 'badge-red', icon: <IconPdfArranger /> },
            { title: 'Compress PDF', path: '/pdf-compressor', iconBadgeClass: 'badge-red', icon: <IconPdfCompressor /> },
            { title: 'Image to PDF', path: '/img-to-pdf', iconBadgeClass: 'badge-red', icon: <IconImgToPdf /> },
            { title: 'Word to PDF', path: '/word-to-pdf', iconBadgeClass: 'badge-red', icon: <IconWordToPdf /> },
            { title: 'PowerPoint to PDF', path: '/ppt-to-pdf', iconBadgeClass: 'badge-red', icon: <IconPptToPdf /> },
            { title: 'PDF to Image', path: '/pdf-to-img', iconBadgeClass: 'badge-red', icon: <IconPdfToImg /> },
            { title: 'PDF to Word', path: '/pdf-to-word', iconBadgeClass: 'badge-red', icon: <IconPdfToWord /> },
            { title: 'PDF to Markdown', path: '/pdf-to-markdown', iconBadgeClass: 'badge-red', icon: <IconPdfToMarkdown /> },
            { title: 'Add Page Numbers', path: '/pdf-page-number', iconBadgeClass: 'badge-red', icon: <IconPageNum /> },
            { title: 'PDF Lock & Unlock', path: '/pdf-security', iconBadgeClass: 'badge-red', icon: <IconLock /> }
        ]
    },
    {
        id: 'img',
        categoryTitle: 'IMAGE TOOLS',
        titleClass: 'title-cyan',
        items: [
            { title: 'Image Compressor', path: '/img-compressor', iconBadgeClass: 'badge-cyan', icon: <IconImgCompressor /> },
            { title: 'Image Resizer', path: '/img-resizer', iconBadgeClass: 'badge-cyan', icon: <IconImgResizer /> },
            { title: 'Image Optimizer', path: '/img-optimizer', iconBadgeClass: 'badge-cyan', icon: <IconImgOptimizer /> },
            { title: 'Format Converter', path: '/img-converter', iconBadgeClass: 'badge-cyan', icon: <IconImgConverter /> },
            { title: 'PNG to WEBP', path: '/png-to-webp', iconBadgeClass: 'badge-cyan', icon: <IconPngToWebp /> },
            { title: 'Remove Background', path: '/bg-remover', iconBadgeClass: 'badge-cyan', icon: <IconBgRemover /> },
            { title: 'Image Upscaler', path: '/img-upscaler', iconBadgeClass: 'badge-cyan', icon: <IconImgUpscaler /> },
            { title: 'AI Image Generator', path: '/img-generator', iconBadgeClass: 'badge-cyan', icon: <IconImgGenerator /> },
            { title: 'Color Extractor', path: '/img-color-extractor', iconBadgeClass: 'badge-cyan', icon: <IconColorExtractor /> },
            { title: 'Add Watermark', path: '/watermark', iconBadgeClass: 'badge-cyan', icon: <IconWatermark /> },
            { title: 'Passport Photo Maker', path: '/passport-photo-maker', iconBadgeClass: 'badge-cyan', icon: <IconPassportPhoto /> }
        ]
    },
    {
        id: 'util',
        categoryTitle: 'UTILITIES & MEDIA',
        titleClass: 'title-purple',
        items: [
            { title: 'Metadata Remover', path: '/metadata-remover', iconBadgeClass: 'badge-purple', icon: <IconMetadataRemover /> },
            { title: 'Metadata Editor', path: '/metadata-editor', iconBadgeClass: 'badge-purple', icon: <IconMetadataEditor /> },
            { title: 'Metadata Viewer', path: '/metadata-viewer', iconBadgeClass: 'badge-purple', icon: <IconMetadataViewer /> },
            { title: 'QR Generator', path: '/qr-generator', iconBadgeClass: 'badge-purple', icon: <IconQr /> },
            { title: 'SVG Wave & Pattern', path: '/svg-generator', iconBadgeClass: 'badge-purple', icon: <IconSvgGenerator /> },
            { title: 'Invoice Generator', path: '/invoice-generator', iconBadgeClass: 'badge-purple', icon: <IconInvoiceGenerator /> },
            { title: 'Markdown & README Studio', path: '/markdown-studio', iconBadgeClass: 'badge-purple', icon: <IconMarkdownStudio /> },
            { title: 'Video Screenshot', path: '/yt-screenshot', iconBadgeClass: 'badge-purple', icon: <IconVideo /> },
            { title: 'Drive to Direct Download', path: '/google-drive-downloader', iconBadgeClass: 'badge-purple', icon: <IconCloud /> },
            { title: 'ChatGPT Secret Codes', path: '/chatgpt-tools', iconBadgeClass: 'badge-purple', icon: <IconChatgpt /> }
            ,{ title: 'WitPin Tab Organizer', path: '/witpin', iconBadgeClass: 'badge-purple', icon: <IconWitPin /> }
        ]
    },
    {
        id: 'shopify',
        categoryTitle: 'SHOPIFY & DEV',
        titleClass: 'title-green',
        items: [
            { title: 'Free Shopify Sections', path: '/shopify-sections', iconBadgeClass: 'badge-green', icon: <IconShopify /> },
            { title: 'Shopify Liquid File Editor', path: '/shopify-liquid-playground', iconBadgeClass: 'badge-green', icon: <IconShopify /> },
            { title: 'Shopify Dev Hub', path: '/shopify-dev', iconBadgeClass: 'badge-green', icon: <IconShopify /> },
            { title: 'Shopify Apps Directory', path: '/shopify-apps', iconBadgeClass: 'badge-green', icon: <IconShopify /> }
        ]
    }
];

// Mobile Accordion Sections derived from master categories
export const MOBILE_ACCORDIONS = [
    {
        id: 'pdf',
        title: 'PDF Tools',
        items: NAV_TOOL_CATEGORIES.find(c => c.id === 'pdf').items
    },
    {
        id: 'img',
        title: 'Image Tools',
        items: NAV_TOOL_CATEGORIES.find(c => c.id === 'img').items
    },
    {
        id: 'util',
        title: 'Utility Tools',
        items: [
            ...NAV_TOOL_CATEGORIES.find(c => c.id === 'util').items,
            ...NAV_TOOL_CATEGORIES.find(c => c.id === 'shopify').items
        ]
    },
    {
        id: 'shopify',
        title: 'Shopify & Dev',
        items: [
            ...NAV_TOOL_CATEGORIES.find(c => c.id === 'shopify').items
        ]
    }
];
