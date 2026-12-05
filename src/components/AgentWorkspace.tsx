import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Wrench,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CITY_TO_DISCO } from '../lib/pakistanTools';
import type {
  AgentArtifact,
  ChatMessage,
  CivicChecklistResult,
  PakistaniCity,
} from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';
import { FormattedAgentText } from './FormattedAgentText';
import { PillSelect } from './PillSelect';
import { TypingIndicator } from './TypingIndicator';

const TOOL_DISPLAY_NAMES: Record<string, string> = {
  calculate_electricity_bill: 'Bill Audit',
  size_solar_backup: 'Solar Sizing',
  generate_civic_checklist: 'Civic Checklist',
  draft_official_letter: 'Letter Draft',
  plan_household_budget: 'Budget Plan',
};

const CITIES: PakistaniCity[] = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
];

const LANGUAGES: Array<'Auto' | 'English' | 'Roman Urdu' | 'Urdu'> = [
  'Auto',
  'English',
  'Roman Urdu',
  'Urdu',
];

type SuggestionCategory = 'Utilities' | 'Solar & UPS' | 'Civic Docs' | 'Complaints' | 'Budget';

const SUGGESTION_GROUPS: Record<
  SuggestionCategory,
  Array<{ label: string; prompt: string }>
> = {
  Utilities: [
    {
      label: 'Check 200-unit Protected cliff',
      prompt:
        'Mera is mahine ka electricity meter 218 units par pohanch gaya hai. Exact bill calculate karein aur batayein ke 200 units ke andar rehne se kitni bachat hogi?',
    },
    {
      label: 'Estimate 350-unit bill with taxes',
      prompt:
        'Calculate my monthly electricity bill for 350 units as a tax filer and show the slab breakdown with FC surcharge and GST.',
    },
  ],
  'Solar & UPS': [
    {
      label: 'Hybrid solar for 1 AC & 5 fans',
      prompt:
        'Size a hybrid solar and battery backup system for a home with 5 fans, 10 LED lights, 1 fridge, 1 inverter AC, and 6 hours of load-shedding.',
    },
    {
      label: 'Essential UPS backup without AC',
      prompt:
        'Recommend a solar inverter and battery bank for 4 ceiling fans, 8 lights, 1 fridge, and a water pump with 5 hours load-shedding.',
    },
  ],
  'Civic Docs': [
    {
      label: 'NADRA CNIC & E-Passport renewal',
      prompt:
        'I need to renew my expired NADRA CNIC and Pakistani E-Passport urgently. Give me the exact checklists, documents, and official PKR fees.',
    },
    {
      label: 'Become an FBR Active Filer',
      prompt:
        'Explain step-by-step how to register on FBR IRIS and become an Active Tax Filer (ATL) with required documents.',
    },
  ],
  Complaints: [
    {
      label: 'Overbilling complaint (Roman Urdu)',
      prompt:
        'Write a formal overbilling complaint application in Roman Urdu to my local DISCO XEN / Citizen Portal because my meter reading was estimated too high at 410 units.',
    },
    {
      label: 'Lost CNIC police & NADRA report',
      prompt:
        'Draft a formal lost CNIC application in English for the local police station / e-Khidmat center so I can apply for a duplicate card.',
    },
  ],
  Budget: [
    {
      label: 'PKR 150k family & rashan plan',
      prompt:
        'Plan a practical monthly PKR budget for a family of 5 earning PKR 150,000/month with PKR 35,000 rent and a PKR 15,000 Committee (BC).',
    },
    {
      label: 'PKR 95k home-owner budget',
      prompt:
        'Plan a monthly PKR budget for a household of 4 earning PKR 95,000 with no rent and PKR 18,000 utility bills.',
    },
  ],
};

const CATEGORIES = Object.keys(SUGGESTION_GROUPS) as SuggestionCategory[];

interface AgentWorkspaceProps {
  city: PakistaniCity;
  onCityChange: (city: PakistaniCity) => void;
  language: 'Auto' | 'English' | 'Roman Urdu' | 'Urdu';
  onLanguageChange: (lang: 'Auto' | 'English' | 'Roman Urdu' | 'Urdu') => void;
  messages: ChatMessage[];
  activeArtifact: AgentArtifact | null;
  onSelectArtifact: (artifact: AgentArtifact) => void;
  onSendMessage: (
    text: string,
    attachment?: { mimeType: string; data: string; name: string }
  ) => Promise<void>;
  isLoading: boolean;
  onSaveCase: (artifact: AgentArtifact) => void;
  savedArtifactTitles: Set<string>;
  onUpdateChecklist: (updated: CivicChecklistResult) => void;
}

function isUrduText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function AgentWorkspace({
  city,
  onCityChange,
  language,
  onLanguageChange,
  messages,
  activeArtifact,
  onSelectArtifact,
  onSendMessage,
  isLoading,
  onSaveCase,
  savedArtifactTitles,
  onUpdateChecklist,
}: AgentWorkspaceProps) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<{
    mimeType: string;
    data: string;
    name: string;
  } | null>(null);
  const [activeCategory, setActiveCategory] = useState<SuggestionCategory>('Utilities');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [outputDrawerOpen, setOutputDrawerOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const handleCopyReply = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const allArtifacts = messages.flatMap((m) => m.artifacts || []);

  // Automatically open the Output drawer on desktop when a new artifact arrives
  useEffect(() => {
    if (activeArtifact) {
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        setOutputDrawerOpen(true);
      }
    } else if (allArtifacts.length === 0) {
      setOutputDrawerOpen(false);
    }
  }, [activeArtifact, allArtifacts.length]);

  // Keep scroll pinned to bottom during streaming without smooth-scroll thrashing on mobile
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || messages.length === 0) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 220 || isLoading) {
      const frame = requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [messages, isLoading]);

  // Close Templates menu on outside click
  useEffect(() => {
    if (!templatesOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setTemplatesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [templatesOpen]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            const base64 = dataUrl.split(',')[1];
            if (base64) {
              setAttachment({
                mimeType: 'image/jpeg',
                data: base64,
                name: file.name,
              });
            }
          }
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
      };
      img.src = objectUrl;
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      if (base64) {
        setAttachment({
          mimeType: file.type || 'application/pdf',
          data: base64,
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachment) || isLoading) return;
    const currentAttachment = attachment || undefined;
    setInput('');
    setAttachment(null);
    await onSendMessage(trimmed, currentAttachment);
  };

  const showSplitOutput = outputDrawerOpen && activeArtifact !== null;
  const isUrduMode = language === 'Urdu';

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-app)]">
      {/* Cohesive Workspace Toolbar: Pill Dropdowns & Menus */}
      <div className="shrink-0">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex items-center gap-2">
              <label
                htmlFor="workspace-city"
                className="hidden sm:inline text-[12px] font-medium text-[var(--muted)] whitespace-nowrap"
              >
                City
              </label>
              <PillSelect
                id="workspace-city"
                ariaLabel="City"
                value={city}
                options={CITIES.map((c) => ({
                  value: c,
                  label: `${c} · ${CITY_TO_DISCO[c]}`,
                }))}
                onChange={(next) => onCityChange(next)}
                className="min-w-[155px] sm:min-w-[175px]"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="workspace-lang"
                className="hidden sm:inline text-[12px] font-medium text-[var(--muted)] whitespace-nowrap"
              >
                Language
              </label>
              <PillSelect
                id="workspace-lang"
                ariaLabel="Language"
                value={language}
                options={LANGUAGES.map((lang) => ({ value: lang, label: lang }))}
                onChange={(next) => onLanguageChange(next)}
                className="min-w-[115px] sm:min-w-[130px]"
              />
            </div>

            {/* Categorized Prompt Pill Menu */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setTemplatesOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 min-h-[44px] sm:min-h-[40px] text-[13px] font-medium text-[var(--ink-1)] hover:bg-[var(--bg-app)] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
              >
                <span>Prompts</span>
                <ChevronDown
                  className={`w-4 h-4 text-[var(--muted)] transition-transform duration-150 ${
                    templatesOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.5}
                />
              </button>

              {templatesOpen && (
                <div className="fixed sm:absolute left-4 right-4 sm:left-0 sm:right-auto mt-2 sm:w-[440px] bg-[var(--surface)] border border-[var(--border)] rounded-[24px] shadow-[var(--shadow-float)] z-50 overflow-hidden">
                  <div className="p-2 bg-[var(--bg-app)]/70 border-b border-[var(--border)] overflow-x-auto scroll-fade-x">
                    <div className="inline-flex items-center gap-1 min-w-max">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setActiveCategory(cat)}
                          className={`px-3.5 py-1.5 min-h-[36px] text-[12px] font-medium rounded-full whitespace-nowrap transition-all duration-150 ${
                            activeCategory === cat
                              ? 'bg-[var(--ink-1)] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-2.5 space-y-1.5 max-h-[60vh] overflow-y-auto">
                    {SUGGESTION_GROUPS[activeCategory].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          setTemplatesOpen(false);
                          void onSendMessage(item.prompt);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-[var(--accent-soft)]/60 rounded-[16px] transition-colors flex items-center justify-between gap-3 group"
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[var(--ink-1)]">
                            {item.label}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] mt-0.5 line-clamp-1">
                            {item.prompt}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--bg-app)] group-hover:bg-[var(--accent)] text-[12px] font-medium text-[var(--ink-1)] shrink-0 transition-colors">
                          <span>Run</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Output Drawer Toggle */}
          {allArtifacts.length > 0 && (
            <button
              type="button"
              onClick={() => setOutputDrawerOpen((prev) => !prev)}
              className="btn-secondary inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium whitespace-nowrap"
            >
              {outputDrawerOpen ? (
                <PanelRightClose className="w-4 h-4 text-[var(--accent-text)]" strokeWidth={1.5} />
              ) : (
                <PanelRightOpen className="w-4 h-4 text-[var(--accent-text)]" strokeWidth={1.5} />
              )}
              <span>
                {outputDrawerOpen ? 'Hide Output' : `Output (${allArtifacts.length})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Calm Centered Conversation + Desktop Side Panel / Mobile Bottom Sheet */}
      <div
        className={`flex-1 min-h-0 max-w-[1200px] w-full mx-auto grid grid-cols-1 ${
          showSplitOutput ? 'lg:grid-cols-[minmax(0,1fr)_480px]' : ''
        }`}
      >
        <section className="flex flex-col min-h-0">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 lg:px-8 py-4 sm:py-6"
          >
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="max-w-3xl mx-auto pt-2 pb-6 space-y-6 sm:space-y-8"
              >
                {/* Dark-Anchored Hero Headline Panel */}
                <div
                  dir={isUrduMode ? 'rtl' : 'ltr'}
                  className="sahulat-dark-card p-6 sm:p-10 space-y-4"
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--ink-2)] text-[12px] font-medium text-[var(--accent)]">
                    <span>{city}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CITY_TO_DISCO[city]}</span>
                    <span aria-hidden="true">·</span>
                    <span>Multilingual Daily Agent</span>
                  </div>
                  <h1 className="font-display text-[clamp(2rem,5vw,3.35rem)] font-medium leading-[1.06] tracking-[-0.03em] text-white">
                    What can we sort out today?
                  </h1>
                  <p className="text-[15px] sm:text-[16px] text-white/75 leading-[1.6] max-w-2xl">
                    Write in English, Roman Urdu, or Urdu—or attach a photo of a utility bill or
                    notice. Sahulat calculates DISCO slabs, sizes solar backups, builds civic
                    checklists, plans PKR budgets, and drafts formal applications.
                  </p>
                </div>

                {/* Organized Pill Category Tabs + Rounded Suggestion Rows */}
                <div className="sahulat-card p-4 sm:p-6 space-y-4">
                  <div className="overflow-x-auto scroll-fade-x pb-1">
                    <div className="inline-flex items-center gap-1.5 p-1.5 bg-[var(--bg-app)] rounded-full border border-[var(--border)]/80 min-w-max">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setActiveCategory(cat)}
                          className={`px-4 py-2 min-h-[38px] text-[13px] font-medium rounded-full transition-all duration-150 whitespace-nowrap ${
                            activeCategory === cat
                              ? 'bg-[var(--ink-1)] text-white shadow-xs'
                              : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {SUGGESTION_GROUPS[activeCategory].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void onSendMessage(item.prompt)}
                        className="w-full text-left px-4 sm:px-5 py-4 rounded-[18px] bg-[var(--bg-app)]/55 border border-[var(--border)]/70 hover:bg-[var(--accent-soft)]/70 hover:border-[var(--accent)] transition-all duration-150 flex items-center justify-between gap-4 group"
                      >
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium text-[var(--ink-1)]">
                            {item.label}
                          </div>
                          <div className="text-[13px] text-[var(--muted)] mt-0.5 truncate">
                            {item.prompt}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] group-hover:bg-[var(--ink-1)] group-hover:text-white group-hover:border-[var(--ink-1)] text-[12px] font-medium text-[var(--ink-1)] transition-colors shrink-0">
                          <span>Run</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-6 pb-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={msg.role === 'user' ? 'flex justify-end' : 'space-y-3'}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] bg-[var(--ink-1)] text-white rounded-[24px] px-5 py-3.5 text-[15px] leading-[1.55] shadow-[var(--shadow-card)]">
                        {msg.attachmentName && (
                          <div className="text-[12px] font-medium text-[var(--accent)] mb-1.5">
                            Attached: {msg.attachmentName}
                          </div>
                        )}
                        <div
                          dir={isUrduText(msg.text) ? 'rtl' : 'ltr'}
                          className={`whitespace-pre-wrap ${isUrduText(msg.text) ? 'font-urdu' : ''}`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ) : (
                      <div className="sahulat-card p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--border)]">
                          <div className="flex items-center gap-2.5">
                            <span className="text-[12px] font-medium text-[var(--muted)]">
                              Sahulat · {city}
                            </span>
                            {msg.isStreaming && msg.text.length > 0 && (
                              <TypingIndicator compact />
                            )}
                          </div>
                          {!msg.isStreaming && (
                            <button
                              type="button"
                              onClick={() => void handleCopyReply(msg.id, msg.text)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink-1)] hover:bg-[var(--bg-app)] transition-colors"
                            >
                              {copiedMsgId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-[var(--accent-text)]" strokeWidth={1.5} />
                              ) : (
                                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                              )}
                              <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                            </button>
                          )}
                        </div>

                        {msg.toolTraces && msg.toolTraces.length > 0 && (
                          <div className="pb-3.5 border-b border-[var(--border)] space-y-2">
                            {msg.toolTraces.map((trace) => (
                              <div
                                key={trace.id}
                                className="flex items-start gap-2 text-[13px] text-[var(--muted)]"
                              >
                                <Wrench
                                  className="w-4 h-4 text-[var(--accent-text)] mt-0.5 shrink-0"
                                  strokeWidth={1.5}
                                />
                                <span>
                                  <span className="font-medium text-[var(--ink-1)]">
                                    {TOOL_DISPLAY_NAMES[trace.name] || trace.name}
                                  </span>
                                  <span aria-hidden="true"> · </span>
                                  <span>{trace.summary}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {msg.text ? (
                          <div className="space-y-2">
                            <FormattedAgentText text={msg.text} isError={msg.error} />
                            {msg.isStreaming && (
                              <div className="pt-1">
                                <TypingIndicator compact />
                              </div>
                            )}
                          </div>
                        ) : (
                          msg.isStreaming && (
                            <div className="space-y-3 py-1">
                              <TypingIndicator label={msg.statusText || 'Thinking...'} />
                              <div className="space-y-2 pt-1" aria-hidden="true">
                                <div className="sahulat-skeleton h-3.5 w-3/4" />
                                <div className="sahulat-skeleton h-3.5 w-5/6" />
                                <div className="sahulat-skeleton h-3.5 w-1/2" />
                              </div>
                            </div>
                          )
                        )}

                        {msg.artifacts && msg.artifacts.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-2">
                            {msg.artifacts.map((art, i) => (
                              <button
                                key={`${msg.id}-art-${i}`}
                                type="button"
                                onClick={() => {
                                  onSelectArtifact(art);
                                  setOutputDrawerOpen(true);
                                }}
                                className={`px-4 py-2 min-h-[44px] text-[13px] font-medium rounded-full border transition-colors max-w-full truncate ${
                                  activeArtifact === art && outputDrawerOpen
                                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-1)]'
                                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-1)] hover:bg-[var(--bg-app)]'
                                }`}
                              >
                                View Card: {art.title}
                              </button>
                            ))}
                          </div>
                        )}

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-3.5 border-t border-[var(--border)] text-[12px] text-[var(--muted)] space-y-1.5">
                            <div className="font-medium text-[var(--ink-1)]">Verified Sources</div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1">
                              {msg.sources.slice(0, 4).map((src) => (
                                <a
                                  key={src.uri}
                                  href={src.uri}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[var(--accent-text)] font-medium hover:underline truncate max-w-[260px]"
                                >
                                  {src.title}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Floating Rounded Composer (pinned cleanly above mobile nav pill) */}
          <div className="sticky bottom-0 px-4 sm:px-6 lg:px-8 pb-3 md:pb-5 pt-2 bg-gradient-to-t from-[var(--bg-app)] via-[var(--bg-app)]/95 to-transparent shrink-0">
            <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-2">
              {attachment && (
                <div className="flex items-center justify-between text-[13px] text-[var(--ink-2)] bg-[var(--surface)] border border-[var(--border)] rounded-full px-4 py-2 shadow-xs">
                  <span className="truncate font-medium">Attached: {attachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="text-[var(--muted)] hover:text-[var(--ink-1)] p-1 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-full"
                    aria-label="Remove attached file"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}

              <div
                dir={isUrduMode ? 'rtl' : 'ltr'}
                className="flex items-end gap-2 border border-[var(--border)] rounded-[28px] bg-[var(--surface)] p-2 sm:p-2.5 shadow-[var(--shadow-float)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/60 transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink-1)] rounded-full hover:bg-[var(--bg-app)] transition-colors shrink-0"
                  title="Attach bill photo or document"
                  aria-label="Attach bill photo or document"
                >
                  <Paperclip className="w-4.5 h-4.5" strokeWidth={1.5} />
                </button>

                <textarea
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSubmit(e);
                    }
                  }}
                  dir={isUrduMode || isUrduText(input) ? 'rtl' : 'ltr'}
                  placeholder={`Ask Sahulat in English, Roman Urdu, or Urdu (${city})...`}
                  className={`flex-1 resize-none border-0 bg-transparent py-2.5 px-1 text-base sm:text-[15px] text-[var(--ink-1)] placeholder:text-[var(--muted)]/75 focus:outline-none ${
                    isUrduMode || isUrduText(input) ? 'font-urdu' : ''
                  }`}
                />

                <button
                  type="submit"
                  disabled={isLoading || (!input.trim() && !attachment)}
                  className="btn-primary px-5 py-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                >
                  <span className="hidden sm:inline">Ask Agent</span>
                  <span className="sm:hidden">Send</span>
                  <ArrowUp className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Desktop Side Output Panel */}
        {showSplitOutput && activeArtifact && (
          <aside className="hidden lg:block border-l border-[var(--border)] bg-[var(--bg-app)]/70 p-6 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <h2 className="font-display text-[16px] font-medium text-[var(--ink-1)] shrink-0">
                  Action Output
                </h2>
                {allArtifacts.length > 1 && (
                  <PillSelect
                    ariaLabel="Switch generated output"
                    value={allArtifacts.indexOf(activeArtifact)}
                    options={allArtifacts.map((art, idx) => ({
                      value: idx,
                      label: `${idx + 1}. ${art.title}`,
                    }))}
                    onChange={(idx) => {
                      const selected = allArtifacts[idx];
                      if (selected) onSelectArtifact(selected);
                    }}
                    className="max-w-[230px]"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setOutputDrawerOpen(false)}
                className="w-10 h-10 flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink-1)] rounded-full hover:bg-[var(--surface)] transition-colors shrink-0"
                aria-label="Close output panel"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <ArtifactCard
              artifact={activeArtifact}
              onSave={onSaveCase}
              isSaved={savedArtifactTitles.has(activeArtifact.title)}
              onUpdateChecklist={onUpdateChecklist}
            />
          </aside>
        )}
      </div>

      {/* Mobile Bottom Sheet Output Drawer (< lg) */}
      {showSplitOutput && activeArtifact && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[var(--ink-1)]/45 backdrop-blur-[2px] flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Action Output"
        >
          <div className="w-full max-h-[88dvh] bg-[var(--bg-app)] rounded-t-[28px] flex flex-col overflow-hidden shadow-[var(--shadow-float)]">
            <div className="bg-[var(--surface)] border-b border-[var(--border)] px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <h2 className="font-display text-[16px] font-medium text-[var(--ink-1)] shrink-0">
                  Action Output
                </h2>
                {allArtifacts.length > 1 && (
                  <PillSelect
                    ariaLabel="Switch generated output"
                    value={allArtifacts.indexOf(activeArtifact)}
                    options={allArtifacts.map((art, idx) => ({
                      value: idx,
                      label: `${idx + 1}. ${art.title}`,
                    }))}
                    onChange={(idx) => {
                      const selected = allArtifacts[idx];
                      if (selected) onSelectArtifact(selected);
                    }}
                    className="max-w-[180px]"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setOutputDrawerOpen(false)}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink-1)] rounded-full"
                aria-label="Close output sheet"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-8">
              <ArtifactCard
                artifact={activeArtifact}
                onSave={onSaveCase}
                isSaved={savedArtifactTitles.has(activeArtifact.title)}
                onUpdateChecklist={onUpdateChecklist}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
