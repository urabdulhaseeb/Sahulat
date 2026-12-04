import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowUp, Paperclip, Wrench, X } from 'lucide-react';
import { CITY_TO_DISCO } from '../lib/pakistanTools';
import type {
  AgentArtifact,
  ChatMessage,
  CivicChecklistResult,
  PakistaniCity,
} from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';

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

const QUICK_SCENARIOS = [
  {
    title: 'Beat the 200-unit bijli cliff',
    prompt:
      'Mera is mahine ka electricity meter 218 units par pohanch gaya hai. Exact bill calculate karein aur batayein ke 200 units ke andar rehne se kitni bachat hogi?',
  },
  {
    title: 'Solar & inverter backup sizing',
    prompt:
      'Size a hybrid solar and battery backup system for a home with 5 fans, 10 LED lights, 1 fridge, 1 inverter AC, and 6 hours of load-shedding.',
  },
  {
    title: 'NADRA CNIC & Passport renewal',
    prompt:
      'I need to renew my expired NADRA CNIC and Pakistani E-Passport urgently. Give me the exact checklists, documents, and official PKR fees.',
  },
  {
    title: 'Draft overbilling complaint',
    prompt:
      'Write a formal overbilling complaint application in Roman Urdu and English style to my local DISCO XEN / Citizen Portal because my meter reading was estimated too high at 410 units.',
  },
  {
    title: 'Monthly PKR rashan & BC budget',
    prompt:
      'Plan a practical monthly PKR budget for a family of 5 earning PKR 150,000/month with PKR 35,000 rent and a PKR 15,000 Committee (BC).',
  },
];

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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      if (base64) {
        setAttachment({
          mimeType: file.type || 'image/jpeg',
          data: base64,
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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

  const allArtifacts = messages.flatMap((m) => m.artifacts || []);

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_440px] min-h-0">
      {/* Left Context Rail */}
      <aside className="border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-5 space-y-6 overflow-y-auto">
        <div>
          <label htmlFor="city-select" className="block text-xs font-medium text-slate-700 mb-1.5">
            City & Local Utility
          </label>
          <select
            id="city-select"
            value={city}
            onChange={(e) => onCityChange(e.target.value as PakistaniCity)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]/20 focus:border-[#0F3D2E]"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c} ({CITY_TO_DISCO[c]})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700 mb-1.5">Reply Language</div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onLanguageChange(lang)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  language === lang
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700 mb-2">Common Daily Tasks</div>
          <div className="space-y-1.5">
            {QUICK_SCENARIOS.map((item) => (
              <button
                key={item.title}
                type="button"
                disabled={isLoading}
                onClick={() => onSendMessage(item.prompt)}
                className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50"
              >
                <div className="text-xs font-medium text-slate-900">{item.title}</div>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.prompt}</div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Center Agent Conversation */}
      <section className="flex flex-col min-h-[540px] lg:min-h-0 bg-[#F8FAFC]">
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-6">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 space-y-5">
              <div>
                <div className="text-xs text-slate-500">
                  {city} · {CITY_TO_DISCO[city]} · English, Roman Urdu & Urdu
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-2 tracking-tight">
                  Solve everyday Pakistani errands, bills, and paperwork in one place.
                </h1>
                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                  Ask in English, Roman Urdu, or Urdu—or upload a photo of your electricity bill or
                  notice. Sahulat computes DISCO tariff slabs, sizes solar backup, prepares NADRA or
                  passport checklists, plans PKR budgets, and drafts ready-to-send applications.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-900">Utility & Solar Audit</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Check if you are near the 200-unit Protected slab cliff and calculate exact PKR
                    savings or inverter sizing.
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-900">Civic Paperwork & Letters</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Get step-by-step NADRA, Passport, Driving License, or FBR checklists and formal
                    Urdu/English complaint drafts.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'space-y-3'}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] bg-[#0F3D2E] text-white rounded-xl px-4 py-3 text-sm leading-relaxed">
                      {msg.attachmentName && (
                        <div className="text-xs text-emerald-100/90 mb-1.5">
                          Attached: {msg.attachmentName}
                        </div>
                      )}
                      <div dir={isUrduText(msg.text) ? 'rtl' : 'ltr'} className="whitespace-pre-wrap">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
                      {msg.toolTraces && msg.toolTraces.length > 0 && (
                        <div className="space-y-1.5 pb-3 border-b border-slate-100">
                          {msg.toolTraces.map((trace) => (
                            <div
                              key={trace.id}
                              className="flex items-start gap-2 text-xs text-slate-600"
                            >
                              <Wrench className="w-3.5 h-3.5 text-[#0F3D2E] mt-0.5 shrink-0" />
                              <span>
                                <span className="font-mono text-slate-800">{trace.name}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{trace.summary}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        dir={isUrduText(msg.text) ? 'rtl' : 'ltr'}
                        className={`text-sm leading-relaxed whitespace-pre-wrap ${
                          msg.error ? 'text-red-700' : 'text-slate-800'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {msg.artifacts && msg.artifacts.length > 0 && (
                        <div className="pt-2 flex flex-wrap gap-2">
                          {msg.artifacts.map((art, i) => (
                            <button
                              key={`${msg.id}-art-${i}`}
                              type="button"
                              onClick={() => onSelectArtifact(art)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                                activeArtifact === art
                                  ? 'border-[#0F3D2E] bg-[#0F3D2E]/5 text-[#0F3D2E]'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              Open: {art.title}
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                          <div className="font-medium text-slate-700">Verified Sources</div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {msg.sources.slice(0, 4).map((src) => (
                              <a
                                key={src.uri}
                                href={src.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#0F3D2E] hover:underline truncate max-w-[260px]"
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

              {isLoading && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                  <div className="h-3 w-48 bg-slate-200 rounded animate-pulse" />
                  <div className="h-3 w-full bg-slate-100 rounded animate-pulse" />
                  <div className="h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-slate-200 bg-white px-5 sm:px-8 py-4">
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-2.5">
            {attachment && (
              <div className="flex items-center justify-between text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <span className="truncate">Attached file: {attachment.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="text-slate-500 hover:text-slate-900 p-0.5"
                  aria-label="Remove attached file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 border border-slate-200 rounded-xl bg-white p-2 focus-within:border-[#0F3D2E] focus-within:ring-2 focus-within:ring-[#0F3D2E]/15">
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
                className="p-2.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
                title="Attach bill photo or document"
              >
                <Paperclip className="w-4 h-4" />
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
                placeholder={`Ask Sahulat in English, Roman Urdu, or Urdu (${city} · ${CITY_TO_DISCO[city]})...`}
                className="flex-1 resize-none border-0 bg-transparent py-2 px-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="submit"
                disabled={isLoading || (!input.trim() && !attachment)}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#0F3D2E] text-white hover:bg-[#0B2E22] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                <span>Ask Agent</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Right Action Artifact Panel */}
      <aside className="border-t xl:border-t-0 xl:border-l border-slate-200 bg-[#F8FAFC] p-5 overflow-y-auto lg:col-span-2 xl:col-span-1">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">Action Output</h2>
            {allArtifacts.length > 1 && (
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {allArtifacts.length} generated
              </span>
            )}
          </div>

          {allArtifacts.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {allArtifacts.map((art, idx) => (
                <button
                  key={`${art.title}-${idx}`}
                  type="button"
                  onClick={() => onSelectArtifact(art)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors truncate max-w-[200px] ${
                    activeArtifact === art
                      ? 'border-[#0F3D2E] bg-white text-[#0F3D2E] font-medium'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {art.title}
                </button>
              ))}
            </div>
          )}

          {activeArtifact ? (
            <ArtifactCard
              artifact={activeArtifact}
              onSave={onSaveCase}
              isSaved={savedArtifactTitles.has(activeArtifact.title)}
              onUpdateChecklist={onUpdateChecklist}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="text-sm font-medium text-slate-900">No output generated yet</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                When the agent calculates a DISCO slab bill, sizes a solar backup setup, generates a
                NADRA/Passport checklist, or drafts a formal complaint letter, the structured
                deliverable appears here ready to save or copy.
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
