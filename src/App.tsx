import { useCallback, useEffect, useState } from 'react';
import { BrandMark } from './components/BrandMark';
import { LegalModal, type LegalModalType } from './components/LegalModal';
import { ToolGuideAndFaq } from './components/ToolGuideAndFaq';
import { PhotoResizerTool } from './components/tools/PhotoResizerTool';
import { GwaCalculatorTool } from './components/tools/GwaCalculatorTool';
import { SalaryCalculatorTool } from './components/tools/SalaryCalculatorTool';
import { PdfCompressorTool } from './components/tools/PdfCompressorTool';
import {
  BASE_SITE_URL,
  TOOL_ORDER,
  TOOL_SEO_CONTENT,
  type ToolSlug,
} from './data/seoContent';

function parseToolFromLocation(): ToolSlug {
  if (typeof window === 'undefined') return 'prc-photo';
  const param = new URLSearchParams(window.location.search).get('tool');
  if (param && TOOL_ORDER.includes(param as ToolSlug)) {
    return param as ToolSlug;
  }
  return 'prc-photo';
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolSlug>(() => parseToolFromLocation());
  const [hasExplicitToolParam, setHasExplicitToolParam] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('tool');
  });
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);

  const navigateTool = useCallback((slug: ToolSlug, e?: React.MouseEvent<HTMLAnchorElement>) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
    }
    setActiveTool(slug);
    setHasExplicitToolParam(true);

    const nextUrl = `${window.location.pathname}?tool=${slug}`;
    if (window.location.search !== `?tool=${slug}`) {
      window.history.pushState({ tool: slug }, '', nextUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setHasExplicitToolParam(params.has('tool'));
      setActiveTool(parseToolFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const currentContent = TOOL_SEO_CONTENT[activeTool];

  // Dynamic SEO metadata, canonical URL, and FAQPage JSON-LD
  useEffect(() => {
    const canonicalUrl = hasExplicitToolParam
      ? `${BASE_SITE_URL}?tool=${activeTool}`
      : BASE_SITE_URL;

    document.title = currentContent.metaTitle;
    upsertMetaTag('name', 'description', currentContent.metaDescription);
    upsertMetaTag('property', 'og:title', currentContent.metaTitle);
    upsertMetaTag('property', 'og:description', currentContent.metaDescription);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('name', 'twitter:title', currentContent.metaTitle);
    upsertMetaTag('name', 'twitter:description', currentContent.metaDescription);
    upsertCanonical(canonicalUrl);

    // FAQPage structured data
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: currentContent.faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };

    let script = document.getElementById('faq-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'faq-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(faqSchema);
  }, [activeTool, currentContent, hasExplicitToolParam]);

  const scrollToGuide = () => {
    const target = document.getElementById('official-guide');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Hidden-by-default top ad slot */}
      <div className="hidden" id="ad-slot-top" aria-hidden="true" data-ad-slot="top-leaderboard" />

      {/* Top Bar Contract: Brand — 4 Single-line Nav Links — 1 Primary Action */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="?tool=prc-photo"
            onClick={(e) => navigateTool('prc-photo', e)}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-civic rounded-md"
          >
            <BrandMark className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              PinoyFormKit
            </span>
          </a>

          <nav
            aria-label="Primary tools"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {TOOL_ORDER.map((slug) => {
              const item = TOOL_SEO_CONTENT[slug];
              const isActive = activeTool === slug;
              return (
                <a
                  key={slug}
                  href={`?tool=${slug}`}
                  onClick={(e) => navigateTool(slug, e)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-civic rounded-sm ${
                    isActive
                      ? 'text-civic font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.navLabel}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-civic"
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={scrollToGuide}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
            >
              2027 Guide
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tool Switcher (non-sticky to preserve viewport space) */}
      <nav
        aria-label="Switch tool"
        className="md:hidden bg-white border-b border-slate-200 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-1.5 px-4 py-2.5 w-max">
          {TOOL_ORDER.map((slug) => {
            const item = TOOL_SEO_CONTENT[slug];
            const isActive = activeTool === slug;
            return (
              <a
                key={slug}
                href={`?tool=${slug}`}
                onClick={(e) => navigateTool(slug, e)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 min-h-[40px] inline-flex items-center transition-colors ${
                  isActive
                    ? 'bg-civic text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {item.navLabel}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Focused Page Heading */}
        <div className="max-w-3xl mb-8">
          <p className="text-xs font-medium text-slate-500">
            Philippines 2027 · 100% browser-based · Zero server uploads
          </p>
          <h1
            className="mt-2 font-display text-[clamp(1.65rem,3.4vw,2.35rem)] font-bold tracking-tight text-slate-900 leading-[1.18]"
            style={{ textWrap: 'balance' }}
          >
            {currentContent.h1}
          </h1>
          <p className="mt-2.5 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-[65ch]">
            {currentContent.subtitle}
          </p>
        </div>

        {/* Active Tool Workspace */}
        {activeTool === 'prc-photo' && <PhotoResizerTool />}
        {activeTool === 'gwa' && <GwaCalculatorTool />}
        {activeTool === 'salary' && <SalaryCalculatorTool />}
        {activeTool === 'pdf-compress' && <PdfCompressorTool />}

        {/* Hidden-by-default mid-content ad slot */}
        <div className="hidden" id="ad-slot-mid" aria-hidden="true" data-ad-slot="mid-content" />

        {/* Official Guide, Reference Table & FAQ */}
        <ToolGuideAndFaq content={currentContent} />

        {/* Hidden-by-default bottom ad slot */}
        <div className="hidden" id="ad-slot-bottom" aria-hidden="true" data-ad-slot="bottom-banner" />
      </main>

      {/* Crawler-Friendly Footer */}
      <footer className="mt-12 bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                <BrandMark className="w-7 h-7 shrink-0" />
                <span className="font-display text-base font-bold text-slate-900">
                  PinoyFormKit
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
                PRC &amp; Civil Service Photo Resizer, GWA Calculator &amp; PH Gov Tools 2027. Everything runs privately inside your browser.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-900">Tools</h2>
              <ul className="space-y-2 text-sm">
                {TOOL_ORDER.map((slug) => (
                  <li key={slug}>
                    <a
                      href={`?tool=${slug}`}
                      onClick={(e) => navigateTool(slug, e)}
                      className="text-slate-600 hover:text-civic transition-colors"
                    >
                      {TOOL_SEO_CONTENT[slug].shortTitle}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h2 className="text-xs font-semibold text-slate-900">Information</h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('about')}
                    className="text-slate-600 hover:text-civic transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="text-slate-600 hover:text-civic transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('contact')}
                    className="text-slate-600 hover:text-civic transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>© 2027 PinoyFormKit · support@pinoyformkit.ph</p>
            <p>100% client-side processing · No photos or documents leave your device</p>
          </div>
        </div>
      </footer>

      <LegalModal modalType={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
}
