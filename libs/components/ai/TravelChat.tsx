import React, { FormEvent, Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useReactiveVar } from '@apollo/client';
import { userVar } from '../../../apollo/store';
import {
  ArrowForwardRounded,
  ArrowUpward,
  Close,
  CloseFullscreen,
  ExploreOutlined,
  HotelOutlined,
  MapOutlined,
  NorthEast,
  OpenInFull,
  RestartAlt,
  StopRounded,
} from '@mui/icons-material';
import { getImageUrl } from '../../config';
import type { TravelChatCard as Card, TravelChatCatalog, TravelChatMessage as Message, TravelChatPhase } from '../../types/ai';
import { ChatLimitError, chatErrorMessage, chatHistoryStorageKey, completedChatHistory, readChatHistory, streamMessage } from './travelChat.client';
import { useI18n } from '../../i18n';

const detailPath = { hotel: '/property/detail', tour: '/tour/detail', destination: '/destination/detail' };
const WELCOME_BANNER_IMAGE = '/img/hero-slides/slide-9.jpg?v=user9';
const appleEase = [0.16, 1, 0.3, 1] as const;
const phaseMessageKeys: Record<TravelChatPhase, string> = {
  checking: 'travelChat.phaseChecking',
  searching: 'travelChat.phaseSearching',
  answering: 'travelChat.phaseAnswering',
};

/** Bespoke four-point starlight emblem for the floating launcher so AI is recognized at a glance */
function AuroraAiSparkIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="aurora-ai-spark-main"
        d="M10.2 3.2C10.55 7.45 12.05 8.95 16.3 9.3C12.05 9.65 10.55 11.15 10.2 15.4C9.85 11.15 8.35 9.65 4.1 9.3C8.35 8.95 9.85 7.45 10.2 3.2Z"
        fill="#ffffff"
      />
      <path
        className="aurora-ai-spark-accent"
        d="M18 12.6C18.22 14.95 19.05 15.78 21.4 16C19.05 16.22 18.22 17.05 18 19.4C17.78 17.05 16.95 16.22 14.6 16C16.95 15.78 17.78 14.95 18 12.6Z"
        fill="#ffbc00"
      />
      <path
        className="aurora-ai-spark-mini"
        d="M17.2 4.2C17.32 5.45 17.75 5.88 19 6C17.75 6.12 17.32 6.55 17.2 7.8C17.08 6.55 16.65 6.12 15.4 6C16.65 5.88 17.08 5.45 17.2 4.2Z"
        fill="#ffdd6b"
      />
    </svg>
  );
}

/** Bespoke geometric compass emblem for Aurora AI (navigation identity, zero external assets) */
function AuroraCompassIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.86"
      />
      <path
        d="M12 2.75V4.35M12 19.65V21.25M2.75 12H4.35M19.65 12H21.25"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.45"
      />
      <g className="aurora-compass-needle">
        <path
          d="M15.85 8.15L13.35 13.35L10.65 10.65L15.85 8.15Z"
          fill="var(--compass-accent, #ffbc00)"
        />
        <path
          d="M8.15 15.85L10.65 10.65L13.35 13.35L8.15 15.85Z"
          fill="currentColor"
          opacity="0.58"
        />
        <circle cx="12" cy="12" r="1.1" fill="currentColor" />
      </g>
    </svg>
  );
}

/** Delicate curved dashed flight path and tiny aircraft across the empty-state panoramic sky */
function WelcomeFlightArc() {
  return (
    <svg
      className="aurora-travel-chat__welcome-arc"
      viewBox="0 0 360 112"
      fill="none"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="30" cy="68" r="6" fill="#ffbc00" opacity="0.26" />
      <circle cx="30" cy="68" r="2.4" fill="#ffbc00" />
      <path
        d="M36 64C108 20 208 14 294 34"
        stroke="#ffffff"
        strokeOpacity="0.72"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeDasharray="3.5 5"
      />
      <g transform="translate(302 36) rotate(14)">
        <path
          d="M-6 -1.1L-1.2 -0.9L2.2 -5.8L3.7 -5.4L1.8 -0.7L5.6 -0.3L7.2 -2.2L8.2 -1.9L7.2 0L8.2 1.9L7.2 2.2L5.6 0.3L1.8 0.7L3.7 5.4L2.2 5.8L-1.2 0.9L-6 1.1L-6.8 0L-6 -1.1Z"
          fill="#ffffff"
          opacity="0.94"
        />
      </g>
    </svg>
  );
}

/** Safe, dependency-free inline markdown (**bold**, `code`) */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <Fragment key={`${keyPrefix}-t-${idx++}`}>
          {line.slice(lastIndex, match.index)}
        </Fragment>,
      );
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`}>{token.slice(2, -2)}</strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={`${keyPrefix}-c-${idx++}`}>{token.slice(1, -1)}</code>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(
      <Fragment key={`${keyPrefix}-e-${idx++}`}>
        {line.slice(lastIndex)}
      </Fragment>,
    );
  }
  return parts;
}

/** Safe block markdown renderer (paragraphs, headings, bullet & numbered lists) */
function renderFormattedText(text: string): React.ReactNode {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listType: 'ul' | 'ol' | null = null;
  let listItems: React.ReactNode[] = [];
  let paraLines: string[] = [];

  const flushParagraph = () => {
    if (!paraLines.length) return;
    const blockIdx = blocks.length;
    blocks.push(
      <p key={`p-${blockIdx}`} className="aurora-travel-chat__para">
        {paraLines.map((line, i) => (
          <Fragment key={`pl-${i}`}>
            {i > 0 && <br />}
            {renderInline(line, `p-${blockIdx}-${i}`)}
          </Fragment>
        ))}
      </p>,
    );
    paraLines = [];
  };

  const flushList = () => {
    if (!listType || !listItems.length) return;
    const blockIdx = blocks.length;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${blockIdx}`} className="aurora-travel-chat__list">
          {listItems}
        </ul>,
      );
    } else {
      blocks.push(
        <ol key={`ol-${blockIdx}`} className="aurora-travel-chat__list aurora-travel-chat__list--ordered">
          {listItems}
        </ol>,
      );
    }
    listType = null;
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      return;
    }

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push(
        <p key={`h-${index}`} className="aurora-travel-chat__heading">
          {renderInline(headingMatch[1], `h-${index}`)}
        </p>,
      );
      return;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushParagraph();
      if (listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(
        <li key={`li-${index}`}>{renderInline(ulMatch[1], `ul-${index}`)}</li>,
      );
      return;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushParagraph();
      if (listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(
        <li key={`li-${index}`}>{renderInline(olMatch[1], `ol-${index}`)}</li>,
      );
      return;
    }

    flushList();
    paraLines.push(rawLine);
  });

  flushParagraph();
  flushList();

  return blocks.length ? blocks : text;
}

export default function TravelChat() {
  const { t, locale, formatDate } = useI18n();
  const { pathname } = useRouter();
  const shouldReduceMotion = useReducedMotion();
  /** APOLLO REQUESTS **/
  const user = useReactiveVar(userVar);
  const storageKey = chatHistoryStorageKey(user._id);

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [activePrompt, setActivePrompt] = useState('');
  const [pending, setPending] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<TravelChatPhase>('checking');
  const [error, setError] = useState('');
  const [resetAt, setResetAt] = useState<number | null>(null);

  const activeRequest = useRef<AbortController | null>(null);
  const widget = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /** LIFECYCLES **/
  useEffect(() => {
    activeRequest.current?.abort('session-changed');
    activeRequest.current = null;
    setMessages(readChatHistory(storageKey));
    setInput(''); setError(''); setResetAt(null); setPending(''); setActivePrompt(''); setBusy(false);
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      activeRequest.current?.abort('history-sync');
      setMessages(readChatHistory(storageKey));
    };
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      activeRequest.current?.abort('unmount');
    };
  }, [storageKey]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const element = widget.current;
    if (!element) return;
    const resize = () => {
      const inset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      element.style.setProperty('--chat-keyboard', inset + 'px');
      element.style.setProperty('--chat-visual-height', viewport.height + 'px');
      element.dataset.keyboard = String(inset >= 100);
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
      element.style.removeProperty('--chat-keyboard');
      element.style.removeProperty('--chat-visual-height');
      delete element.dataset.keyboard;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(
        () => textareaRef.current?.focus({ preventScroll: true }),
        140,
      );
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !feed.current) return;
    if (messages.length > 0 || busy || pending) {
      feed.current.scrollTop = feed.current.scrollHeight;
    } else {
      feed.current.scrollTop = 0;
    }
  }, [open, messages, pending, busy]);

  useEffect(() => {
    if (resetAt === null) return;
    const timer = window.setTimeout(
      () => setResetAt(null),
      Math.max(0, resetAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [resetAt]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 112) + 'px';
  }, [input, open]);

  /** HANDLERS **/
  function close() {
    setOpen(false);
  }

  function updateHistory(next: Message[]) {
    const recent = next.slice(-40);
    setMessages(recent);
    try {
      if (recent.length) localStorage.setItem(storageKey, JSON.stringify(recent));
      else localStorage.removeItem(storageKey);
    } catch {
      setError(t('travelChat.storageError'));
    }
  }

  async function submitMessage(rawText: string, clearComposer: boolean) {
    const message = rawText.trim();
    if (
      !message ||
      activeRequest.current ||
      (resetAt !== null && resetAt > Date.now())
    ) {
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError('');
    setPending('');
    setActivePrompt(message);
    setPhase('checking');
    let streamedText = '';
    let retrievedCatalog: TravelChatCatalog | undefined;
    if (clearComposer) setInput('');

    try {
      const history = completedChatHistory(messages);
      const hotelCity = messages
        .slice()
        .reverse()
        .find((turn) => !turn.interrupted && turn.hotelCity !== undefined)?.hotelCity;
      const previousReply = messages.slice().reverse().find(turn => turn.role === 'assistant' && (!turn.interrupted || turn.context));
      const context = previousReply?.context ?? {
        searches: [], references: previousReply?.cards?.map(({ kind, id }) => ({ kind, id })) ?? [],
      };
      const reply = await streamMessage(
        { message, history, hotelCity, locale, context },
        controller.signal,
        (delta) => { streamedText += delta; setPending(streamedText); },
        setPhase,
        (catalog) => { retrievedCatalog = catalog; },
      );
      if (controller.signal.aborted) return;
      updateHistory([
        ...messages,
        { role: 'user', text: message },
        {
          role: 'assistant',
          text: reply.message,
          cards: reply.cards,
          hotelCity: reply.hotelCity,
          context: reply.context,
        },
      ]);
    } catch (failure) {
      const stoppedByUser = controller.signal.aborted && controller.signal.reason === 'user-stop';
      if (!controller.signal.aborted || stoppedByUser) {
        if (clearComposer) setInput(message);
        if (streamedText.trim() || retrievedCatalog?.cards?.length) {
          updateHistory([...messages, { role: 'user', text: message }, {
            ...retrievedCatalog, role: 'assistant',
            text: streamedText.trim() ? streamedText : t('travelChat.catalogResultsReady'), interrupted: true,
          }]);
        }
        if (failure instanceof ChatLimitError) setResetAt(failure.resetAt);
        else setError(t(stoppedByUser ? 'travelChat.interrupted' : chatErrorMessage(failure)));
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setBusy(false);
        setPending('');
        setActivePrompt('');
      }
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitMessage(input, true);
  }

  const kindLabel = (kind: Card['kind']) => {
    if (kind === 'hotel') return t('travelChat.kindHotel');
    if (kind === 'tour') return t('travelChat.kindTour');
    return t('travelChat.kindDestination');
  };

  const quickPrompts = [
    {
      icon: <HotelOutlined fontSize="inherit" />,
      label: t('travelChat.prompt1Label'),
      query: t('travelChat.prompt1Query'),
    },
    {
      icon: <MapOutlined fontSize="inherit" />,
      label: t('travelChat.prompt2Label'),
      query: t('travelChat.prompt2Query'),
    },
    {
      icon: <ExploreOutlined fontSize="inherit" />,
      label: t('travelChat.prompt3Label'),
      query: t('travelChat.prompt3Query'),
    },
  ];

  if (pathname.startsWith('/_admin')) return null;

  const isLimitActive = resetAt !== null && resetAt > Date.now();
  const isEmpty = !messages.length && !busy;

  return (
    <div className="aurora-travel-chat" ref={widget}>
      <AnimatePresence
        onExitComplete={() => {
          if (!open) launcher.current?.focus({ preventScroll: true });
        }}
      >
        {open && (
          <motion.section
            key="aurora-chat-panel"
            aria-labelledby="aurora-chat-title"
            className={`aurora-travel-chat__panel ${
              expanded ? 'is-expanded' : ''
            } ${isEmpty ? 'is-empty' : ''}`}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: appleEase }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                close();
              }
            }}
          >
            <header className="aurora-travel-chat__header">
              <div className="aurora-travel-chat__identity">
                <span className="aurora-travel-chat__mark" aria-hidden="true">
                  <AuroraCompassIcon className="aurora-travel-chat__compass-svg" />
                </span>
                <div className="aurora-travel-chat__title-group">
                  <div className="aurora-travel-chat__title-row">
                    <h2 id="aurora-chat-title">Aurora AI</h2>
                    <span
                      className="aurora-travel-chat__status-dot"
                      aria-label={t('travelChat.online')}
                    />
                  </div>
                  <span className="aurora-travel-chat__subtitle">
                    {t('travelChat.subtitle')} · {t('travelChat.online')}
                  </span>
                </div>
              </div>

              <div className="aurora-travel-chat__header-actions">
                <button
                  type="button"
                  className="aurora-travel-chat__expand-btn"
                  title={t(expanded ? 'travelChat.collapse' : 'travelChat.expand')}
                  aria-label={t(
                    expanded ? 'travelChat.collapse' : 'travelChat.expand',
                  )}
                  onClick={() => setExpanded((v) => !v)}
                >
                  {expanded ? (
                    <CloseFullscreen fontSize="small" />
                  ) : (
                    <OpenInFull fontSize="small" />
                  )}
                </button>
                <button
                  type="button"
                  title={t('travelChat.reset')}
                  aria-label={t('travelChat.reset')}
                  disabled={busy || !messages.length}
                  onClick={() => {
                    setError('');
                    setInput('');
                    updateHistory([]);
                  }}
                >
                  <RestartAlt fontSize="small" />
                </button>
                <button
                  type="button"
                  ref={dismiss}
                  aria-label={t('travelChat.close')}
                  onClick={close}
                >
                  <Close fontSize="small" />
                </button>
              </div>
            </header>

            <div
              className={`aurora-travel-chat__feed ${isEmpty ? 'is-empty' : ''}`}
              ref={feed}
              role="log"
              aria-label={t('travelChat.conversation')}
            >
              {isEmpty && (
                <div className="aurora-travel-chat__welcome">
                  <div className="aurora-travel-chat__welcome-hero">
                    <img
                      src={WELCOME_BANNER_IMAGE}
                      alt=""
                      className="aurora-travel-chat__welcome-img"
                      decoding="async"
                    />
                    <div
                      className="aurora-travel-chat__welcome-scrim"
                      aria-hidden="true"
                    />
                    <WelcomeFlightArc />
                    <div className="aurora-travel-chat__welcome-overlay">
                      <span
                        className="aurora-travel-chat__welcome-rule"
                        aria-hidden="true"
                      />
                      <h3 className="aurora-travel-chat__welcome-title">
                        {t('travelChat.welcomeTitle')}
                      </h3>
                    </div>
                  </div>

                  <p className="aurora-travel-chat__welcome-copy">
                    {t('travelChat.welcome')}
                  </p>

                  <div className="aurora-travel-chat__prompts">
                    {quickPrompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="aurora-travel-chat__prompt-row"
                        disabled={isLimitActive}
                        onClick={() => void submitMessage(prompt.query, false)}
                      >
                        <span className="prompt-icon" aria-hidden="true">
                          {prompt.icon}
                        </span>
                        <span className="prompt-label">{prompt.label}</span>
                        <span className="prompt-arrow" aria-hidden="true">
                          <ArrowForwardRounded fontSize="inherit" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((item, index) => {
                if (item.role === 'user') {
                  return (
                    <motion.div
                      key={`u-${index}`}
                      className="aurora-travel-chat__bubble aurora-travel-chat__bubble--user"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: appleEase }}
                    >
                      {item.text}
                    </motion.div>
                  );
                }

                const validCards = Array.isArray(item.cards)
                  ? item.cards.filter(
                      (card) =>
                        card &&
                        Object.prototype.hasOwnProperty.call(
                          detailPath,
                          card.kind,
                        ) &&
                        /^[a-f0-9]{24}$/i.test(card.id) &&
                        typeof card.name === 'string',
                    )
                  : [];

                return (
                  <motion.div
                    key={`a-${index}`}
                    className="aurora-travel-chat__assistant-turn"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: appleEase }}
                  >
                    <div className="aurora-travel-chat__assistant-row">
                      <span
                        className="aurora-travel-chat__avatar"
                        aria-hidden="true"
                      >
                        <AuroraCompassIcon className="aurora-travel-chat__compass-svg" />
                      </span>
                      <div className="aurora-travel-chat__assistant-text">
                        {renderFormattedText(item.text)}
                        {item.interrupted && (
                          <p
                            role="status"
                            className="aurora-travel-chat__incomplete"
                          >
                            {t('travelChat.incompleteReply')}
                          </p>
                        )}
                      </div>
                    </div>

                    {validCards.length > 0 && (
                      <div
                        className={`aurora-travel-chat__cards-rail ${
                          validCards.length === 1 ? 'is-single' : ''
                        }`}
                      >
                        {validCards.map((card) => {
                          const price = card.nightlyPrice ?? card.price;
                          const amount =
                            typeof price === 'number' && Number.isFinite(price)
                              ? new Intl.NumberFormat(locale, {
                                  style: 'currency',
                                  currency: 'USD',
                                  maximumFractionDigits: 0,
                                }).format(price)
                              : '';
                          const image =
                            typeof card.image === 'string' &&
                            /^(https?:\/\/|\/(?!\/)|uploads\/)/i.test(card.image)
                              ? getImageUrl(
                                  card.image.startsWith('/uploads/')
                                    ? card.image.slice(1)
                                    : card.image,
                                )
                              : '';
                          const dateRange = [card.start, card.end]
                            .map((date) => date && formatDate(date))
                            .filter(Boolean)
                            .join(' – ');
                          const details = [
                            card.address,
                            card.kind === 'hotel' &&
                              typeof card.maxGuests === 'number' &&
                              t('travelChat.guests', { count: card.maxGuests }),
                            card.kind === 'tour' && dateRange,
                            card.kind === 'tour' &&
                              Number.isFinite(card.remainingSeats) &&
                              t('travelChat.seats', {
                                count: card.remainingSeats,
                              }),
                          ]
                            .filter(Boolean)
                            .join(' · ');

                          return (
                            <Link
                              key={card.kind + card.id}
                              className="aurora-travel-chat__card"
                              onClick={close}
                              href={{
                                pathname: detailPath[card.kind],
                                query: { id: card.id },
                              }}
                            >
                              <div className="aurora-travel-chat__card-media">
                                {image ? (
                                  <img
                                    src={image}
                                    alt={card.name}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    onError={(event) => {
                                      event.currentTarget.hidden = true;
                                    }}
                                  />
                                ) : (
                                  <div
                                    className="aurora-travel-chat__card-placeholder"
                                    aria-hidden="true"
                                  >
                                    <AuroraCompassIcon className="aurora-travel-chat__compass-svg" />
                                  </div>
                                )}
                                <span className="aurora-travel-chat__card-kind">
                                  {kindLabel(card.kind)}
                                  {card.testListing === true && <> · {t('travelChat.testListing')}</>}
                                </span>
                                {amount && (
                                  <span className="aurora-travel-chat__card-price">
                                    {card.kind === 'hotel'
                                      ? t('travelChat.perNight', {
                                          price: amount,
                                        })
                                      : amount}
                                  </span>
                                )}
                              </div>

                              <div className="aurora-travel-chat__card-body">
                                <strong className="aurora-travel-chat__card-name">
                                  {card.name}
                                </strong>
                                {(card.city || card.country) && (
                                  <span className="aurora-travel-chat__card-loc">
                                    {[card.city, card.country]
                                      .filter(Boolean)
                                      .join(', ')}
                                  </span>
                                )}
                                {details && (
                                  <span className="aurora-travel-chat__card-meta">
                                    {details}
                                  </span>
                                )}
                                {card.description && (
                                  <span className="aurora-travel-chat__card-description">
                                    {card.description}
                                  </span>
                                )}
                                <span className="aurora-travel-chat__card-link">
                                  <span>{t('travelChat.viewDetails')}</span>
                                  <NorthEast fontSize="inherit" />
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {busy && (
                <>
                  <div className="aurora-travel-chat__bubble aurora-travel-chat__bubble--user">
                    {activePrompt || input}
                  </div>
                  <div className="aurora-travel-chat__assistant-turn">
                    <div className="aurora-travel-chat__assistant-row">
                      <span
                        className="aurora-travel-chat__avatar is-active"
                        aria-hidden="true"
                      >
                        <AuroraCompassIcon className="aurora-travel-chat__compass-svg" />
                      </span>
                      <div className="aurora-travel-chat__assistant-text">
                        {pending ? (
                          <div className="aurora-travel-chat__streaming">
                            {renderFormattedText(pending)}
                            <span
                              className="aurora-travel-chat__cursor"
                              aria-hidden="true"
                            />
                          </div>
                        ) : (
                          <div className="aurora-travel-chat__typing">
                            <span className="dot" />
                            <span className="dot" />
                            <span className="dot" />
                            <span className="typing-label">
                              {t(phaseMessageKeys[phase])}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {resetAt !== null && (
              <p
                role="status"
                className="aurora-travel-chat__notice aurora-travel-chat__notice--limit"
              >
                {t('travelChat.limitReset', {
                  time: formatDate(new Date(resetAt), {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  }),
                })}
              </p>
            )}
            {error && (
              <p role="alert" className="aurora-travel-chat__notice">
                {error}
              </p>
            )}

            <form
              className="aurora-travel-chat__form"
              onSubmit={handleFormSubmit}
            >
              <div className="aurora-travel-chat__composer">
                <textarea
                  ref={textareaRef}
                  aria-label={t('travelChat.placeholder')}
                  placeholder={t('travelChat.placeholder')}
                  rows={1}
                  maxLength={2000}
                  value={input}
                  disabled={busy}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing &&
                      event.keyCode !== 229
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                {busy ? (
                  <button
                    type="button"
                    className="aurora-travel-chat__submit is-stop"
                    aria-label={t('travelChat.stop')}
                    onClick={() => activeRequest.current?.abort('user-stop')}
                  >
                    <StopRounded fontSize="small" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="aurora-travel-chat__submit"
                    aria-label={t('travelChat.send')}
                    disabled={!input.trim() || isLimitActive}
                  >
                    <ArrowUpward fontSize="small" />
                  </button>
                )}
              </div>
              <div className="aurora-travel-chat__composer-hint">
                {t('travelChat.composerHint')}
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        ref={launcher}
        className={`aurora-travel-chat__launcher ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-label={t(open ? 'travelChat.close' : 'travelChat.open')}
        onClick={() => (open ? close() : setOpen(true))}
        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.18, ease: appleEase }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              className="aurora-travel-chat__launcher-close"
              initial={
                shouldReduceMotion
                  ? false
                  : { rotate: -45, opacity: 0, scale: 0.8 }
              }
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={
                shouldReduceMotion
                  ? undefined
                  : { rotate: 45, opacity: 0, scale: 0.8 }
              }
              transition={{ duration: 0.16, ease: appleEase }}
            >
              <Close fontSize="small" />
            </motion.span>
          ) : (
            <motion.span
              key="pill"
              className="aurora-travel-chat__launcher-pill"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16, ease: appleEase }}
            >
              <span className="launcher-badge" aria-hidden="true">
                <AuroraAiSparkIcon className="aurora-travel-chat__ai-spark-svg" />
              </span>
              <span className="launcher-copy">
                <span className="launcher-heading">
                  <strong className="launcher-title">Aurora</strong>
                  <span className="launcher-ai-chip">AI</span>
                </span>
                <span className="launcher-sub">
                  {t('travelChat.launcherTag')}
                </span>
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
