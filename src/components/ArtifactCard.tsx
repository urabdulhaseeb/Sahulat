import { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  Info,
} from 'lucide-react';
import { exportArtifactToPdf } from '../lib/exportPdf';
import type { AgentArtifact, CivicChecklistResult } from '../types/sahulat';
import { AnimatedNumber } from './AnimatedNumber';

interface ArtifactCardProps {
  artifact: AgentArtifact;
  onSave?: (artifact: AgentArtifact) => void;
  isSaved?: boolean;
  onUpdateChecklist?: (updated: CivicChecklistResult) => void;
}

function isUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function parseFeeChips(feeSummary: string): string[] {
  const parts = feeSummary
    .split(/\s*(?:\||;|\/(?=\s*[A-Z])|,(?=\s*(?:Normal|Urgent|Fast|Executive|ATL|Non-Filer)))\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [feeSummary];
}

export function ArtifactCard({
  artifact,
  onSave,
  isSaved = false,
  onUpdateChecklist,
}: ArtifactCardProps) {
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState(false);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleExportPdf = () => {
    exportArtifactToPdf(artifact);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  const completedSteps =
    artifact.kind === 'civic_checklist'
      ? artifact.steps.filter((s) => s.completed).length
      : 0;
  const totalSteps = artifact.kind === 'civic_checklist' ? artifact.steps.length : 0;
  const checklistPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - checklistPct / 100);

  return (
    <div className="@container sahulat-card overflow-hidden">
      {/* Header Row: stacks cleanly inside narrow side drawers and aligns inline on wide cards */}
      <div className="px-5 sm:px-6 py-5 border-b border-[var(--border)] flex flex-col @[540px]:flex-row @[540px]:items-start @[540px]:justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-medium text-[var(--muted)] flex flex-wrap items-center gap-1.5">
            <span>
              {artifact.kind === 'bill_analysis' && 'Electricity Slab Audit'}
              {artifact.kind === 'solar_plan' && 'Solar & Backup Plan'}
              {artifact.kind === 'civic_checklist' && 'Civic Workflow Checklist'}
              {artifact.kind === 'formal_letter' && 'Formal Correspondence'}
              {artifact.kind === 'budget_plan' && 'Household PKR Budget'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {'disco' in artifact && artifact.disco}
              {'city' in artifact && !('disco' in artifact) && artifact.city}
              {'department' in artifact && artifact.department}
            </span>
          </div>
          <h3 className="font-display text-[20px] @[540px]:text-[22px] font-medium tracking-[-0.02em] leading-[1.25] text-[var(--ink-1)] mt-1">
            {artifact.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            className="btn-secondary px-4 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            {exported ? (
              <Check className="w-4 h-4 text-[var(--accent-text)]" strokeWidth={1.5} />
            ) : (
              <FileDown className="w-4 h-4 text-[var(--ink-2)]" strokeWidth={1.5} />
            )}
            <span>{exported ? 'PDF Downloaded' : 'Export PDF'}</span>
          </button>

          {onSave && (
            <button
              type="button"
              onClick={() => onSave(artifact)}
              disabled={isSaved}
              className={`min-h-[44px] px-4 py-2 text-[13px] font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                isSaved
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-1)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-1)] hover:bg-[var(--bg-app)] hover:border-[var(--accent)]'
              }`}
            >
              {isSaved ? (
                <Check className="w-4 h-4 text-[var(--ink-1)]" strokeWidth={1.75} />
              ) : (
                <Bookmark className="w-4 h-4 text-[var(--ink-2)]" strokeWidth={1.5} />
              )}
              <span>{isSaved ? 'Saved' : 'Save Case'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {artifact.kind === 'bill_analysis' && (
          <>
            {/* Dark Hero Tile spans full width in narrow drawers (< 580px) and 1.35fr on wide views */}
            <div className="grid grid-cols-2 @[580px]:grid-cols-[1.35fr_1fr_1fr] gap-3.5 items-stretch">
              <div
                aria-live="polite"
                className="col-span-2 @[580px]:col-span-1 rounded-[22px] bg-[var(--ink-1)] text-white p-5 flex flex-col justify-between min-w-0 overflow-hidden"
              >
                <div className="text-[12px] font-medium text-white/70">Estimated Total</div>
                <div className="mt-2 min-w-0">
                  <span className="block text-[12px] font-medium text-[var(--accent)]/85 uppercase tracking-wider">
                    PKR
                  </span>
                  <span className="block font-display tabular-nums text-[clamp(2.25rem,4vw,3rem)] font-medium leading-[1.05] tracking-[-0.03em] text-[var(--accent)] truncate">
                    <AnimatedNumber value={artifact.totalBillPkr} />
                  </span>
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--bg-app)]/70 border border-[var(--border)] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">Effective Rate</div>
                <div className="mt-3 min-w-0">
                  <div className="font-display tabular-nums text-[20px] @[540px]:text-[24px] font-medium leading-tight tracking-[-0.02em] text-[var(--ink-1)] whitespace-nowrap">
                    PKR <AnimatedNumber value={artifact.effectiveRatePerUnit} decimals={2} />
                  </div>
                  <div className="text-[12px] text-[var(--muted)] mt-0.5">per kWh</div>
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--bg-app)]/70 border border-[var(--border)] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">Daily Target</div>
                <div className="mt-3 min-w-0">
                  <div className="font-display tabular-nums text-[20px] @[540px]:text-[24px] font-medium leading-tight tracking-[-0.02em] text-[var(--ink-1)] whitespace-nowrap">
                    <AnimatedNumber value={artifact.dailyUnitAllowance} decimals={1} />
                  </div>
                  <div className="text-[12px] text-[var(--muted)] mt-0.5">kWh / day</div>
                </div>
              </div>
            </div>

            {/* Aqua Highlight Insight Card */}
            <div className="sahulat-aqua-card p-5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[var(--ink-1)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Info className="w-4.5 h-4.5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[14px] font-semibold text-[var(--ink-1)] flex flex-wrap items-center gap-1.5">
                    <span>{artifact.isProtected ? 'Protected Category' : 'Unprotected Category'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{artifact.isFiler ? 'Tax Filer' : 'Non-Filer'}</span>
                  </div>
                  <p className="text-[14px] text-[var(--ink-1)]/90 leading-[1.55]">
                    {artifact.thresholdAlert}
                  </p>
                </div>
              </div>

              {/* Small Segmented Progress Indicator relative to 200-unit Protected boundary */}
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between text-[12px] font-medium text-[var(--ink-1)]/80">
                  <span>Meter vs 200-unit Protected boundary</span>
                  <span className="font-mono tabular-nums">
                    {artifact.units} / 200 kWh
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--ink-1)]/15 overflow-hidden">
                  <svg className="w-full h-2 block" preserveAspectRatio="none">
                    <rect
                      width={`${Math.min(100, Math.round((artifact.units / 200) * 100))}%`}
                      height="8"
                      rx="4"
                      fill="#0F1221"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Slab & Tax Breakdown: Table on >= 460px container, Stacked Cards on narrower containers */}
            <div>
              <div className="text-[14px] font-medium text-[var(--ink-1)] mb-3">
                Slab & Tax Breakdown
              </div>

              {/* Wide Container Table */}
              <div className="hidden @[460px]:block overflow-x-auto scroll-fade-x border border-[var(--border)] rounded-[22px] bg-[var(--surface)]">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--muted)] text-left">
                      <th className="px-4 @[580px]:px-5 py-3.5 text-[11px] uppercase tracking-wider font-medium">
                        Component
                      </th>
                      <th className="px-3 @[580px]:px-4 py-3.5 text-[11px] uppercase tracking-wider font-medium text-right">
                        Units
                      </th>
                      <th className="px-3 @[580px]:px-4 py-3.5 text-[11px] uppercase tracking-wider font-medium text-right">
                        Rate
                      </th>
                      <th className="px-4 @[580px]:px-5 py-3.5 text-[11px] uppercase tracking-wider font-medium text-right">
                        PKR
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {artifact.slabs.map((slab) => (
                      <tr key={slab.label}>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-[var(--ink-2)]">{slab.label}</td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          {slab.units}
                        </td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          {slab.ratePkr.toFixed(2)}
                        </td>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-right font-mono tabular-nums text-[var(--ink-1)] font-medium">
                          {slab.amountPkr.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td className="px-4 @[580px]:px-5 py-3.5 text-[var(--ink-2)]">
                        FC Surcharge (PKR 3.23/kWh)
                      </td>
                      <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                        {artifact.units}
                      </td>
                      <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                        3.23
                      </td>
                      <td className="px-4 @[580px]:px-5 py-3.5 text-right font-mono tabular-nums text-[var(--ink-1)]">
                        {artifact.fcSurcharge.toLocaleString()}
                      </td>
                    </tr>
                    {artifact.fixedCharges > 0 && (
                      <tr>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-[var(--ink-2)]">
                          Fixed Meter Charges
                        </td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          —
                        </td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          —
                        </td>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-right font-mono tabular-nums text-[var(--ink-1)]">
                          {artifact.fixedCharges.toLocaleString()}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="px-4 @[580px]:px-5 py-3.5 text-[var(--ink-2)]">
                        GST (18%) + Duty + PTV Fee
                      </td>
                      <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                        —
                      </td>
                      <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                        —
                      </td>
                      <td className="px-4 @[580px]:px-5 py-3.5 text-right font-mono tabular-nums text-[var(--ink-1)]">
                        {(
                          artifact.gstAmount +
                          artifact.electricityDuty +
                          artifact.ptvFee
                        ).toLocaleString()}
                      </td>
                    </tr>
                    {artifact.incomeTax > 0 && (
                      <tr>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-[var(--danger)] font-medium">
                          Non-Filer Withholding Tax (7.5%)
                        </td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          —
                        </td>
                        <td className="px-3 @[580px]:px-4 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                          —
                        </td>
                        <td className="px-4 @[580px]:px-5 py-3.5 text-right font-mono tabular-nums text-[var(--danger)] font-semibold">
                          {artifact.incomeTax.toLocaleString()}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-[var(--bg-app)]/70 border-t border-[var(--ink-1)]/15">
                      <td className="px-4 @[580px]:px-5 py-4 font-semibold text-[var(--ink-1)]">
                        Total Estimated Payable
                      </td>
                      <td className="px-3 @[580px]:px-4 py-4 text-right font-mono tabular-nums font-medium text-[var(--ink-2)]">
                        {artifact.units}
                      </td>
                      <td className="px-3 @[580px]:px-4 py-4 text-right font-mono tabular-nums font-medium text-[var(--ink-2)]">
                        {artifact.effectiveRatePerUnit}
                      </td>
                      <td className="px-4 @[580px]:px-5 py-4 text-right font-mono tabular-nums font-semibold text-[var(--ink-1)]">
                        PKR {artifact.totalBillPkr.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Compact / Mobile Stacked Rows (< 460px container) */}
              <div className="@[460px]:hidden border border-[var(--border)] rounded-[20px] divide-y divide-[var(--border)] overflow-hidden bg-[var(--surface)]">
                {artifact.slabs.map((slab) => (
                  <div key={slab.label} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[13px] font-medium text-[var(--ink-1)]">
                        {slab.label}
                      </span>
                      <span className="font-mono tabular-nums text-[14px] font-semibold text-[var(--ink-1)] shrink-0">
                        PKR {slab.amountPkr.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[12px] text-[var(--muted)] font-mono tabular-nums">
                      {slab.units} kWh · @ {slab.ratePkr.toFixed(2)} PKR
                    </div>
                  </div>
                ))}
                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-medium text-[var(--ink-1)]">FC Surcharge</div>
                    <div className="text-[12px] text-[var(--muted)] font-mono tabular-nums">
                      {artifact.units} kWh · @ 3.23 PKR
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[14px] font-semibold text-[var(--ink-1)]">
                    PKR {artifact.fcSurcharge.toLocaleString()}
                  </span>
                </div>
                {artifact.fixedCharges > 0 && (
                  <div className="p-4 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[var(--ink-1)]">
                      Fixed Meter Charges
                    </span>
                    <span className="font-mono tabular-nums text-[14px] font-semibold text-[var(--ink-1)]">
                      PKR {artifact.fixedCharges.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="p-4 flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-[var(--ink-1)]">
                    GST (18%) + Duty + PTV
                  </span>
                  <span className="font-mono tabular-nums text-[14px] font-semibold text-[var(--ink-1)]">
                    PKR{' '}
                    {(
                      artifact.gstAmount +
                      artifact.electricityDuty +
                      artifact.ptvFee
                    ).toLocaleString()}
                  </span>
                </div>
                {artifact.incomeTax > 0 && (
                  <div className="p-4 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-[var(--danger)]">
                      Non-Filer Withholding (7.5%)
                    </span>
                    <span className="font-mono tabular-nums text-[14px] font-semibold text-[var(--danger)]">
                      PKR {artifact.incomeTax.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="p-4 bg-[var(--bg-app)]/70 flex items-center justify-between gap-3">
                  <span className="text-[14px] font-semibold text-[var(--ink-1)]">
                    Total Estimated Payable
                  </span>
                  <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--ink-1)]">
                    PKR {artifact.totalBillPkr.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        {artifact.kind === 'solar_plan' && (
          <>
            {/* Dark Hero Result Card + Two Supporting Tiles */}
            <div className="grid grid-cols-2 @[580px]:grid-cols-[1.35fr_1fr_1fr] gap-3.5 items-stretch">
              <div
                aria-live="polite"
                className="col-span-2 @[580px]:col-span-1 rounded-[22px] bg-[var(--ink-1)] text-white p-5 flex flex-col justify-between min-w-0 overflow-hidden"
              >
                <div className="text-[12px] font-medium text-white/70">Recommended System</div>
                <div className="mt-2 min-w-0">
                  <div className="font-display tabular-nums text-[clamp(2rem,3.6vw,2.75rem)] font-medium leading-none tracking-[-0.03em] text-[var(--accent)]">
                    <AnimatedNumber value={artifact.recommendedInverterKw} decimals={1} /> kW
                  </div>
                  <div className="text-[13px] text-white/80 mt-1.5">
                    Hybrid · {artifact.estimatedCostRangePkr}
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--bg-app)]/70 border border-[var(--border)] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">Solar Array</div>
                <div className="mt-3 min-w-0">
                  <div className="font-display tabular-nums text-[20px] @[540px]:text-[24px] font-medium leading-tight tracking-[-0.02em] text-[var(--ink-1)]">
                    {artifact.panelCount585W} Panels
                  </div>
                  <div className="text-[12px] text-[var(--muted)] mt-0.5">585W Bifacial Tier-1</div>
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--accent)] text-[var(--ink-1)] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0">
                <div className="text-[12px] font-medium text-[var(--ink-1)]/75">Est. Monthly Savings</div>
                <div className="mt-3 min-w-0">
                  <div className="font-display tabular-nums text-[20px] @[540px]:text-[24px] font-medium leading-tight tracking-[-0.02em] text-[var(--ink-1)] whitespace-nowrap">
                    PKR <AnimatedNumber value={artifact.estimatedMonthlySavingsPkr} />
                  </div>
                  <div className="text-[12px] text-[var(--ink-1)]/80 mt-0.5">
                    Payback ~{artifact.estimatedPaybackYears} yrs
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 @[520px]:grid-cols-2 gap-4 rounded-[20px] bg-[var(--bg-app)]/55 border border-[var(--border)] p-5 text-[14px]">
              <div>
                <div className="text-[12px] text-[var(--muted)]">Recommended Battery Bank</div>
                <div className="font-medium text-[var(--ink-1)] mt-1">{artifact.batteryBankSpec}</div>
              </div>
              <div>
                <div className="text-[12px] text-[var(--muted)]">Monthly Output & Savings</div>
                <div className="font-mono tabular-nums font-medium text-[var(--ink-1)] mt-1">
                  ~{artifact.monthlyGenerationKwh} kWh/mo · {artifact.estimatedPaybackYears} yrs payback
                </div>
              </div>
            </div>

            <ul className="space-y-2.5 text-[14px] text-[var(--ink-2)] list-disc pl-5">
              {artifact.notes.map((note, idx) => (
                <li key={idx} className="leading-[1.6]">
                  {note}
                </li>
              ))}
            </ul>
          </>
        )}

        {artifact.kind === 'civic_checklist' && (
          <>
            {/* Key-Value Grid with Fee Chips & Official Portal Pill Button */}
            <div className="rounded-[22px] bg-[var(--bg-app)]/65 border border-[var(--border)] p-5 space-y-4">
              <div className="grid grid-cols-1 @[520px]:grid-cols-2 gap-4 text-[14px]">
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-medium text-[var(--muted)]">
                    Authority
                  </div>
                  <div className="font-medium text-[var(--ink-1)] mt-1">{artifact.authority}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-medium text-[var(--muted)]">
                    Processing Time
                  </div>
                  <div className="font-medium text-[var(--ink-1)] mt-1">
                    {artifact.processingTime}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-wider font-medium text-[var(--muted)] mb-2">
                  Official Fees
                </div>
                <div className="flex flex-wrap gap-2">
                  {parseFeeChips(artifact.feeSummaryPkr).map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] font-mono tabular-nums text-[12px] font-medium text-[var(--ink-1)]"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-1">
                <a
                  href={artifact.officialPortal}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary inline-flex items-center gap-2 px-4.5 py-2 text-[13px] font-medium"
                >
                  <span className="truncate">
                    Open Official Portal ({artifact.officialPortal.replace('https://', '')})
                  </span>
                  <ExternalLink className="w-4 h-4 text-[var(--accent-text)] shrink-0" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            <div>
              <div className="text-[14px] font-medium text-[var(--ink-1)] mb-3">
                Required Documents
              </div>
              <ul className="space-y-2 text-[14px] text-[var(--ink-2)]">
                {artifact.requiredDocuments.map((doc, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-[1.55]">
                    <CheckCircle2
                      className="w-4.5 h-4.5 text-[var(--accent-text)] mt-0.5 shrink-0"
                      strokeWidth={1.5}
                    />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              {/* Checklist Header with Progress Ring */}
              <div className="flex items-center justify-between gap-3 mb-3.5">
                <span className="text-[14px] font-medium text-[var(--ink-1)]">
                  Action Checklist
                </span>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-app)] border border-[var(--border)]">
                  <svg className="w-6 h-6 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
                    <circle
                      cx="19"
                      cy="19"
                      r={ringRadius}
                      fill="none"
                      stroke="#DCE3F2"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="19"
                      cy="19"
                      r={ringRadius}
                      fill="none"
                      stroke={checklistPct === 100 ? '#1F7F94' : '#93D5E1'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="text-[12px] font-mono tabular-nums font-semibold text-[var(--ink-1)]">
                    {completedSteps}/{totalSteps} done
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[22px] overflow-hidden bg-[var(--surface)]">
                {artifact.steps.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-start gap-3.5 px-4 sm:px-5 py-4 cursor-pointer hover:bg-[var(--accent-soft)]/35 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={step.completed}
                      onChange={() => {
                        if (!onUpdateChecklist) return;
                        onUpdateChecklist({
                          ...artifact,
                          steps: artifact.steps.map((s) =>
                            s.id === step.id ? { ...s, completed: !s.completed } : s
                          ),
                        });
                      }}
                      className="sahulat-round-check mt-0.5"
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-[14px] font-medium transition-colors ${
                          step.completed
                            ? 'line-through text-[var(--muted)]'
                            : 'text-[var(--ink-1)]'
                        }`}
                      >
                        {step.stepNumber}. {step.task}
                      </div>
                      <div className="text-[13px] text-[var(--muted)] mt-0.5 leading-[1.55]">
                        {step.detail}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {artifact.kind === 'formal_letter' && (
          <>
            <div className="rounded-[20px] bg-[var(--bg-app)]/60 border border-[var(--border)] p-4 sm:p-5 text-[14px] text-[var(--ink-2)] space-y-1.5">
              <div>
                <span className="font-semibold text-[var(--ink-1)]">To:</span> {artifact.recipient}
              </div>
              <div>
                <span className="font-semibold text-[var(--ink-1)]">Subject:</span>{' '}
                {artifact.subject}
              </div>
              <div>
                <span className="font-semibold text-[var(--ink-1)]">Language:</span>{' '}
                {artifact.language}
                <span aria-hidden="true"> · </span>
                <span className="font-semibold text-[var(--ink-1)]">Submit via:</span>{' '}
                {artifact.submissionChannel}
              </div>
            </div>

            <div
              dir={artifact.language === 'Urdu' || isUrduScript(artifact.body) ? 'rtl' : 'ltr'}
              className={`bg-[var(--bg-app)]/45 border border-[var(--border)] rounded-[20px] p-5 text-[15px] text-[var(--ink-1)] whitespace-pre-wrap leading-[1.7] ${
                artifact.language === 'Urdu' || isUrduScript(artifact.body) ? 'font-urdu' : ''
              }`}
            >
              {artifact.body}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleCopy(`Subject: ${artifact.subject}\n\n${artifact.body}`)}
                className="btn-secondary px-4.5 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[var(--accent-text)]" strokeWidth={1.5} />
                ) : (
                  <Copy className="w-4 h-4 text-[var(--ink-2)]" strokeWidth={1.5} />
                )}
                <span>{copied ? 'Copied' : 'Copy Letter'}</span>
              </button>
            </div>
          </>
        )}

        {artifact.kind === 'budget_plan' && (
          <>
            <div className="grid grid-cols-2 @[580px]:grid-cols-[1.35fr_1fr_1fr] gap-3.5 items-stretch">
              <div className="col-span-2 @[580px]:col-span-1 rounded-[22px] bg-[var(--ink-1)] text-white p-5 flex flex-col justify-between min-w-0 overflow-hidden">
                <div className="text-[12px] font-medium text-white/70">Monthly Income</div>
                <div className="mt-2 min-w-0">
                  <span className="block text-[11px] font-medium text-[var(--accent)]/85 uppercase tracking-wider">
                    PKR
                  </span>
                  <span className="block font-display tabular-nums text-[clamp(1.75rem,3vw,2.25rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[var(--accent)] truncate">
                    <AnimatedNumber value={artifact.monthlyIncomePkr} />
                  </span>
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--bg-app)]/70 border border-[var(--border)] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0">
                <div className="text-[12px] font-medium text-[var(--muted)]">Planned Outflow</div>
                <div className="font-display tabular-nums text-[19px] @[540px]:text-[22px] font-medium leading-tight tracking-[-0.02em] text-[var(--ink-1)] mt-3 whitespace-nowrap">
                  PKR <AnimatedNumber value={artifact.totalPlannedPkr} />
                </div>
              </div>

              <div
                className={`rounded-[22px] p-4 @[540px]:p-5 flex flex-col justify-between min-w-0 ${
                  artifact.surplusOrDeficitPkr >= 0
                    ? 'bg-[var(--accent)] text-[var(--ink-1)]'
                    : 'bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-[var(--danger)]'
                }`}
              >
                <div className="text-[12px] font-medium opacity-80">
                  {artifact.surplusOrDeficitPkr >= 0 ? 'Monthly Cushion' : 'Monthly Deficit'}
                </div>
                <div className="font-display tabular-nums text-[19px] @[540px]:text-[22px] font-medium leading-tight tracking-[-0.02em] mt-3 whitespace-nowrap">
                  PKR <AnimatedNumber value={Math.abs(artifact.surplusOrDeficitPkr)} />
                </div>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[22px] overflow-hidden bg-[var(--surface)]">
              {artifact.allocations.map((line) => (
                <div
                  key={line.category}
                  className="px-5 py-3.5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-[var(--ink-1)]">{line.category}</div>
                    <div className="text-[12px] text-[var(--muted)] mt-0.5">{line.note}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-[14px] font-semibold text-[var(--ink-1)]">
                      PKR {line.amountPkr.toLocaleString()}
                    </div>
                    <div className="font-mono tabular-nums text-[12px] text-[var(--muted)]">
                      {line.sharePercent}%
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <ul className="space-y-2 text-[14px] text-[var(--ink-2)] list-disc pl-5 pt-1">
              {artifact.recommendations.map((rec, idx) => (
                <li key={idx} className="leading-[1.6]">
                  {rec}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
