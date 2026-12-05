import { useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { AgentArtifact, CivicChecklistResult, SavedCase } from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';

type CaseFilter = 'all' | 'utilities' | 'civic' | 'letters' | 'budgets';

interface SavedCasesViewProps {
  cases: SavedCase[];
  onDeleteCase: (id: string) => void;
  onUpdateSavedChecklist: (caseId: string, updated: CivicChecklistResult) => void;
  onStartNewRequest: () => void;
}

function matchesFilter(artifact: AgentArtifact, filter: CaseFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'utilities') {
    return artifact.kind === 'bill_analysis' || artifact.kind === 'solar_plan';
  }
  if (filter === 'civic') return artifact.kind === 'civic_checklist';
  if (filter === 'letters') return artifact.kind === 'formal_letter';
  if (filter === 'budgets') return artifact.kind === 'budget_plan';
  return true;
}

function getArtifactKindLabel(artifact: AgentArtifact): string {
  switch (artifact.kind) {
    case 'bill_analysis':
      return 'Bills & Solar';
    case 'solar_plan':
      return 'Bills & Solar';
    case 'civic_checklist':
      return 'Civic';
    case 'formal_letter':
      return 'Letters';
    case 'budget_plan':
      return 'Budgets';
  }
}

export function SavedCasesView({
  cases,
  onDeleteCase,
  onUpdateSavedChecklist,
  onStartNewRequest,
}: SavedCasesViewProps) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => cases[0]?.id ?? null);

  const filteredCases = cases.filter((c) => matchesFilter(c.artifact, filter));
  const activeCase =
    filteredCases.find((c) => c.id === selectedId) ?? filteredCases[0] ?? null;

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain bg-[var(--bg-app)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto scroll-fade-x max-w-full">
          <div className="inline-flex gap-1 p-1 bg-[var(--surface)] rounded-full border border-[var(--border)] shadow-xs min-w-max">
            {(
              [
                ['all', 'All'],
                ['utilities', 'Bills & Solar'],
                ['civic', 'Civic'],
                ['letters', 'Letters'],
                ['budgets', 'Budgets'],
              ] as Array<[CaseFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-4 py-2 min-h-[38px] text-[13px] font-medium rounded-full transition-all duration-150 whitespace-nowrap ${
                  filter === id
                    ? 'bg-[var(--ink-1)] text-white shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-[12px] text-[var(--muted)] font-mono tabular-nums font-medium">
          {filteredCases.length} {filteredCases.length === 1 ? 'case' : 'cases'}
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8"
      >
        <div>
          <div className="text-[12px] font-medium text-[var(--muted)]">
            Saved Bills, Checklists, Drafted Letters & Budgets
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.5rem)] font-medium tracking-[-0.03em] text-[var(--ink-1)] mt-1">
            Saved Cases
          </h1>
        </div>

        {filteredCases.length === 0 ? (
          <div className="sahulat-card p-10 sm:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)] mx-auto flex items-center justify-center">
              <Bookmark className="w-6 h-6 text-[var(--accent-text)]" strokeWidth={1.5} />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-[22px] font-medium text-[var(--ink-1)]">
                No saved cases yet
              </h2>
              <p className="text-[15px] text-[var(--muted)] max-w-md mx-auto leading-[1.6]">
                When Sahulat generates a DISCO bill analysis, solar plan, NADRA checklist, or formal
                complaint letter, click Save Case to keep it organized here.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartNewRequest}
                className="btn-primary px-6 py-2.5 text-[14px] font-medium"
              >
                Start First Request
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
            <div className="space-y-3">
              {filteredCases.map((saved) => {
                const isSelected = activeCase?.id === saved.id;
                const badgeLabel = getArtifactKindLabel(saved.artifact);
                return (
                  <div
                    key={saved.id}
                    className={`rounded-[22px] border p-4 flex items-center justify-between gap-3 transition-all duration-150 ${
                      isSelected
                        ? 'bg-[var(--ink-1)] text-white border-[var(--ink-1)] shadow-[var(--shadow-card)]'
                        : 'bg-[var(--surface)] text-[var(--ink-1)] border-[var(--border)] hover:border-[var(--accent)] hover:-translate-y-0.5 shadow-xs'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(saved.id)}
                      className="min-w-0 min-h-[48px] flex-1 text-left rounded-[14px]"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            isSelected
                              ? 'bg-[var(--accent)] text-[var(--ink-1)]'
                              : 'bg-[var(--accent-soft)] text-[var(--ink-1)]'
                          }`}
                        >
                          {badgeLabel}
                        </span>
                        <span
                          className={`text-[12px] ${
                            isSelected ? 'text-white/70' : 'text-[var(--muted)]'
                          }`}
                        >
                          {saved.city}
                        </span>
                      </div>
                      <div className="text-[14px] font-medium truncate">
                        {saved.artifact.title}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteCase(saved.id)}
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
                        isSelected
                          ? 'text-white/70 hover:text-white hover:bg-white/10'
                          : 'text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]'
                      }`}
                      aria-label={`Remove ${saved.artifact.title}`}
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                );
              })}
            </div>

            {activeCase && (
              <div className="lg:sticky lg:top-6">
                <ArtifactCard
                  artifact={activeCase.artifact}
                  onUpdateChecklist={(updated) => onUpdateSavedChecklist(activeCase.id, updated)}
                />
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
