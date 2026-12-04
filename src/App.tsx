import { useEffect, useMemo, useState } from 'react';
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

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'agent', label: 'Agent Desk' },
  { id: 'bills', label: 'Bill & Solar' },
  { id: 'civic', label: 'Civic Guides' },
  { id: 'saved', label: 'Saved Cases' },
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
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: text || 'Inspect uploaded bill or civic document.',
      timestamp: new Date().toISOString(),
      attachmentName: attachment?.name,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsLoading(true);
    setActiveView('agent');

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          city,
          language,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          attachment,
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        toolTraces?: ToolTrace[];
        artifacts?: AgentArtifact[];
        sources?: GroundingSource[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Agent request failed.');
      }

      const artifacts = payload.artifacts || [];
      const agentMsg: ChatMessage = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        text: payload.reply || 'Done.',
        timestamp: new Date().toISOString(),
        toolTraces: payload.toolTraces || [],
        artifacts,
        sources: payload.sources || [],
      };

      setMessages((prev) => [...prev, agentMsg]);
      if (artifacts.length > 0) {
        setActiveArtifact(artifacts[artifacts.length - 1]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach agent service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'agent',
          text: `Request could not be completed: ${msg}`,
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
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
    <div className="h-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-white border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => setActiveView('agent')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Sahulat
        </button>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'border-[#0F3D2E] text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleNewRequest}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F3D2E] rounded-lg hover:bg-[#0B2E22] transition-colors whitespace-nowrap shrink-0"
          >
            New Request
          </button>
        </div>
      </header>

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
    </div>
  );
}
