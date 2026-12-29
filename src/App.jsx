import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar,
  MapPin,
  Share2,
  Check,
  Copy,
  Camera,
  Image as ImageIcon,
  ArrowDown,
  ExternalLink,
  Compass,
  SlidersHorizontal,
  X,
  Clock,
  BookOpen,
  Navigation,
} from 'lucide-react';
import {
  BRAND_ASSETS,
  GRADUATION_CONFIG,
  GROUP_TEMPLATES,
  GUESTS,
  GENERAL_GUEST,
} from './data/invitationData';
import RsvpAndGuestbook from './components/RsvpAndGuestbook';

/* ============================================================================
 * 1. URL ROUTING & UTILITY HELPERS
 *    Supports:
 *    - /invitation/:slug
 *    - #/invitation/:slug
 *    - ?guest=:slug
 *    - ?name=Full+Name (ad-hoc personalized link without editing GUESTS)
 * ============================================================================ */
function parseGuestFromLocation() {
  try {
    const params = new URLSearchParams(window.location.search);

    // 1. Check ad-hoc ?name=... (optional ?group=friends|family|relatives|teachers|colleagues)
    const queryName = params.get('name');
    if (queryName && queryName.trim()) {
      const cleanName = queryName.trim();
      const requestedGroup = (params.get('group') || 'general').trim().toLowerCase();
      const validGroup = GROUP_TEMPLATES[requestedGroup] ? requestedGroup : 'general';
      return {
        slug: `name:${cleanName}`,
        adHocGuest: {
          slug: cleanName.toLowerCase().replace(/\s+/g, '-'),
          displayName: cleanName,
          salutation: `Dear ${cleanName},`,
          group: validGroup,
          postscript: null,
        },
      };
    }

    // 2. Check Hash: #/invitation/:slug
    const hash = window.location.hash || '';
    const hashMatch = hash.match(/#\/invitation\/([^/?#]+)/i);
    if (hashMatch && hashMatch[1]) {
      return { slug: decodeURIComponent(hashMatch[1]).trim().toLowerCase(), adHocGuest: null };
    }

    // 3. Check Pathname: /invitation/:slug
    const pathname = window.location.pathname || '';
    const pathMatch = pathname.match(/\/invitation\/([^/?#]+)/i);
    if (pathMatch && pathMatch[1]) {
      return { slug: decodeURIComponent(pathMatch[1]).trim().toLowerCase(), adHocGuest: null };
    }

    // 4. Check Query Param: ?guest=:slug
    const queryGuest = params.get('guest');
    if (queryGuest) {
      return { slug: queryGuest.trim().toLowerCase(), adHocGuest: null };
    }
  } catch {
    // Graceful fallback if window.location is restricted
  }
  return { slug: 'general', adHocGuest: null };
}

function shouldShowToolbar() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') return true;
  } catch {
    // Ignore
  }
  return Boolean(import.meta.env.DEV);
}

function buildGoogleCalendarUrl(config, targetIso) {
  if (!targetIso) return null;
  try {
    const start = new Date(targetIso);
    if (Number.isNaN(start.getTime())) return null;
    const end = new Date(start.getTime() + 3.5 * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const title = encodeURIComponent(
      `Graduation Ceremony — ${config.graduateName} (${config.universityShort} Class of ${config.graduationClass})`
    );
    const details = encodeURIComponent(
      `Celebrating the graduation of ${config.graduateName} in ${config.major} at ${config.university}.`
    );
    const location = encodeURIComponent(
      `${config.ceremonyVenue}, ${config.ceremonyAddress}`
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(
      start
    )}/${fmt(end)}&details=${details}&location=${location}`;
  } catch {
    return null;
  }
}

/* ============================================================================
 * 2. OFFICIAL HCM-UTE LOGO COMPONENT (BRAND IDENTITY COMPLIANT)
 * ============================================================================ */
function OfficialHcmuteLogo({ size = 'md', surface = 'light' }) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-14 h-14 sm:w-16 sm:h-16',
    lg: 'w-20 h-20 sm:w-24 sm:h-24',
    watermark: 'w-64 h-64 sm:w-72 sm:h-72',
  };

  const imgClasses = `${sizeMap[size] || sizeMap.md} object-contain select-none`;

  const fallbackBadge = (
    <div
      className={`${
        sizeMap[size] || sizeMap.md
      } rounded-full border border-[var(--ute-blue)] bg-white flex items-center justify-center text-[var(--ute-blue)] font-sans-label font-semibold text-[10px] tracking-wider`}
      aria-label={BRAND_ASSETS.logo.alt}
    >
      HCM-UTE
    </div>
  );

  const logoElement = imgFailed ? (
    fallbackBadge
  ) : (
    <img
      src={BRAND_ASSETS.logo.primaryUrl}
      alt={BRAND_ASSETS.logo.alt}
      className={imgClasses}
      loading="eager"
      decoding="async"
      onError={() => setImgFailed(true)}
    />
  );

  if (surface === 'dark') {
    return (
      <div className="inline-flex items-center justify-center rounded-full bg-white p-2.5 ring-1 ring-[var(--gold-light-ring)] shadow-sm">
        {logoElement}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center justify-center">{logoElement}</div>
  );
}

/* ============================================================================
 * 3. ORNAMENTAL DIVIDER COMPONENT
 * ============================================================================ */
function EditorialDivider({ light = false }) {
  const lineColor = light ? 'bg-[#D6B872]/40' : 'bg-[#B69146]/45';
  const diamondColor = light ? 'border-[#D6B872]' : 'border-[#B69146]';
  return (
    <div className="flex items-center justify-center gap-4 my-6" aria-hidden="true">
      <span className={`h-px w-12 sm:w-20 ${lineColor}`} />
      <span
        className={`w-2.5 h-2.5 rotate-45 border ${diamondColor} flex items-center justify-center`}
      >
        <span
          className={`w-1 h-1 ${light ? 'bg-[#FEE5A4]' : 'bg-[#ED3237]'}`}
        />
      </span>
      <span className={`h-px w-12 sm:w-20 ${lineColor}`} />
    </div>
  );
}

/* ============================================================================
 * 4. INVALID URL FALLBACK VIEW
 * ============================================================================ */
function InvalidGuestFallback({ attemptedSlug, onContinueGeneral }) {
  return (
    <div className="min-h-screen bg-[var(--paper-ivory)] paper-grain flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-2xl bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2 shadow-sm">
        <div className="border border-[var(--gold-border-soft)] px-6 py-12 sm:px-14 sm:py-16 text-center">
          <div className="flex justify-center mb-6">
            <OfficialHcmuteLogo size="md" surface="light" />
          </div>

          <p className="font-sans-label text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[var(--gold-accent)] mb-3">
            {GRADUATION_CONFIG.universityShort} • {GRADUATION_CONFIG.major} • Class of{' '}
            {GRADUATION_CONFIG.graduationClass}
          </p>

          <h1 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium mb-4">
            Dear Honored Guest,
          </h1>

          <EditorialDivider />

          <p className="font-serif-body text-[var(--ink-muted)] text-lg leading-relaxed max-w-lg mx-auto mb-4">
            We could not locate a personalized invitation matching the link{' '}
            <span className="font-mono text-sm text-[var(--ute-blue)] bg-[var(--paper-parchment)] px-2 py-0.5 border border-[var(--gold-border-soft)]">
              /invitation/{attemptedSlug}
            </span>
            .
          </p>
          <p className="font-serif-body text-[var(--ink-muted)] text-base leading-relaxed max-w-lg mx-auto mb-9">
            You are still most warmly welcome to view the general graduation
            invitation and ceremony details below.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onContinueGeneral}
              className="w-full sm:w-auto px-7 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
            >
              Continue to General Invitation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. COUNTDOWN DISPLAY COMPONENT
 * ============================================================================ */
function CountdownBlock({ targetIsoDate }) {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!targetIsoDate) {
      setTimeLeft(null);
      return;
    }

    const compute = () => {
      const target = new Date(targetIsoDate).getTime();
      const now = Date.now();
      const diff = Math.max(0, target - now);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
      });
    };

    compute();
    const timer = setInterval(compute, 1000);
    return () => clearInterval(timer);
  }, [targetIsoDate]);

  const units = [
    { label: 'Days', value: timeLeft ? timeLeft.days : '--' },
    { label: 'Hours', value: timeLeft ? timeLeft.hours : '--' },
    { label: 'Minutes', value: timeLeft ? timeLeft.minutes : '--' },
    { label: 'Seconds', value: timeLeft ? timeLeft.seconds : '--' },
  ];

  return (
    <div className="mt-10 pt-9 border-t border-[var(--gold-border-soft)]">
      <div className="flex items-center justify-center gap-2 mb-5">
        <Clock className="w-3.5 h-3.5 text-[var(--gold-accent)]" />
        <p className="font-sans-label text-[10px] tracking-[0.24em] uppercase text-[var(--ink-muted)]">
          Countdown to the Ceremony
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-6 max-w-xl mx-auto">
        {units.map((u) => (
          <div
            key={u.label}
            className="bg-[var(--paper-ivory)] border border-[var(--gold-border-mid)] py-4 sm:py-5 px-2 text-center"
          >
            <div className="font-serif-display text-3xl sm:text-5xl font-medium text-[var(--ute-blue)] leading-none tabular-nums">
              {u.value}
            </div>
            <div className="mt-2 font-sans-label text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)]">
              {u.label}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-center font-serif-body italic text-sm text-[var(--ink-muted)]">
        Counting down the moments until we gather in celebration.
      </p>
    </div>
  );
}

/* ============================================================================
 * 6. HOST LINK HELPER TOOLBAR (VISIBLE IN DEV MODE OR WHEN ?demo=1 IS PRESENT)
 * ============================================================================ */
function HostLinkToolbar({
  currentSlug,
  isOpen,
  setIsOpen,
  onSelectSlug,
  onCopyUrl,
}) {
  const shareBase = GRADUATION_CONFIG.getShareBaseUrl();
  const guestEntries = Object.values(GUESTS);
  const currentUrl =
    currentSlug === 'general'
      ? window.location.origin
      : `${shareBase}/${currentSlug}`;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {isOpen && (
        <div className="mb-2.5 w-[310px] sm:w-[340px] bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] shadow-xl p-1.5">
          <div className="border border-[var(--gold-border-soft)] p-4">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--gold-border-soft)]">
              <div>
                <p className="font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ute-blue)] font-semibold">
                  Host Link Switcher
                </p>
                <p className="font-serif-body text-xs text-[var(--ink-muted)]">
                  Preview &amp; copy personalized guest links
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Collapse host toolbar"
                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ute-blue)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 mb-3.5 max-h-56 overflow-y-auto pr-1">
              {guestEntries.map((g) => {
                const active = currentSlug === g.slug;
                return (
                  <button
                    key={g.slug}
                    type="button"
                    onClick={() => onSelectSlug(g.slug)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left border transition-colors ${
                      active
                        ? 'bg-[var(--ute-blue)] text-[var(--paper-ivory)] border-[var(--ute-blue)]'
                        : 'bg-[var(--paper-parchment-70)] hover:bg-[var(--paper-parchment)] text-[var(--ink-primary)] border-[var(--gold-border-soft)]'
                    }`}
                  >
                    <span className="font-serif-body text-sm">{g.displayName}</span>
                    <span
                      className={`font-sans-label text-[9px] tracking-[0.16em] uppercase ${
                        active
                          ? 'text-[var(--gold-champagne)]'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {g.group}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 bg-[var(--paper-parchment)] border border-[var(--gold-border-soft)]">
              <div className="flex items-center justify-between gap-2">
                <code className="text-[11px] text-[var(--ink-primary)] truncate font-mono">
                  {currentUrl}
                </code>
                <button
                  type="button"
                  onClick={() => onCopyUrl(currentUrl)}
                  className="shrink-0 p-1.5 text-[var(--ute-blue)] hover:bg-[var(--paper-ivory)] border border-transparent hover:border-[var(--gold-border-mid)] transition-colors"
                  title="Copy guest invitation URL"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-4 py-2.5 bg-[var(--ute-navy)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] border border-[var(--gold-border-strong)] shadow-lg font-sans-label text-[10px] tracking-[0.2em] uppercase transition-colors"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--gold-light)]" />
        <span>Guest Links</span>
      </button>
    </div>
  );
}

/* ============================================================================
 * 7. MAIN APPLICATION COMPONENT
 * ============================================================================ */
export default function App() {
  const [routeState, setRouteState] = useState(() => parseGuestFromLocation());
  const [useGeneralFallback, setUseGeneralFallback] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const showHostToolbar = useMemo(() => shouldShowToolbar(), []);

  useEffect(() => {
    const handleLocationChange = () => {
      setRouteState(parseGuestFromLocation());
      setUseGeneralFallback(false);
    };
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  const resolvedGuest = useMemo(() => {
    if (useGeneralFallback || routeState.slug === 'general') return GENERAL_GUEST;
    if (routeState.adHocGuest) return routeState.adHocGuest;
    return GUESTS[routeState.slug] || null;
  }, [routeState, useGeneralFallback]);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }, []);

  const handleCopyText = useCallback(
    async (text, successLabel) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        showToast(successLabel);
      } catch {
        showToast('Unable to copy automatically. Please copy the link manually.');
      }
    },
    [showToast]
  );

  const handleSelectSlug = useCallback((nextSlug) => {
    setRouteState({ slug: nextSlug, adHocGuest: null });
    setUseGeneralFallback(false);
    try {
      window.history.pushState({}, '', `/invitation/${nextSlug}`);
    } catch {
      window.location.hash = `/invitation/${nextSlug}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleScrollTo = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleCalendarClick = useCallback(() => {
    const url = buildGoogleCalendarUrl(
      GRADUATION_CONFIG,
      GRADUATION_CONFIG.targetIsoDate
    );
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handleMapsClick = useCallback(() => {
    const url = GRADUATION_CONFIG.googleMapsUrl;
    if (url && url.startsWith('http')) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const personalShareUrl = useMemo(() => {
    if (routeState.adHocGuest) {
      return window.location.href;
    }
    const base = GRADUATION_CONFIG.getShareBaseUrl();
    const targetSlug = resolvedGuest ? resolvedGuest.slug : routeState.slug;
    if (targetSlug === 'general') {
      return typeof window !== 'undefined' ? window.location.origin : base;
    }
    return `${base}/${targetSlug}`;
  }, [resolvedGuest, routeState]);

  return (
    <div className="min-h-screen bg-[var(--paper-ivory)] text-[var(--ink-primary)] selection:bg-[var(--ute-blue)] selection:text-[var(--paper-ivory)]">
      {/* ====================================================================
       * CENTRALIZED DESIGN TOKENS: HARVARD EDITORIAL STATIONERY × HCM-UTE
       * ==================================================================== */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap');

        :root {
          --ute-blue: #002D4C;
          --ute-regal: #004776;
          --ute-navy: #002D4C;
          --ute-red: #ED3237;
          --ute-blue-soft: rgba(0, 45, 76, 0.08);
          --ute-blue-border: rgba(0, 45, 76, 0.45);

          --paper-ivory: #FAF9F5;
          --paper-ivory-95: rgba(250, 249, 245, 0.95);
          --paper-ivory-85: rgba(250, 249, 245, 0.85);
          --paper-parchment: #EEF2F7;
          --paper-parchment-70: rgba(238, 242, 247, 0.70);
          --paper-parchment-85: rgba(238, 242, 247, 0.85);
          --paper-parchment-75: rgba(238, 242, 247, 0.75);

          --gold-accent: #B69146;
          --gold-light: #D6B872;
          --gold-champagne: #FEE5A4;
          --gold-border-strong: #E5E7EB;
          --gold-border-mid: #E5E7EB;
          --gold-border-soft: #E5E7EB;
          --gold-border-subtle: #E5E7EB;
          --gold-light-ring: rgba(214, 184, 114, 0.6);

          --ink-primary: #141C2B;
          --ink-primary-90: rgba(20, 28, 43, 0.90);
          --ink-muted: #4A5568;
        }

        html {
          scroll-behavior: smooth;
        }
        .font-serif-display {
          font-family: 'Cormorant Garamond', Georgia, serif;
        }
        .font-serif-body {
          font-family: 'EB Garamond', Georgia, serif;
        }
        .font-sans-label {
          font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        .paper-grain {
          background-image: radial-gradient(rgba(0, 45, 76, 0.045) 1px, transparent 0);
          background-size: 24px 24px;
        }
        .archival-grid {
          background-image:
            linear-gradient(to right, rgba(0, 45, 76, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 45, 76, 0.08) 1px, transparent 1px);
          background-size: 28px 28px;
        }
        @keyframes editorialFadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .reveal-1 { animation: editorialFadeUp 0.8s ease-out both; }
        .reveal-2 { animation: editorialFadeUp 0.8s ease-out 0.15s both; }
        .reveal-3 { animation: editorialFadeUp 0.8s ease-out 0.3s both; }
        .reveal-4 { animation: editorialFadeUp 0.8s ease-out 0.45s both; }
        @media (prefers-reduced-motion: reduce) {
          .reveal-1, .reveal-2, .reveal-3, .reveal-4 {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {!resolvedGuest ? (
        <InvalidGuestFallback
          attemptedSlug={routeState.slug}
          onContinueGeneral={() => setUseGeneralFallback(true)}
        />
      ) : (
        <>
          {/* ================================================================
           * TOP NAVIGATION BAR
           * ================================================================ */}
          <header className="sticky top-0 z-30 bg-[var(--paper-ivory-95)] backdrop-blur-sm border-b border-[var(--gold-border-soft)]">
            <div className="h-[2.5px] w-full bg-gradient-to-r from-[var(--ute-navy)] via-[var(--ute-regal)] to-[var(--ute-red)]" />

            <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex items-center gap-2.5 font-sans-label text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-[var(--ute-blue)] font-semibold"
              >
                <OfficialHcmuteLogo size="sm" surface="light" />
                <span>HCM-UTE • IT • MMXXVI</span>
              </button>

              <nav
                className="hidden md:flex items-center gap-8"
                aria-label="Invitation sections"
              >
                {[
                  { id: 'profile', label: 'Profile' },
                  { id: 'letter', label: 'Letter' },
                  { id: 'ceremony', label: 'Ceremony' },
                  { id: 'location', label: 'Location' },
                  { id: 'rsvp', label: 'RSVP & Wishes' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleScrollTo(item.id)}
                    className="font-sans-label text-[10px] tracking-[0.22em] uppercase text-[var(--ink-muted)] hover:text-[var(--ute-blue)] transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    personalShareUrl,
                    `Personal link copied for ${resolvedGuest.displayName}`
                  )
                }
                className="inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--gold-border-mid)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[10px] tracking-[0.18em] uppercase transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[var(--gold-accent)]" />
                <span>Share Link</span>
              </button>
            </div>
          </header>

          {/* ================================================================
           * SECTION 1: LANDING / HERO
           * ================================================================ */}
          <section className="relative min-h-[calc(100vh-4.25rem)] flex items-center justify-center px-4 sm:px-8 py-12 sm:py-16 paper-grain">
            <div className="w-full max-w-4xl bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2 sm:p-3 shadow-sm">
              <div className="border border-[var(--gold-border-soft)] px-6 py-12 sm:px-16 sm:py-16 text-center relative">
                <span className="hidden sm:block absolute top-3 left-3 w-4 h-4 border-t border-l border-[var(--ute-blue-border)]" />
                <span className="hidden sm:block absolute top-3 right-3 w-4 h-4 border-t border-r border-[var(--ute-blue-border)]" />
                <span className="hidden sm:block absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[var(--ute-blue-border)]" />
                <span className="hidden sm:block absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[var(--ute-blue-border)]" />

                <div className="flex justify-center mb-6 reveal-1">
                  <OfficialHcmuteLogo size="lg" surface="light" />
                </div>

                <p className="reveal-1 font-sans-label text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[var(--ute-regal)] font-medium mb-1">
                  {BRAND_ASSETS.university.englishName}
                </p>
                <p className="reveal-1 font-serif-body italic text-sm text-[var(--ink-muted)] mb-5">
                  {BRAND_ASSETS.university.vietnameseName}
                </p>

                <h1 className="reveal-2 font-serif-display text-4xl sm:text-6xl md:text-7xl font-medium text-[var(--ink-primary)] tracking-tight leading-[1.08]">
                  Graduation Invitation
                </h1>

                <p className="reveal-2 mt-2.5 font-sans-label text-[11px] sm:text-xs tracking-[0.32em] uppercase text-[var(--ute-blue)] font-semibold">
                  Class of {GRADUATION_CONFIG.graduationClass} • {GRADUATION_CONFIG.major}
                </p>

                <p className="reveal-2 mt-4 font-serif-display italic text-xl sm:text-2xl text-[var(--gold-accent)]">
                  An Invitation to Celebrate
                </p>

                <EditorialDivider />

                <div className="reveal-3 max-w-2xl mx-auto mt-6">
                  <p className="font-serif-display text-2xl sm:text-4xl text-[var(--ute-blue)] font-medium mb-3">
                    {resolvedGuest.salutation}
                  </p>
                  <p className="font-serif-body text-[var(--ink-muted)] text-lg sm:text-xl leading-relaxed">
                    {GROUP_TEMPLATES[resolvedGuest.group].heroOpening}
                  </p>
                </div>

                <div className="reveal-4 mt-10 flex flex-col items-center gap-5">
                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleScrollTo('profile')}
                      className="px-9 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[11px] tracking-[0.24em] uppercase transition-colors"
                    >
                      Open Invitation
                    </button>
                    <button
                      type="button"
                      onClick={() => handleScrollTo('rsvp')}
                      className="px-7 py-3.5 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
                    >
                      RSVP &amp; Wishes
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleScrollTo('profile')}
                    aria-label="Scroll to invitation details"
                    className="inline-flex items-center gap-2 text-[var(--ink-muted)] hover:text-[var(--ute-blue)] font-sans-label text-[9px] tracking-[0.22em] uppercase transition-colors"
                  >
                    <span>Scroll to Explore</span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
           * SECTION 2: PERSONAL GRADUATION PROFILE
           * ================================================================ */}
          <section
            id="profile"
            className="bg-[var(--paper-parchment)] border-y border-[var(--gold-border-soft)] py-20 sm:py-28 px-4 sm:px-8"
          >
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-14">
                <p className="font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-2">
                  The Graduate
                </p>
                <h2 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium">
                  Academic Profile
                </h2>
                <EditorialDivider />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <div className="lg:col-span-5 space-y-6">
                  {/* Primary Portrait Frame */}
                  <div className="bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2.5 shadow-sm">
                    {GRADUATION_CONFIG.portraitPhotoUrl ? (
                      <div className="border border-[var(--gold-border-soft)] aspect-[4/5] overflow-hidden">
                        <img
                          src={GRADUATION_CONFIG.portraitPhotoUrl}
                          alt={`Graduation portrait of ${GRADUATION_CONFIG.graduateName}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="border border-[var(--gold-border-soft)] aspect-[4/5] archival-grid flex flex-col items-center justify-center p-6 text-center bg-[var(--paper-ivory-85)]">
                        <div className="w-12 h-12 border border-[var(--gold-border-mid)] flex items-center justify-center mb-4 bg-[var(--paper-ivory)]">
                          <Camera className="w-5 h-5 text-[var(--ute-blue)]" />
                        </div>
                        <p className="font-serif-display italic text-xl text-[var(--ink-primary)] mb-1">
                          Archival Portrait
                        </p>
                        <p className="font-sans-label text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                          Personal Graduation Photo
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Secondary Campus Memory Frame */}
                  <div className="bg-[var(--paper-ivory)] border border-[var(--gold-border-mid)] p-2">
                    {GRADUATION_CONFIG.campusPhotoUrl ? (
                      <div className="border border-[var(--gold-border-soft)] aspect-[16/9] overflow-hidden">
                        <img
                          src={GRADUATION_CONFIG.campusPhotoUrl}
                          alt="HCM-UTE Campus Memory"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="border border-[var(--gold-border-soft)] aspect-[16/9] archival-grid flex items-center justify-center gap-3 px-4 text-center bg-[var(--paper-ivory-85)]">
                        <ImageIcon className="w-4 h-4 text-[var(--gold-accent)] shrink-0" />
                        <p className="font-sans-label text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                          HCM-UTE Campus Memory
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[var(--paper-ivory)] border border-[var(--gold-border-mid)] p-7 sm:p-12">
                  <div className="flex items-center gap-2.5 mb-6">
                    <BookOpen className="w-4 h-4 text-[var(--ute-blue)]" />
                    <span className="font-sans-label text-[10px] tracking-[0.24em] uppercase text-[var(--ute-blue)] font-semibold">
                      Candidate for Graduation
                    </span>
                  </div>

                  <h3 className="font-serif-display text-3xl sm:text-4xl text-[var(--ink-primary)] font-medium mb-6">
                    {GRADUATION_CONFIG.graduateName}
                  </h3>

                  <dl className="divide-y divide-[var(--gold-border-subtle)] border-y border-[var(--gold-border-soft)] mb-8">
                    {[
                      {
                        term: 'University',
                        value: GRADUATION_CONFIG.university,
                        sub: BRAND_ASSETS.university.vietnameseName,
                      },
                      { term: 'Major', value: GRADUATION_CONFIG.major },
                      {
                        term: 'Graduation Class',
                        value: `Class of ${GRADUATION_CONFIG.graduationClass}`,
                      },
                    ].map((row) => (
                      <div
                        key={row.term}
                        className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4"
                      >
                        <dt className="font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] pt-1">
                          {row.term}
                        </dt>
                        <dd className="sm:col-span-2 font-serif-body text-lg text-[var(--ink-primary)]">
                          <div>{row.value}</div>
                          {row.sub && (
                            <div className="text-sm italic text-[var(--ink-muted)] mt-0.5">
                              {row.sub}
                            </div>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="space-y-4 font-serif-body text-lg text-[var(--ink-muted)] leading-relaxed">
                    <p>
                      Four years in Information Technology at{' '}
                      {BRAND_ASSETS.university.shortName} have been a defining
                      chapter of curiosity, resilience, and growth—from
                      foundational algorithms and late-night software builds to
                      collaborating with inspiring mentors and peers.
                    </p>
                    <p>
                      More than a degree, this milestone represents the people
                      who stood beside me, encouraged my ambitions, and shaped
                      the person I am stepping forward as today.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
           * SECTION 3: PERSONALIZED INVITATION MESSAGE
           * ================================================================ */}
          <section id="letter" className="py-20 sm:py-28 px-4 sm:px-8 paper-grain">
            <div className="max-w-3xl mx-auto bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2 sm:p-3 shadow-sm">
              <div className="relative border border-[var(--gold-border-soft)] px-6 py-12 sm:px-16 sm:py-16 overflow-hidden">
                <div
                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.04]"
                  aria-hidden="true"
                >
                  <OfficialHcmuteLogo size="watermark" surface="light" />
                </div>

                <div className="relative z-10">
                  <p className="text-center font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-3">
                    A Personal Note • {GROUP_TEMPLATES[resolvedGuest.group].label}
                  </p>
                  <EditorialDivider />

                  <p className="mt-8 font-serif-display text-3xl sm:text-4xl text-[var(--ute-blue)] font-medium mb-6">
                    {resolvedGuest.salutation}
                  </p>

                  <div className="space-y-5 font-serif-body text-lg sm:text-[19px] text-[var(--ink-primary-90)] leading-[1.8]">
                    {GROUP_TEMPLATES[resolvedGuest.group].paragraphs.map(
                      (paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      )
                    )}
                  </div>

                  {resolvedGuest.postscript && (
                    <p className="mt-7 pt-5 border-t border-[var(--gold-border-subtle)] font-serif-body italic text-base sm:text-lg text-[var(--ink-muted)]">
                      {resolvedGuest.postscript}
                    </p>
                  )}

                  <div className="mt-10 pt-4">
                    <p className="font-serif-body text-lg text-[var(--ink-muted)]">
                      {GROUP_TEMPLATES[resolvedGuest.group].signOff}
                    </p>
                    <p className="mt-2 font-serif-display italic text-3xl sm:text-4xl text-[var(--ink-primary)]">
                      {GRADUATION_CONFIG.graduateName}
                    </p>
                    <p className="mt-1 font-sans-label text-[10px] tracking-[0.22em] uppercase text-[var(--gold-accent)]">
                      {GRADUATION_CONFIG.major} • Class of{' '}
                      {GRADUATION_CONFIG.graduationClass} •{' '}
                      {GRADUATION_CONFIG.universityShort}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
           * SECTION 4: EVENT INFORMATION & COUNTDOWN
           * ================================================================ */}
          <section
            id="ceremony"
            className="bg-[var(--paper-parchment)] border-y border-[var(--gold-border-soft)] py-20 sm:py-28 px-4 sm:px-8"
          >
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <p className="font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-2">
                  Ceremony Details
                </p>
                <h2 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium">
                  Event Information
                </h2>
                <EditorialDivider />
              </div>

              <div className="bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-6 sm:p-12 shadow-sm">
                <dl className="divide-y divide-[var(--gold-border-soft)] border-y border-[var(--gold-border-mid)]">
                  {[
                    { label: 'Event', value: 'Graduation Ceremony' },
                    { label: 'Date', value: GRADUATION_CONFIG.ceremonyDate },
                    { label: 'Time', value: GRADUATION_CONFIG.ceremonyTime },
                    { label: 'Venue', value: GRADUATION_CONFIG.ceremonyVenue },
                    { label: 'Address', value: GRADUATION_CONFIG.ceremonyAddress },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="py-4 sm:py-5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-6 items-baseline"
                    >
                      <dt className="sm:col-span-3 font-sans-label text-[10px] tracking-[0.22em] uppercase text-[var(--ute-blue)] font-semibold">
                        {item.label}
                      </dt>
                      <dd className="sm:col-span-9 font-serif-body text-lg sm:text-xl text-[var(--ink-primary)]">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <CountdownBlock targetIsoDate={GRADUATION_CONFIG.targetIsoDate} />

                <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleCalendarClick}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Add to Google Calendar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMapsClick}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[var(--ute-blue)]" />
                    <span>Open in Google Maps</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
           * SECTION 5: GOOGLE MAPS & LOCATION
           * ================================================================ */}
          <section
            id="location"
            className="py-20 sm:py-28 px-4 sm:px-8 paper-grain"
          >
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-14">
                <p className="font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-2">
                  Venue &amp; Directions
                </p>
                <h2 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium">
                  Location Guide
                </h2>
                <EditorialDivider />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 bg-[var(--paper-ivory)] border border-[var(--gold-border-mid)] p-7 sm:p-10 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[var(--ute-blue)] mb-4">
                      <Compass className="w-4 h-4" />
                      <span className="font-sans-label text-[10px] tracking-[0.22em] uppercase font-semibold">
                        Ceremony Venue
                      </span>
                    </div>

                    <h3 className="font-serif-display text-2xl sm:text-3xl text-[var(--ink-primary)] font-medium mb-3">
                      {GRADUATION_CONFIG.ceremonyVenue}
                    </h3>

                    <p className="font-serif-body text-lg text-[var(--ink-muted)] leading-relaxed mb-6">
                      {GRADUATION_CONFIG.ceremonyAddress}
                    </p>

                    <div className="pt-5 border-t border-[var(--gold-border-soft)] space-y-2.5">
                      <p className="font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-primary)]">
                        Arrival &amp; Parking Guidance
                      </p>
                      <p className="font-serif-body text-base text-[var(--ink-muted)] leading-relaxed">
                        {GRADUATION_CONFIG.arrivalNotes}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-[var(--gold-border-soft)] flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleMapsClick}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[10px] tracking-[0.18em] uppercase transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Get Directions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          `${GRADUATION_CONFIG.ceremonyVenue} — ${GRADUATION_CONFIG.ceremonyAddress}`,
                          'Venue address copied to clipboard'
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[10px] tracking-[0.18em] uppercase transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Address</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2.5 flex flex-col">
                  <div className="relative flex-1 min-h-[380px] sm:min-h-[440px] border border-[var(--gold-border-soft)] overflow-hidden bg-[var(--paper-parchment-70)]">
                    <iframe
                      title="HCM-UTE Campus Map"
                      src={GRADUATION_CONFIG.googleMapsEmbedUrl}
                      className="absolute inset-0 w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                  <div className="pt-2.5 flex items-center justify-between gap-3 px-1">
                    <span className="font-sans-label text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)] truncate">
                      {GRADUATION_CONFIG.ceremonyAddress}
                    </span>
                    <button
                      type="button"
                      onClick={handleMapsClick}
                      className="shrink-0 inline-flex items-center gap-1.5 text-[var(--ute-blue)] hover:text-[var(--ute-regal)] font-sans-label text-[10px] tracking-[0.18em] uppercase transition-colors"
                    >
                      <span>Open in Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
           * SECTION 6: RSVP & PUBLIC GUESTBOOK WISHES
           * ================================================================ */}
          <RsvpAndGuestbook
            guest={resolvedGuest}
            onNotify={showToast}
            EditorialDivider={EditorialDivider}
          />

          {/* ================================================================
           * SECTION 7: CLOSING PLATE
           * ================================================================ */}
          <footer className="bg-[var(--ute-navy)] text-[var(--paper-ivory)] py-20 sm:py-24 px-4 sm:px-8">
            <div className="max-w-4xl mx-auto border border-white/25 p-2 sm:p-3">
              <div className="border border-white/15 px-6 py-12 sm:px-14 sm:py-16 text-center">
                <div className="flex justify-center mb-6">
                  <OfficialHcmuteLogo size="md" surface="dark" />
                </div>

                <blockquote className="font-serif-display italic text-2xl sm:text-4xl text-[var(--paper-ivory)] leading-snug max-w-2xl mx-auto">
                  “I look forward to celebrating this special moment with you.”
                </blockquote>

                <EditorialDivider light />

                <p className="font-serif-body text-lg text-[var(--paper-parchment-85)] mt-6">
                  With gratitude,
                </p>
                <p className="font-serif-display italic text-3xl sm:text-4xl text-[var(--gold-champagne)] mt-2">
                  {GRADUATION_CONFIG.graduateName}
                </p>
                <p className="mt-3 font-sans-label text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-[var(--gold-light)]">
                  {GRADUATION_CONFIG.major} • Class of{' '}
                  {GRADUATION_CONFIG.graduationClass} •{' '}
                  {GRADUATION_CONFIG.universityShort}
                </p>

                <div className="mt-10 pt-8 border-t border-white/15 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        personalShareUrl,
                        `Personal invitation link copied for ${resolvedGuest.displayName}`
                      )
                    }
                    className="inline-flex items-center gap-2.5 px-7 py-3 bg-[var(--paper-ivory)] hover:bg-[var(--paper-parchment)] text-[var(--ute-navy)] font-sans-label text-[10px] sm:text-[11px] tracking-[0.2em] uppercase transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Personal Invitation Link</span>
                  </button>
                  <p className="font-serif-body text-sm text-[var(--paper-parchment-75)]">
                    Ready to share via Zalo, Messenger, or Email
                  </p>
                </div>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* Host Link Switcher (visible in local dev or when ?demo=1 is added to URL) */}
      {showHostToolbar && (
        <HostLinkToolbar
          currentSlug={routeState.slug}
          isOpen={toolbarOpen}
          setIsOpen={setToolbarOpen}
          onSelectSlug={handleSelectSlug}
          onCopyUrl={(url) => handleCopyText(url, 'Invitation URL copied')}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex items-center gap-2.5 px-4 py-3 bg-[var(--ute-navy)] text-[var(--paper-ivory)] border border-[var(--gold-border-strong)] shadow-xl"
        >
          <Check className="w-4 h-4 text-[var(--gold-champagne)] shrink-0" />
          <span className="font-sans-label text-[11px] tracking-[0.08em]">
            {toastMessage}
          </span>
        </div>
      )}
    </div>
  );
}
