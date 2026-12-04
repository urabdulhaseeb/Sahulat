import { useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink } from 'lucide-react';
import type { AgentArtifact, CivicChecklistResult } from '../types/sahulat';

interface ArtifactCardProps {
  artifact: AgentArtifact;
  onSave?: (artifact: AgentArtifact) => void;
  isSaved?: boolean;
  onUpdateChecklist?: (updated: CivicChecklistResult) => void;
}

function isUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export function ArtifactCard({
  artifact,
  onSave,
  isSaved = false,
  onUpdateChecklist,
}: ArtifactCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 flex items-center gap-2">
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
          <h3 className="font-display text-base font-semibold text-slate-900 mt-1">
            {artifact.title}
          </h3>
        </div>

        {onSave && (
          <button
            type="button"
            onClick={() => onSave(artifact)}
            disabled={isSaved}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              isSaved
                ? 'border-emerald-200 bg-emerald-50 text-[#0F3D2E]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isSaved ? 'Saved' : 'Save Case'}</span>
          </button>
        )}
      </div>

      <div className="p-5 space-y-5">
        {artifact.kind === 'bill_analysis' && (
          <>
            <div className="grid grid-cols-3 gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Estimated Total</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                  PKR {artifact.totalBillPkr.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Effective Rate</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                  PKR {artifact.effectiveRatePerUnit}/kWh
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Daily Target</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                  {artifact.dailyUnitAllowance} kWh/day
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
              <span className="font-medium text-slate-900">
                {artifact.isProtected ? 'Protected Category' : 'Unprotected Category'}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{artifact.isFiler ? 'Tax Filer' : 'Non-Filer'}</span>
              <p className="mt-1 text-slate-700">{artifact.thresholdAlert}</p>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">Slab & Tax Breakdown</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-left">
                      <th className="py-2 font-medium">Component</th>
                      <th className="py-2 font-medium text-right">Units</th>
                      <th className="py-2 font-medium text-right">Rate</th>
                      <th className="py-2 font-medium text-right">PKR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {artifact.slabs.map((slab) => (
                      <tr key={slab.label}>
                        <td className="py-2 text-slate-700">{slab.label}</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                          {slab.units}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-600">
                          {slab.ratePkr.toFixed(2)}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-900 font-medium">
                          {slab.amountPkr.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td className="py-2 text-slate-600">FC Surcharge (PKR 3.23/kWh)</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-500">
                        {artifact.units}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-500">3.23</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-800">
                        {artifact.fcSurcharge.toLocaleString()}
                      </td>
                    </tr>
                    {artifact.fixedCharges > 0 && (
                      <tr>
                        <td className="py-2 text-slate-600">Fixed Meter Charges</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-800">
                          {artifact.fixedCharges.toLocaleString()}
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2 text-slate-600">GST (18%) + Duty + PTV Fee</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                      <td className="py-2 text-right font-mono tabular-nums text-slate-800">
                        {(artifact.gstAmount + artifact.electricityDuty + artifact.ptvFee).toLocaleString()}
                      </td>
                    </tr>
                    {artifact.incomeTax > 0 && (
                      <tr>
                        <td className="py-2 text-red-700">Non-Filer Withholding Tax (7.5%)</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">—</td>
                        <td className="py-2 text-right font-mono tabular-nums text-red-700 font-medium">
                          {artifact.incomeTax.toLocaleString()}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {artifact.kind === 'solar_plan' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Inverter Size</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  {artifact.recommendedInverterKw} kW Hybrid
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Solar Array</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  {artifact.panelCount585W} × 585W ({artifact.solarCapacityKw} kW)
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Est. Cost Range</div>
                <div className="font-mono tabular-nums text-base font-semibold text-[#0F3D2E] mt-0.5">
                  {artifact.estimatedCostRangePkr}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500">Battery Backup Bank</div>
                <div className="font-medium text-slate-900 mt-1">{artifact.batteryBankSpec}</div>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500">Monthly Yield & Payback</div>
                <div className="font-mono tabular-nums font-medium text-slate-900 mt-1">
                  ~{artifact.monthlyGenerationKwh} kWh/mo · PKR{' '}
                  {artifact.estimatedMonthlySavingsPkr.toLocaleString()} saved · {artifact.estimatedPaybackYears} yrs
                </div>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
              {artifact.notes.map((note, idx) => (
                <li key={idx} className="leading-relaxed">
                  {note}
                </li>
              ))}
            </ul>
          </>
        )}

        {artifact.kind === 'civic_checklist' && (
          <>
            <div className="text-xs text-slate-600 space-y-1.5 pb-4 border-b border-slate-100">
              <div>
                <span className="font-medium text-slate-900">Authority:</span> {artifact.authority}
              </div>
              <div>
                <span className="font-medium text-slate-900">Official Fees:</span>{' '}
                <span className="font-mono tabular-nums">{artifact.feeSummaryPkr}</span>
              </div>
              <div>
                <span className="font-medium text-slate-900">Timeline:</span> {artifact.processingTime}
              </div>
              <div className="pt-1">
                <a
                  href={artifact.officialPortal}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0F3D2E] font-medium hover:underline"
                >
                  <span>Open Official Portal ({artifact.officialPortal.replace('https://', '')})</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-800 mb-2">Required Documents</div>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {artifact.requiredDocuments.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-800 mb-2">Action Steps</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {artifact.steps.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-start gap-3 p-3 cursor-pointer hover:bg-slate-50 transition-colors"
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
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F3D2E] focus:ring-[#0F3D2E]"
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-medium ${
                          step.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {step.stepNumber}. {step.task}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.detail}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {artifact.kind === 'formal_letter' && (
          <>
            <div className="text-xs text-slate-600 space-y-1 pb-3 border-b border-slate-100">
              <div>
                <span className="font-medium text-slate-900">To:</span> {artifact.recipient}
              </div>
              <div>
                <span className="font-medium text-slate-900">Subject:</span> {artifact.subject}
              </div>
              <div>
                <span className="font-medium text-slate-900">Language:</span> {artifact.language}
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-slate-900">Submit via:</span> {artifact.submissionChannel}
              </div>
            </div>

            <div
              dir={artifact.language === 'Urdu' || isUrduScript(artifact.body) ? 'rtl' : 'ltr'}
              className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed"
            >
              {artifact.body}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleCopy(`Subject: ${artifact.subject}\n\n${artifact.body}`)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#0F3D2E]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Letter'}</span>
              </button>
            </div>
          </>
        )}

        {artifact.kind === 'budget_plan' && (
          <>
            <div className="grid grid-cols-3 gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Monthly Income</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  PKR {artifact.monthlyIncomePkr.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Planned Outflow</div>
                <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                  PKR {artifact.totalPlannedPkr.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  {artifact.surplusOrDeficitPkr >= 0 ? 'Monthly Cushion' : 'Monthly Deficit'}
                </div>
                <div
                  className={`font-mono tabular-nums text-base font-semibold mt-0.5 ${
                    artifact.surplusOrDeficitPkr >= 0 ? 'text-[#0F3D2E]' : 'text-red-700'
                  }`}
                >
                  PKR {Math.abs(artifact.surplusOrDeficitPkr).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {artifact.allocations.map((line) => (
                <div key={line.category} className="py-2.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900">{line.category}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{line.note}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                      PKR {line.amountPkr.toLocaleString()}
                    </div>
                    <div className="font-mono tabular-nums text-xs text-slate-500">
                      {line.sharePercent}%
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4 pt-2 border-t border-slate-100">
              {artifact.recommendations.map((rec, idx) => (
                <li key={idx} className="leading-relaxed">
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
