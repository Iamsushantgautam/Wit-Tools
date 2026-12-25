import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';

// Core layout components (loaded synchronously for fast initial shell)
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import ScrollToTop from './components/ScrollToTop';
import CookieConsent from './components/CookieConsent/CookieConsent';
import { getCookieConsent, onConsentChange } from './utils/consent';

import './App.css';

// Lazy-loaded pages & tools (code-split into separate lightweight chunks)
const Home = lazy(() => import('./Home/Home'));
const About = lazy(() => import('./pages/About/About'));
const Founder = lazy(() => import('./pages/Founder/Founder'));
const Faq = lazy(() => import('./pages/FAQ/Faq'));
const ComingSoon = lazy(() => import('./components/ComingSoon/ComingSoon'));
const Contact = lazy(() => import('./pages/Contact/Contact'));
const Feedback = lazy(() => import('./pages/Feedback/Feedback'));

const ImgToPdf = lazy(() => import('./Tools/ImgToPdf/ImgToPdf'));
const QrGenerator = lazy(() => import('./Tools/QrGenerator/QrGenerator'));
const BgRemover = lazy(() => import('./Tools/BgRemover/BgRemover'));
const ImgUpscaler = lazy(() => import('./Tools/ImgUpscaler/ImgUpscaler'));
const ImgGenerator = lazy(() => import('./Tools/ImgGenerator/ImgGenerator'));
const ImageColorExtractor = lazy(() => import('./Tools/ImageColorExtractor/ImageColorExtractor'));
const ImgCompressor = lazy(() => import('./Tools/ImgCompressor/ImgCompressor'));
const PdfCompressor = lazy(() => import('./Tools/PdfCompressor/PdfCompressor'));
const PdfMerge = lazy(() => import('./Tools/PdfMerge/PdfMerge'));
const PdfSplit = lazy(() => import('./Tools/PdfSplit/PdfSplit'));
const Watermark = lazy(() => import('./Tools/Watermark/Watermark'));
const ImgConverter = lazy(() => import('./Tools/ImgConverter/ImgConverter'));
const PdfSecurity = lazy(() => import('./Tools/PdfSecurity/PdfSecurity'));
const PassportPhotoMaker = lazy(() => import('./Tools/PassportPhotoMaker/PassportPhotoMaker'));
const ImgResizer = lazy(() => import('./Tools/ImgResizer/ImgResizer'));
const ImgOptimizer = lazy(() => import('./Tools/ImgOptimizer/ImgOptimizer'));
const PdfToImg = lazy(() => import('./Tools/PdfToImg/PdfToImg'));
const PdfToWord = lazy(() => import('./Tools/PdfToWord/PdfToWord'));
const PptToPdf = lazy(() => import('./Tools/PptToPdf/PptToPdf'));
const WordToPdf = lazy(() => import('./Tools/WordToPdf/WordToPdf'));
const PdfToMarkdown = lazy(() => import('./Tools/PdfToMarkdown/PdfToMarkdown'));
const PdfPageNumber = lazy(() => import('./Tools/PdfPageNumber/PdfPageNumber'));
const PdfPageArranger = lazy(() => import('./Tools/PdfPageArranger/PdfPageArranger'));
const YTVideoScreenshot = lazy(() => import('./Tools/YTVideoScreenshot/YTVideoScreenshot'));
const SvgGenerator = lazy(() => import('./Tools/SvgGenerator/SvgGenerator'));
const InvoiceGenerator = lazy(() => import('./Tools/InvoiceGenerator/InvoiceGenerator'));
const MarkdownStudio = lazy(() => import('./Tools/MarkdownStudio/MarkdownStudio'));
const PngToWebp = lazy(() => import('./Tools/PngToWebp/PngToWebp'));
const MetadataRemover = lazy(() => import('./Tools/MetadataRemover/MetadataRemover'));
const MetadataEditor = lazy(() => import('./Tools/MetadataEditor/MetadataEditor'));
const MetadataViewer = lazy(() => import('./Tools/MetadataViewer/MetadataViewer'));
const GooglDriveLinkConvertTODownoaldable = lazy(() => import('./Tools/GooglDriveLinkConvertTODownoaldable/GooglDriveLinkConvertTODownoaldable'));

const PrivacyPolicy = lazy(() => import('./pages/Legal/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Legal/Terms'));
const ShopifyApps = lazy(() => import('./pages/Shopify/ShopifyApps'));
const ShopifyLiquidPlayground = lazy(() => import('./Tools/ShopifyLiquidPlayground/ShopifyLiquidPlayground'));
const ShopifySections = lazy(() => import('./pages/ShopifySections'));
const ShopifySectionDetails = lazy(() => import('./pages/ShopifySectionDetails'));
const ChatGPTTools = lazy(() => import('./chatgpt-tools/ChatGPTTools'));
const UsefulSkills = lazy(() => import('./pages/UsefulSkills/UsefulSkills'));
const UsefulSkillDetails = lazy(() => import('./pages/UsefulSkills/UsefulSkillDetails'));
const WitPin = lazy(() => import('./WitPin/WitPin'));
const NotFound = lazy(() => import('./components/NotFound/NotFound'));

const PageFallback = () => (
  <div className="page-fallback">
    <div className="app-spinner" />
  </div>
);

function App() {
  const [consentStatus, setConsentStatus] = useState(() => getCookieConsent());

  useEffect(() => {
    return onConsentChange((status) => setConsentStatus(status));
  }, []);

  return (
    <div className="app-container">
      {consentStatus === 'accepted' && <Analytics />}
      <ScrollToTop />
      <Navbar />
      <div className="content">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/founder" element={<Founder />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/coming-soon" element={<ComingSoon />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/img-to-pdf" element={<ImgToPdf />} />
            <Route path="/img-resizer" element={<ImgResizer />} />
            <Route path="/img-optimizer" element={<ImgOptimizer />} />
            <Route path="/img-compressor" element={<ImgCompressor />} />
            <Route path="/pdf-compressor" element={<PdfCompressor />} />
            <Route path="/pdf-merge" element={<PdfMerge />} />
            <Route path="/pdf-split" element={<PdfSplit />} />
            <Route path="/watermark" element={<Watermark />} />
            <Route path="/img-converter" element={<ImgConverter />} />
            <Route path="/pdf-security" element={<PdfSecurity />} />
            <Route path="/passport-photo-maker" element={<PassportPhotoMaker />} />
            <Route path="/qr-generator" element={<QrGenerator />} />
            <Route path="/bg-remover" element={<BgRemover />} />
            <Route path="/img-upscaler" element={<ImgUpscaler />} />
            <Route path="/img-generator" element={<ImgGenerator />} />
            <Route path="/img-color-extractor" element={<ImageColorExtractor />} />
            <Route path="/image-color-extractor" element={<ImageColorExtractor />} />
            <Route path="/pdf-to-img" element={<PdfToImg />} />
            <Route path="/pdf-to-word" element={<PdfToWord />} />
            <Route path="/ppt-to-pdf" element={<PptToPdf />} />
            <Route path="/word-to-pdf" element={<WordToPdf />} />
            <Route path="/pdf-to-markdown" element={<PdfToMarkdown />} />
            <Route path="/pdf-page-number" element={<PdfPageNumber />} />
            <Route path="/pdf-page-arranger" element={<PdfPageArranger />} />
            <Route path="/pdf-organizer" element={<PdfPageArranger />} />
            <Route path="/yt-screenshot" element={<YTVideoScreenshot />} />
            <Route path="/svg-generator" element={<SvgGenerator />} />
            <Route path="/invoice-generator" element={<InvoiceGenerator />} />
            <Route path="/markdown-studio" element={<MarkdownStudio key="viewer" initialMode="viewer" />} />
            <Route path="/readme-viewer" element={<MarkdownStudio key="viewer-route" initialMode="viewer" />} />
            <Route path="/markdown-viewer" element={<MarkdownStudio key="viewer-alias" initialMode="viewer" />} />
            <Route path="/md-generator" element={<MarkdownStudio key="generator" initialMode="generator" />} />
            <Route path="/readme-generator" element={<MarkdownStudio key="generator-alias" initialMode="generator" />} />
            <Route path="/md-templates" element={<MarkdownStudio key="templates" initialMode="templates" />} />
            <Route path="/png-to-webp" element={<PngToWebp />} />
            <Route path="/metadata-remover" element={<MetadataRemover />} />
            <Route path="/metadata-editor" element={<MetadataEditor />} />
            <Route path="/metadata-viewer" element={<MetadataViewer />} />
            <Route path="/google-drive-downloader" element={<GooglDriveLinkConvertTODownoaldable />} />

            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/shopify-apps" element={<ShopifyApps />} />
            <Route path="/shopify-liquid-playground" element={<ShopifyLiquidPlayground />} />
            <Route path="/liquid-playground" element={<ShopifyLiquidPlayground />} />
            <Route path="/shopify-sections" element={<ShopifySections />} />
            <Route path="/shopify-sections/:slug" element={<ShopifySectionDetails />} />
            <Route path="/chatgpt-tools" element={<ChatGPTTools />} />
            <Route path="/chatgpt-secret-codes" element={<ChatGPTTools />} />
            <Route path="/useful-skills" element={<UsefulSkills />} />
            <Route path="/useful-skills/:slug" element={<UsefulSkillDetails />} />
            <Route path="/witpin" element={<WitPin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      <CookieConsent />
    </div>
  );
}

export default App;
