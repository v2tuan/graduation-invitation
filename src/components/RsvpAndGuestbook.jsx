import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Send,
  Heart,
  Users,
  RefreshCw,
  Feather,
  Loader2,
} from 'lucide-react';
import { GRADUATION_CONFIG } from '../data/invitationData';

const LOCAL_STORAGE_KEY = 'hcmute_grad_2026_wishes_v1';

function formatWishDate(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function loadLocalWishes() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalWish(entry) {
  try {
    const existing = loadLocalWishes();
    const next = [entry, ...existing].slice(0, 100);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export default function RsvpAndGuestbook({ guest, onNotify, EditorialDivider }) {
  const defaultName =
    guest && guest.slug !== 'general' && !guest.isGroupInvite
      ? guest.displayName
      : '';

  const [name, setName] = useState(defaultName);
  const [attendance, setAttendance] = useState('attending');
  const [guestCount, setGuestCount] = useState(1);
  const [wish, setWish] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [wishes, setWishes] = useState([]);
  const [loadingWishes, setLoadingWishes] = useState(true);

  const scriptUrl = GRADUATION_CONFIG.googleAppsScriptUrl;

  // Keep pre-filled name synced when switching guest slug
  useEffect(() => {
    setName(
      guest && guest.slug !== 'general' && !guest.isGroupInvite
        ? guest.displayName
        : ''
    );
    setSubmitted(false);
  }, [guest]);

  const fetchWishes = useCallback(async () => {
    setLoadingWishes(true);
    if (!scriptUrl) {
      setWishes(loadLocalWishes());
      setLoadingWishes(false);
      return;
    }

    try {
      const res = await fetch(scriptUrl, { method: 'GET' });
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.wishes)) {
        setWishes(data.wishes);
      } else {
        setWishes(loadLocalWishes());
      }
    } catch {
      setWishes(loadLocalWishes());
    } finally {
      setLoadingWishes(false);
    }
  }, [scriptUrl]);

  useEffect(() => {
    fetchWishes();
  }, [fetchWishes]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedWish = wish.trim();

    if (!trimmedName) {
      setErrorMsg('Please enter your name before submitting.');
      return;
    }

    const payload = {
      guestSlug: guest ? guest.slug : 'general',
      group: guest ? guest.group : 'general',
      name: trimmedName,
      attendance,
      guestCount: attendance === 'attending' ? Number(guestCount) : 0,
      wish: trimmedWish,
    };

    setSubmitting(true);

    try {
      let savedEntry = {
        id: `local-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ...payload,
      };

      if (scriptUrl) {
        // Use text/plain to avoid CORS preflight with Google Apps Script
        const res = await fetch(scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!result || !result.ok) {
          throw new Error(result?.error || 'Could not save response.');
        }
        if (result.entry) {
          savedEntry = result.entry;
        }
      } else {
        saveLocalWish(savedEntry);
      }

      if (trimmedWish) {
        setWishes((prev) => [savedEntry, ...prev]);
      }

      setSubmitted(true);
      setWish('');
      onNotify?.(
        attendance === 'attending'
          ? 'Thank you! Your attendance and wishes have been recorded.'
          : 'Thank you for letting me know and for your warm wishes.'
      );
    } catch {
      setErrorMsg(
        'Unable to submit right now. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="rsvp"
      className="bg-[var(--paper-parchment)] border-y border-[var(--gold-border-soft)] py-20 sm:py-28 px-4 sm:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <p className="font-sans-label text-[10px] tracking-[0.26em] uppercase text-[var(--gold-accent)] mb-2">
            Respond &amp; Guestbook
          </p>
          <h2 className="font-serif-display text-3xl sm:text-5xl text-[var(--ink-primary)] font-medium">
            RSVP &amp; Wishes
          </h2>
          {EditorialDivider ? <EditorialDivider /> : null}
          <p className="font-serif-body text-lg text-[var(--ink-muted)] max-w-2xl mx-auto">
            Kindly confirm your attendance and leave a graduation wish—your note
            will be cherished in this keepsake guestbook.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: RSVP & Wish Form */}
          <div className="lg:col-span-5 bg-[var(--paper-ivory)] border border-[var(--gold-border-strong)] p-2 shadow-sm">
            <div className="border border-[var(--gold-border-soft)] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[var(--ute-blue)] mb-5">
                <Feather className="w-4 h-4" />
                <span className="font-sans-label text-[10px] tracking-[0.22em] uppercase font-semibold">
                  Confirm Attendance
                </span>
              </div>

              {submitted ? (
                <div className="py-6 text-center">
                  <div className="w-12 h-12 mx-auto mb-4 bg-[var(--ute-blue-soft)] border border-[var(--ute-blue-border)] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-[var(--ute-blue)]" />
                  </div>
                  <h3 className="font-serif-display text-2xl sm:text-3xl text-[var(--ink-primary)] mb-2">
                    Response Recorded
                  </h3>
                  <p className="font-serif-body text-base text-[var(--ink-muted)] leading-relaxed mb-6">
                    {attendance === 'attending'
                      ? `Thank you, ${name}! I look forward to celebrating with you on ${GRADUATION_CONFIG.ceremonyDate}.`
                      : `Thank you for your thoughtful response, ${name}. Your warm wishes mean so much to me.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-5 py-2.5 border border-[var(--gold-border-strong)] hover:border-[var(--ute-blue)] text-[var(--ink-primary)] hover:text-[var(--ute-blue)] font-sans-label text-[10px] tracking-[0.2em] uppercase transition-colors"
                  >
                    Submit Another Note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Guest Name */}
                  <div>
                    <label
                      htmlFor="rsvp-name"
                      className="block font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] mb-2"
                    >
                      Your Name
                    </label>
                    <input
                      id="rsvp-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      maxLength={120}
                      required
                      className="w-full px-3.5 py-2.5 bg-white border border-[var(--gold-border-mid)] focus:border-[var(--ute-blue)] focus:outline-none font-serif-body text-base text-[var(--ink-primary)]"
                    />
                  </div>

                  {/* Attendance Choice */}
                  <div>
                    <span className="block font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] mb-2">
                      Will You Attend?
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAttendance('attending')}
                        className={`px-3.5 py-2.5 border text-left transition-colors ${
                          attendance === 'attending'
                            ? 'bg-[var(--ute-blue)] text-[var(--paper-ivory)] border-[var(--ute-blue)]'
                            : 'bg-white text-[var(--ink-primary)] border-[var(--gold-border-mid)] hover:border-[var(--ute-blue)]'
                        }`}
                      >
                        <span className="block font-sans-label text-[10px] tracking-[0.16em] uppercase font-medium">
                          Joyfully Attending
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAttendance('declining')}
                        className={`px-3.5 py-2.5 border text-left transition-colors ${
                          attendance === 'declining'
                            ? 'bg-[var(--ute-blue)] text-[var(--paper-ivory)] border-[var(--ute-blue)]'
                            : 'bg-white text-[var(--ink-primary)] border-[var(--gold-border-mid)] hover:border-[var(--ute-blue)]'
                        }`}
                      >
                        <span className="block font-sans-label text-[10px] tracking-[0.16em] uppercase font-medium">
                          Unable to Attend
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Guest Count */}
                  {attendance === 'attending' && (
                    <div>
                      <label
                        htmlFor="rsvp-count"
                        className="flex items-center gap-1.5 font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] mb-2"
                      >
                        <Users className="w-3.5 h-3.5 text-[var(--gold-accent)]" />
                        <span>Number of Guests</span>
                      </label>
                      <select
                        id="rsvp-count"
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 bg-white border border-[var(--gold-border-mid)] focus:border-[var(--ute-blue)] focus:outline-none font-serif-body text-base text-[var(--ink-primary)]"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n === 1 ? '1 Guest (Just me)' : `${n} Guests`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Graduation Wish */}
                  <div>
                    <label
                      htmlFor="rsvp-wish"
                      className="block font-sans-label text-[10px] tracking-[0.2em] uppercase text-[var(--ink-muted)] mb-2"
                    >
                      Leave a Graduation Wish{' '}
                      <span className="normal-case tracking-normal italic font-serif-body text-xs">
                        (displayed publicly below)
                      </span>
                    </label>
                    <textarea
                      id="rsvp-wish"
                      rows={4}
                      value={wish}
                      onChange={(e) => setWish(e.target.value)}
                      placeholder="Write a warm message or congratulations for Võ Văn Tuấn..."
                      maxLength={1000}
                      className="w-full px-3.5 py-2.5 bg-white border border-[var(--gold-border-mid)] focus:border-[var(--ute-blue)] focus:outline-none font-serif-body text-base text-[var(--ink-primary)] resize-y"
                    />
                  </div>

                  {errorMsg && (
                    <p className="font-serif-body text-sm text-[var(--ute-red)]">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[var(--ute-blue)] hover:bg-[var(--ute-regal)] disabled:opacity-60 text-[var(--paper-ivory)] font-sans-label text-[11px] tracking-[0.2em] uppercase transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Confirm &amp; Send Wish</span>
                      </>
                    )}
                  </button>

                  {!scriptUrl && (
                    <p className="font-serif-body italic text-xs text-[var(--ink-muted)] text-center">
                      Preview mode: responses are saved in this browser until{' '}
                      <code className="font-mono text-[11px]">
                        VITE_GOOGLE_SCRIPT_URL
                      </code>{' '}
                      is connected.
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>

          {/* Right Column: Public Wishes Wall */}
          <div className="lg:col-span-7 bg-[var(--paper-ivory)] border border-[var(--gold-border-mid)] p-6 sm:p-10">
            <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-[var(--gold-border-soft)]">
              <div className="flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-[var(--gold-accent)]" />
                <div>
                  <h3 className="font-serif-display text-2xl sm:text-3xl text-[var(--ink-primary)] leading-none">
                    Guestbook Wishes
                  </h3>
                  <p className="mt-1 font-sans-label text-[10px] tracking-[0.18em] uppercase text-[var(--ink-muted)]">
                    {wishes.length}{' '}
                    {wishes.length === 1 ? 'Message' : 'Messages'} Shared
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={fetchWishes}
                disabled={loadingWishes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--gold-border-mid)] hover:border-[var(--ute-blue)] text-[var(--ink-muted)] hover:text-[var(--ute-blue)] font-sans-label text-[9px] tracking-[0.18em] uppercase transition-colors"
                title="Refresh wishes"
              >
                <RefreshCw
                  className={`w-3 h-3 ${loadingWishes ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>

            {loadingWishes ? (
              <div className="py-14 text-center text-[var(--ink-muted)]">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-3 text-[var(--ute-blue)]" />
                <p className="font-serif-body italic text-base">
                  Loading graduation wishes...
                </p>
              </div>
            ) : wishes.length === 0 ? (
              <div className="py-14 px-4 text-center border border-dashed border-[var(--gold-border-strong)] bg-[var(--paper-parchment-70)]">
                <p className="font-serif-display italic text-2xl text-[var(--ink-primary)] mb-2">
                  Be the First to Sign the Guestbook
                </p>
                <p className="font-serif-body text-base text-[var(--ink-muted)] max-w-md mx-auto">
                  Leave a congratulatory note on the left—your message will
                  appear right here for friends and family to read.
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
                {wishes.map((item) => (
                  <article
                    key={item.id}
                    className="p-5 bg-[var(--paper-parchment-70)] border border-[var(--gold-border-soft)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <h4 className="font-serif-display text-xl text-[var(--ute-blue)] font-semibold">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 font-sans-label text-[9px] tracking-[0.16em] uppercase border ${
                            item.attendance === 'attending'
                              ? 'bg-[var(--ute-blue-soft)] border-[var(--ute-blue-border)] text-[var(--ute-blue)]'
                              : 'bg-[var(--paper-ivory)] border-[var(--gold-border-mid)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {item.attendance === 'attending'
                            ? 'Attending'
                            : 'Warm Wishes'}
                        </span>
                        {item.timestamp && (
                          <span className="font-sans-label text-[10px] text-[var(--ink-muted)]">
                            {formatWishDate(item.timestamp)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="font-serif-body text-base sm:text-[17px] text-[var(--ink-primary-90)] leading-relaxed whitespace-pre-line">
                      “{item.wish}”
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
