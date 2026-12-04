import { useState } from 'react';
import { Trash2 } from 'lucide-react';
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

export function SavedCasesView({
  cases,
  onDeleteCase,
  onUpdateSavedChecklist,
  onStartNewRequest,
}: SavedCasesViewProps) {
  const [filter, setFilter] = useState<CaseFilter>('all');
  const filteredCases = cases.filter((c) => matchesFilter(c.artifact, filter));

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC] px-6 sm:px-8 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500">
              Saved Bills, Checklists, Drafted Letters & Budgets
            </div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              Saved Cases
            </h1>
          </div>

          <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg self-start">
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
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredCases.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No saved cases yet
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              When Sahulat generates a DISCO bill analysis, solar plan, NADRA checklist, or formal
              complaint letter, click Save Case to keep it here for quick reference.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartNewRequest}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#0F3D2E] text-white hover:bg-[#0B2E22] transition-colors"
              >
                Start First Request
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredCases.map((saved) => (
              <div key={saved.id} className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span>
                    Saved {new Date(saved.savedAt).toLocaleDateString('en-PK')} · {saved.city}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCase(saved.id)}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <ArtifactCard
                  artifact={saved.artifact}
                  onUpdateChecklist={(updated) => onUpdateSavedChecklist(saved.id, updated)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
