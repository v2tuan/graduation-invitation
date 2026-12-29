import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Calendar,
  MapPin,
  Share2,
  Check,
  Copy,
  ExternalLink,
  Compass,
  SlidersHorizontal,
  X,
  Clock,
  Navigation,
  Volume2,
  VolumeX,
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
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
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
 * 4B. HARVARD EDITORIAL DATE & COUNTDOWN PLATE (CALENDAR + COUNTDOWN UNIFIED)
 * ============================================================================ */
function CeremonyDatePlate({ targetIsoDate }) {
  const [timeLeft, setTimeLeft] = useState(null);

  const calendarData = useMemo(() => {
    const dt = new Date(targetIsoDate || '2027-01-09T08:00:00+07:00');
    const year = dt.getFullYear();
    const month = dt.getMonth();
    const ceremonyDay = dt.getDate();

    const monthLabel = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(dt);

    const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const mondayOffset = (firstDayOfMonth + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < mondayOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

    return { monthLabel, ceremonyDay, cells };
  }, [targetIsoDate]);

  useEffect(() => {
    if (!targetIsoDate) {
      setTimeLeft(null);
      return;
    }

    const compute = () => {
      const target = new Date(targetIsoDate).getTime();
      const diff = Math.max(0, target - Date.now());
      setTimeLeft({
        days: String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, '0'),
        hours: String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, '0'),
        minutes: String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, '0'),
        seconds: String(Math.floor((diff / 1000) % 60)).padStart(2, '0'),
      });
    };

    compute();
    const timer = setInterval(compute, 1000);
    return () => clearInterval(timer);
  }, [targetIsoDate]);

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const units = [
    { label: 'Days', value: timeLeft ? timeLeft.days : '--' },
    { label: 'Hours', value: timeLeft ? timeLeft.hours : '--' },
    { label: 'Minutes', value: timeLeft ? timeLeft.minutes : '--' },
    { label: 'Seconds', value: timeLeft ? timeLeft.seconds : '--' },
  ];

  return (
    <div className="h-full bg-[var(--paper-parchment-70)] border border-[var(--gold-border-strong)] p-1.5">
      <div className="h-full bg-[var(--paper-ivory)] border border-[var(--gold-border-soft)] p-5 sm:p-6 flex flex-col justify-between gap-6">
        {/* Top: Harvard Archival Monthly Calendar */}
        <div>
          <div className="flex items-baseline justify-between pb-3 mb-3 border-b border-[var(--gold-border-soft)]">
            <span className="font-serif-display text-2xl text-[var(--ute-blue)] font-semibold tracking-tight">
              {calendarData.monthLabel}
            </span>
            <span className="font-sans-label text-[9px] tracking-[0.22em] uppercase text-[var(--gold-accent)] font-medium">
              Save the Date
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {weekdays.map((day) => (
              <div
                key={day}
                className="font-sans-label text-[9px] tracking-[0.14em] uppercase text-[var(--ink-muted)] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center">
            {calendarData.cells.map((day, idx) => {
              const isCeremony = day === calendarData.ceremonyDay;
              return (
                <div
                  key={idx}
                  className={`h-8 flex items-center justify-center font-serif-body text-sm sm:text-base ${
                    day === null
                      ? ''
                      : isCeremony
                      ? 'w-8 mx-auto bg-[var(--ute-blue)] text-[var(--gold-champagne)] font-semibold ring-1 ring-offset-2 ring-[var(--gold-accent)]'
                      : 'text-[var(--ink-primary)]'
                  }`}
                  aria-label={
                    isCeremony
                      ? `Ceremony Date: ${calendarData.monthLabel} ${day}`
                      : undefined
                  }
                >
                  {day ?? ''}
                </div>
              );
            })}
          </div>
        </div>

        {/* Ornamental Hairline Separator */}
        <div className="flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-[#B69146]/35" />
          <span className="w-2 h-2 rotate-45 border border-[#B69146] flex items-center justify-center">
            <span className="w-0.5 h-0.5 bg-[#ED3237]" />
          </span>
          <span className="h-px flex-1 bg-[#B69146]/35" />
        </div>

        {/* Bottom: Harmonized Compact Countdown */}
        <div>
          <div className="flex items-center justify-center gap-1.5 mb-3.5">
            <Clock className="w-3.5 h-3.5 text-[var(--gold-accent)]" />
            <p className="font-sans-label text-[9px] tracking-[0.24em] uppercase text-[var(--ink-muted)]">
              Countdown to the Ceremony
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {units.map((u) => (
              <div
                key={u.label}
                className="bg-[var(--paper-parchment-70)] border border-[var(--gold-border-mid)] py-3 px-1 text-center"
              >
                <div className="font-serif-display text-2xl sm:text-3xl font-medium text-[var(--ute-blue)] leading-none tabular-nums">
                  {u.value}
                </div>
                <div className="mt-1.5 font-sans-label text-[8px] sm:text-[9px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                  {u.label}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3.5 text-center font-serif-body italic text-xs sm:text-sm text-[var(--ink-muted)]">
            Counting down the moments until we gather in celebration.
          </p>
        </div>
      </div>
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
  const [isOpened, setIsOpened] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('opened') === '1';
    } catch {
      return false;
    }
  });
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  const fadeIntervalRef = useRef(null);
  const showHostToolbar = useMemo(() => shouldShowToolbar(), []);

  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    };
  }, []);

  const hasSeekedInitialRef = useRef(false);

  const startMusicWithFade = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !GRADUATION_CONFIG.bgMusicUrl) return;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);

    const startAt = Number(GRADUATION_CONFIG.bgMusicStartTime) || 0;
    const seekToStartIfNeeded = () => {
      if (!hasSeekedInitialRef.current && startAt > 0) {
        try {
          if (audio.readyState >= 1) {
            audio.currentTime = startAt;
            hasSeekedInitialRef.current = true;
          } else {
            const onMeta = () => {
              if (!hasSeekedInitialRef.current) {
                audio.currentTime = startAt;
                hasSeekedInitialRef.current = true;
              }
            };
            audio.addEventListener('loadedmetadata', onMeta, { once: true });
          }
        } catch {
          // Ignore seek errors before metadata is ready
        }
      }
    };

    seekToStartIfNeeded();
    audio.volume = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          seekToStartIfNeeded();
          setIsMusicPlaying(true);
          let vol = 0;
          fadeIntervalRef.current = setInterval(() => {
            vol = Math.min(0.38, vol + 0.04);
            if (audioRef.current) audioRef.current.volume = vol;
            if (vol >= 0.38) {
              clearInterval(fadeIntervalRef.current);
              fadeIntervalRef.current = null;
            }
          }, 120);
        })
        .catch(() => {
          setIsMusicPlaying(false);
        });
    }
  }, []);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMusicPlaying) {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      startMusicWithFade();
    }
  }, [isMusicPlaying, startMusicWithFade]);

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

  const handleOpenInvitation = useCallback(
    (targetSectionId = null) => {
      setIsOpened(true);
      startMusicWithFade();
      if (targetSectionId) {
        setTimeout(() => {
          const el = document.getElementById(targetSectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [startMusicWithFade]
  );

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
      ) : !isOpened ? (
        /* ====================================================================
         * COVER GATE (ORIGINAL HERO PROMOTED TO FULL-SCREEN COVER PAGE)
         * ==================================================================== */
        <section className="relative min-h-screen flex items-center justify-center px-4 sm:px-8 py-10 sm:py-14 paper-grain">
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

              <div className="reveal-4 mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenInvitation()}
                  className="px-9 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[11px] tracking-[0.24em] uppercase transition-colors"
                >
                  Open Invitation
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenInvitation('rsvp')}
                  className="px-7 py-3.5 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
                >
                  RSVP &amp; Wishes
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="reveal-1">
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
           * SECTION 1: PERSONALIZED INVITATION MESSAGE (PROMOTED TO HERO)
           * ================================================================ */}
          <section
            id="letter"
            className="relative min-h-[calc(100vh-4.25rem)] flex items-center justify-center px-4 sm:px-8 py-12 sm:py-16 paper-grain"
          >
            <div className="w-full max-w-4xl mx-auto bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2 sm:p-3 shadow-sm">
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
           * SECTION 2: EVENT INFORMATION, CALENDAR & COUNTDOWN
           * ================================================================ */}
          <section
            id="ceremony"
            className="bg-[var(--paper-parchment)] border-y border-[var(--gold-border-soft)] py-20 sm:py-28 px-4 sm:px-8"
          >
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <p className="font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-2">
                  Ceremony Details
                </p>
                <h2 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium">
                  Event Information
                </h2>
                <EditorialDivider />
              </div>

              <div className="bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-6 sm:p-10 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  {/* Left Column: Structured Harvard Editorial Schedule + Action Buttons */}
                  <div className="lg:col-span-6 flex flex-col justify-between">
                    <div>
                      <p className="font-sans-label text-[10px] tracking-[0.24em] uppercase text-[var(--gold-accent)] mb-4">
                        Order of the Day
                      </p>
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
                            className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline"
                          >
                            <dt className="sm:col-span-4 font-sans-label text-[10px] tracking-[0.22em] uppercase text-[var(--ute-blue)] font-semibold">
                              {item.label}
                            </dt>
                            <dd className="sm:col-span-8 font-serif-body text-lg text-[var(--ink-primary)] leading-snug">
                              {item.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="mt-7 flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={handleCalendarClick}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] font-sans-label text-[10px] tracking-[0.2em] uppercase transition-colors"
                      >
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>Add to Calendar</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleMapsClick}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[10px] tracking-[0.2em] uppercase transition-colors"
                      >
                        <MapPin className="w-4 h-4 text-[var(--ute-blue)] shrink-0" />
                        <span>Open in Maps</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Unified Archival Calendar + Countdown Plate */}
                  <div className="lg:col-span-6">
                    <CeremonyDatePlate targetIsoDate={GRADUATION_CONFIG.targetIsoDate} />
                  </div>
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
                        Arrival &amp; Photo Session Guidance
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
                  {GRADUATION_CONFIG.bgMusicCredit && (
                    <p className="mt-2 font-sans-label text-[9px] tracking-[0.08em] text-white/50">
                      {GRADUATION_CONFIG.bgMusicCredit}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* Background Music Element & Discreet Harvard-Styled Floating Toggle */}
      {GRADUATION_CONFIG.bgMusicUrl && (
        <>
          <audio
            ref={audioRef}
            src={GRADUATION_CONFIG.bgMusicUrl}
            loop
            preload="auto"
            onEnded={() => setIsMusicPlaying(false)}
          />
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={isMusicPlaying ? 'Pause background music' : 'Play background music'}
            title={GRADUATION_CONFIG.bgMusicTitle}
            className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 bg-[var(--ute-navy)] hover:bg-[var(--ute-regal)] text-[var(--paper-ivory)] border border-[var(--gold-border-strong)] shadow-lg font-sans-label text-[10px] tracking-[0.18em] uppercase transition-colors"
          >
            {isMusicPlaying ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold-champagne)] animate-pulse" />
                <Volume2 className="w-3.5 h-3.5 text-[var(--gold-champagne)]" />
                <span>Canon in D</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[var(--gold-light)]" />
                <span>Play Music</span>
              </>
            )}
          </button>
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
