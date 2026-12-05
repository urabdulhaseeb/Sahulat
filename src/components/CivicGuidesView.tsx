import { useState } from 'react';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { CIVIC_WORKFLOWS, generateCivicChecklist, type CivicCategory } from '../lib/pakistanTools';
import type { AgentArtifact, CivicChecklistResult, PakistaniCity } from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';

const CATEGORIES: Array<{ id: CivicCategory; label: string }> = [
  { id: 'nadra_cnic', label: 'NADRA CNIC' },
  { id: 'passport', label: 'E-Passport' },
  { id: 'driving_license', label: 'Driving License' },
  { id: 'fbr_filer', label: 'FBR Filer' },
  { id: 'hec_attestation', label: 'HEC Attestation' },
  { id: 'vehicle_challan', label: 'Token & E-Challan' },
];

interface CivicGuidesViewProps {
  city: PakistaniCity;
  onSaveCase: (artifact: AgentArtifact) => void;
  savedArtifactTitles: Set<string>;
  onAskAgent: (prompt: string) => void;
}

export function CivicGuidesView({
  city,
  onSaveCase,
  savedArtifactTitles,
  onAskAgent,
}: CivicGuidesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CivicCategory>('nadra_cnic');
  const [checklists, setChecklists] = useState<Record<CivicCategory, CivicChecklistResult>>(() => ({
    nadra_cnic: generateCivicChecklist({ workflow: 'nadra_cnic', city }),
    passport: generateCivicChecklist({ workflow: 'passport', city }),
    driving_license: generateCivicChecklist({ workflow: 'driving_license', city }),
    fbr_filer: generateCivicChecklist({ workflow: 'fbr_filer', city }),
    hec_attestation: generateCivicChecklist({ workflow: 'hec_attestation', city }),
    vehicle_challan: generateCivicChecklist({ workflow: 'vehicle_challan', city }),
  }));

  const filteredCategories = CATEGORIES.filter((cat) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const workflow = CIVIC_WORKFLOWS[cat.id];
    return (
      cat.label.toLowerCase().includes(q) ||
      workflow.title.toLowerCase().includes(q) ||
      workflow.authority.toLowerCase().includes(q)
    );
  });

  const activeCategory = filteredCategories.some((c) => c.id === selectedCategory)
    ? selectedCategory
    : filteredCategories[0]?.id ?? selectedCategory;

  const activeChecklist = {
    ...checklists[activeCategory],
    city,
  };

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain bg-[var(--bg-app)]">
      {/* Cohesive Sub-Toolbar: Horizontally scrollable pill tabs with edge fade + Pill search */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto scroll-fade-x max-w-full">
          <div className="inline-flex items-center gap-1 p-1 bg-[var(--surface)] rounded-full border border-[var(--border)] shadow-xs min-w-max">
            {filteredCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 min-h-[38px] text-[13px] font-medium rounded-full transition-all duration-150 whitespace-nowrap shrink-0 ${
                  activeCategory === cat.id
                    ? 'bg-[var(--ink-1)] text-white shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter workflows..."
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-11 pr-4 py-2 min-h-[44px] sm:min-h-[40px] text-base sm:text-[13px] text-[var(--ink-1)] placeholder:text-[var(--muted)]/75 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/60"
          />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[12px] font-medium text-[var(--muted)]">
              {city} · Official Portals, Fees & Interactive Checklist
            </div>
            <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.5rem)] font-medium tracking-[-0.03em] text-[var(--ink-1)] mt-1">
              {activeChecklist.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() =>
              onAskAgent(
                `I am in ${city} and need help with ${activeChecklist.title}. Check latest timings or special rules and tell me what to prepare before visiting.`
              )
            }
            className="btn-primary px-5 py-2.5 text-[14px] font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Ask Agent About This
          </button>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="sahulat-card p-10 text-center space-y-3">
            <div className="font-display text-[20px] font-medium text-[var(--ink-1)]">
              No matching civic guide
            </div>
            <p className="text-[15px] text-[var(--muted)] max-w-md mx-auto">
              Clear the filter or ask Sahulat directly in Agent Desk for custom government paperwork help.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSearch('')}
                className="btn-secondary px-5 py-2 text-[13px] font-medium"
              >
                Reset Filter
              </button>
            </div>
          </div>
        ) : (
          <ArtifactCard
            artifact={activeChecklist}
            onSave={onSaveCase}
            isSaved={savedArtifactTitles.has(activeChecklist.title)}
            onUpdateChecklist={(updated) =>
              setChecklists((prev) => ({
                ...prev,
                [activeCategory]: updated,
              }))
            }
          />
        )}
      </motion.div>
    </div>
  );
}
