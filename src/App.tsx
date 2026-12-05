import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Calculator, FileText, MessageSquare, Plus } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { AgentWorkspace } from './components/AgentWorkspace';
import { BillSolarView } from './components/BillSolarView';
import { CivicGuidesView } from './components/CivicGuidesView';
import { SavedCasesView } from './components/SavedCasesView';
import type {
  AgentArtifact,
  AppView,
  ChatMessage,
  CivicChecklistResult,
  GroundingSource,
  PakistaniCity,
  SavedCase,
  ToolTrace,
} from './types/sahulat';

const SAVED_CASES_KEY = 'sahulat_saved_cases_v1';
const CITY_STORAGE_KEY = 'sahulat_city_v1';

const NAV_ITEMS: Array<{ id: AppView; label: string; mobileLabel: string }> = [
  { id: 'agent', label: 'Agent Desk', mobileLabel: 'Agent' },
  { id: 'bills', label: 'Bill & Solar', mobileLabel: 'Bills' },
  { id: 'civic', label: 'Civic Guides', mobileLabel: 'Civic' },
  { id: 'saved', label: 'Saved Cases', mobileLabel: 'Saved' },
];

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('agent');
  const [city, setCity] = useState<PakistaniCity>(() => {
    const stored = localStorage.getItem(CITY_STORAGE_KEY);
    return (stored as PakistaniCity) || 'Lahore';
  });
  const [language, setLanguage] = useState<'Auto' | 'English' | 'Roman Urdu' | 'Urdu'>('Auto');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeArtifact, setActiveArtifact] = useState<AgentArtifact | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [savedCases, setSavedCases] = useState<SavedCase[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_CASES_KEY);
      return raw ? (JSON.parse(raw) as SavedCase[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CITY_STORAGE_KEY, city);
  }, [city]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_CASES_KEY, JSON.stringify(savedCases));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCases]);

  const savedArtifactTitles = useMemo(
    () => new Set(savedCases.map((c) => c.artifact.title)),
    [savedCases]
  );

  const handleSaveCase = (artifact: AgentArtifact) => {
    if (savedArtifactTitles.has(artifact.title)) return;
    const entry: SavedCase = {
      id: `case-${Date.now()}`,
      savedAt: new Date().toISOString(),
      city,
      artifact,
    };
    setSavedCases((prev) => [entry, ...prev]);
  };

  const handleDeleteCase = (id: string) => {
    setSavedCases((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateSavedChecklist = (caseId: string, updated: CivicChecklistResult) => {
    setSavedCases((prev) =>
      prev.map((item) => (item.id === caseId ? { ...item, artifact: updated } : item))
    );
  };

  const handleUpdateActiveChecklist = (updated: CivicChecklistResult) => {
    setActiveArtifact(updated);
    setMessages((prev) =>
      prev.map((msg) => ({
        ...msg,
        artifacts: msg.artifacts?.map((a) =>
          a.kind === 'civic_checklist' && a.title === updated.title ? updated : a
        ),
      }))
    );
  };

  const sendAgentMessage = async (
    text: string,
    attachment?: { mimeType: string; data: string; name: string }
  ) => {
    const now = Date.now();
    const userMsg: ChatMessage = {
      id: `user-${now}`,
      role: 'user',
      text: text || 'Inspect uploaded bill or civic document.',
      timestamp: new Date().toISOString(),
      attachmentName: attachment?.name,
    };

    const agentId = `agent-${now + 1}`;
    const streamingMsg: ChatMessage = {
      id: agentId,
      role: 'agent',
      text: '',
      timestamp: new Date().toISOString(),
      toolTraces: [],
      artifacts: [],
      sources: [],
      isStreaming: true,
      statusText: 'Reviewing your request...',
    };

    const historySnapshot = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg, streamingMsg]);
    setIsLoading(true);
    setActiveView('agent');

    const updateStreamingMessage = (updater: (msg: ChatMessage) => ChatMessage) => {
      setMessages((prev) => prev.map((m) => (m.id === agentId ? updater(m) : m)));
    };

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({
          message: text,
          city,
          language,
          history: historySnapshot,
          attachment,
          stream: true,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok && !contentType.includes('text/event-stream')) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Agent request failed.');
      }

      if (!response.body || !contentType.includes('text/event-stream')) {
        const payload = (await response.json()) as {
          reply?: string;
          toolTraces?: ToolTrace[];
          artifacts?: AgentArtifact[];
          sources?: GroundingSource[];
          error?: string;
        };
        if (payload.error) throw new Error(payload.error);
        const artifacts = payload.artifacts || [];
        updateStreamingMessage((m) => ({
          ...m,
          text: payload.reply || 'Done.',
          toolTraces: payload.toolTraces || [],
          artifacts,
          sources: payload.sources || [],
          isStreaming: false,
          statusText: undefined,
        }));
        if (artifacts.length > 0) {
          setActiveArtifact(artifacts[artifacts.length - 1]);
        }
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          if (!frame.trim()) continue;
          let eventName = 'message';
          const dataLines: string[] = [];

          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length === 0) continue;
          const rawJson = dataLines.join('\n');
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(rawJson) as Record<string, unknown>;
          } catch {
            continue;
          }

          if (eventName === 'status' && typeof parsed.text === 'string') {
            updateStreamingMessage((m) => ({ ...m, statusText: parsed.text as string }));
          } else if (eventName === 'trace' && parsed.trace) {
            const trace = parsed.trace as ToolTrace;
            updateStreamingMessage((m) => ({
              ...m,
              toolTraces: [...(m.toolTraces || []), trace],
            }));
          } else if (eventName === 'artifact' && parsed.artifact) {
            const artifact = parsed.artifact as AgentArtifact;
            updateStreamingMessage((m) => ({
              ...m,
              artifacts: [...(m.artifacts || []), artifact],
            }));
            setActiveArtifact(artifact);
          } else if (eventName === 'delta' && typeof parsed.text === 'string') {
            const deltaText = parsed.text;
            updateStreamingMessage((m) => ({
              ...m,
              text: m.text + deltaText,
              statusText: undefined,
            }));
          } else if (eventName === 'done') {
            const sources = Array.isArray(parsed.sources)
              ? (parsed.sources as GroundingSource[])
              : [];
            updateStreamingMessage((m) => ({
              ...m,
              sources,
              isStreaming: false,
              statusText: undefined,
              text: m.text.trim() || 'Action output prepared in the panel.',
            }));
          } else if (eventName === 'error') {
            throw new Error(
              typeof parsed.error === 'string' ? parsed.error : 'Unable to reach agent service.'
            );
          }
        }
      }

      // Ensure streaming flag clears if stream closed cleanly without explicit done frame
      updateStreamingMessage((m) =>
        m.isStreaming
          ? {
              ...m,
              isStreaming: false,
              statusText: undefined,
              text: m.text.trim() || 'Done.',
            }
          : m
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach agent service.';
      updateStreamingMessage((m) => ({
        ...m,
        text: `Request could not be completed: ${msg}`,
        isStreaming: false,
        statusText: undefined,
        error: true,
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRequest = () => {
    setMessages([]);
    setActiveArtifact(null);
    setActiveView('agent');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh] flex flex-col bg-[var(--bg-app)] text-[var(--ink-1)] overflow-hidden">
        {/* Top Bar: Wordmark left, Floating centered pill nav on desktop, New Request pill button on right */}
        <header className="sticky top-0 z-30 bg-[var(--bg-app)]/85 backdrop-blur-md shrink-0">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-[64px] md:h-[78px] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setActiveView('agent')}
              className="font-display text-[22px] font-medium tracking-[-0.03em] text-[var(--ink-1)] whitespace-nowrap shrink-0 cursor-pointer min-h-[48px] flex items-center rounded-full px-2"
            >
              Sahulat
            </button>

            {/* Desktop Floating Centered Pill Navigation Bar */}
            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-card)] overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    className={`px-4 py-2 min-h-[40px] text-[14px] font-medium rounded-full transition-all duration-150 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[var(--ink-1)] text-white shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink-1)] hover:bg-[var(--bg-app)]/80'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="shrink-0">
              {/* Desktop New Request pill button */}
              <button
                type="button"
                onClick={handleNewRequest}
                className="hidden md:inline-flex btn-primary px-5 py-2.5 text-[14px] font-medium whitespace-nowrap shrink-0 items-center justify-center"
              >
                New Request
              </button>

              {/* Mobile compact "+" pill button */}
              <button
                type="button"
                onClick={handleNewRequest}
                aria-label="New Request"
                title="New Request"
                className="md:hidden w-12 h-12 rounded-full bg-[var(--ink-1)] text-white flex items-center justify-center shadow-[var(--shadow-card)] hover:bg-[var(--ink-2)] active:scale-95 transition-all duration-150"
              >
                <Plus className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0 pb-[92px] md:pb-0">
          {activeView === 'agent' && (
            <AgentWorkspace
              city={city}
              onCityChange={setCity}
              language={language}
              onLanguageChange={setLanguage}
              messages={messages}
              activeArtifact={activeArtifact}
              onSelectArtifact={setActiveArtifact}
              onSendMessage={sendAgentMessage}
              isLoading={isLoading}
              onSaveCase={handleSaveCase}
              savedArtifactTitles={savedArtifactTitles}
              onUpdateChecklist={handleUpdateActiveChecklist}
            />
          )}

          {activeView === 'bills' && (
            <BillSolarView
              city={city}
              onSaveCase={handleSaveCase}
              savedArtifactTitles={savedArtifactTitles}
              onAskAgent={(prompt) => {
                void sendAgentMessage(prompt);
              }}
            />
          )}

          {activeView === 'civic' && (
            <CivicGuidesView
              city={city}
              onSaveCase={handleSaveCase}
              savedArtifactTitles={savedArtifactTitles}
              onAskAgent={(prompt) => {
                void sendAgentMessage(prompt);
              }}
            />
          )}

          {activeView === 'saved' && (
            <SavedCasesView
              cases={savedCases}
              onDeleteCase={handleDeleteCase}
              onUpdateSavedChecklist={handleUpdateSavedChecklist}
              onStartNewRequest={handleNewRequest}
            />
          )}
        </main>

        {/* Mobile Floating Bottom Navigation Pill (hidden on md+ desktop) */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pointer-events-none">
          <nav
            aria-label="Mobile Navigation"
            className="pointer-events-auto max-w-md mx-auto bg-[var(--surface)]/95 backdrop-blur-md border border-[var(--border)] rounded-full p-1.5 shadow-[var(--shadow-float)] flex items-center justify-between gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 min-h-[48px] px-2.5 rounded-full transition-all duration-150 ${
                    isActive
                      ? 'bg-[var(--ink-1)] text-white shadow-xs flex-[1.35]'
                      : 'text-[var(--muted)] active:text-[var(--ink-1)]'
                  }`}
                >
                  {item.id === 'agent' && (
                    <MessageSquare
                      className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[var(--accent)]' : ''}`}
                      strokeWidth={1.5}
                    />
                  )}
                  {item.id === 'bills' && (
                    <Calculator
                      className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[var(--accent)]' : ''}`}
                      strokeWidth={1.5}
                    />
                  )}
                  {item.id === 'civic' && (
                    <FileText
                      className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[var(--accent)]' : ''}`}
                      strokeWidth={1.5}
                    />
                  )}
                  {item.id === 'saved' && (
                    <Bookmark
                      className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-[var(--accent)]' : ''}`}
                      strokeWidth={1.5}
                    />
                  )}
                  <span className="text-[12px] font-medium tracking-tight truncate">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </MotionConfig>
  );
}
