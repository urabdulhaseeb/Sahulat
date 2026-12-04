import { useState } from 'react';
import { Search } from 'lucide-react';
import { CIVIC_WORKFLOWS, generateCivicChecklist, type CivicCategory } from '../lib/pakistanTools';
import type { AgentArtifact, CivicChecklistResult, PakistaniCity } from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';

const CATEGORIES: Array<{ id: CivicCategory; label: string }> = [
  { id: 'nadra_cnic', label: 'NADRA Smart CNIC' },
  { id: 'passport', label: 'E-Passport & MRP' },
  { id: 'driving_license', label: 'Driving License' },
  { id: 'fbr_filer', label: 'FBR Active Filer' },
  { id: 'hec_attestation', label: 'HEC Degree Attestation' },
  { id: 'vehicle_challan', label: 'Vehicle Token & E-Challan' },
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

  const activeChecklist = {
    ...checklists[selectedCategory],
    city,
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC] px-6 sm:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500">
              {city} · Official Portals, Fees & Step-by-Step Checklists
            </div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              Pakistani Civic Paperwork Guides
            </h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter NADRA, FBR, Passport..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]/20 focus:border-[#0F3D2E]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-6 items-start">
          <div className="space-y-2">
            {filteredCategories.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600">
                No matching guide found. Ask the AI agent directly for custom civic help.
              </div>
            ) : (
              filteredCategories.map((cat) => {
                const info = CIVIC_WORKFLOWS[cat.id];
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isActive
                        ? 'border-[#0F3D2E] bg-white'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-medium text-slate-900">{cat.label}</div>
                    <div className="text-xs text-slate-500 mt-1 truncate">{info.authority}</div>
                  </button>
                );
              })
            )}

            <button
              type="button"
              onClick={() =>
                onAskAgent(
                  `I am in ${city} and need help with ${activeChecklist.title}. Check latest timings or special rules and tell me what to prepare before visiting.`
                )
              }
              className="w-full mt-3 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#0F3D2E] text-white hover:bg-[#0B2E22] transition-colors"
            >
              Ask Agent About {CATEGORIES.find((c) => c.id === selectedCategory)?.label}
            </button>
          </div>

          <ArtifactCard
            artifact={activeChecklist}
            onSave={onSaveCase}
            isSaved={savedArtifactTitles.has(activeChecklist.title)}
            onUpdateChecklist={(updated) =>
              setChecklists((prev) => ({
                ...prev,
                [selectedCategory]: updated,
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}
