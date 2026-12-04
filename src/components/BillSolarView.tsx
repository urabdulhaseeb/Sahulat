import { useMemo, useState } from 'react';
import {
  calculateElectricityBill,
  calculateSolarBackup,
  CITY_TO_DISCO,
} from '../lib/pakistanTools';
import type { AgentArtifact, DiscoProvider, PakistaniCity } from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';

const DISCOS: DiscoProvider[] = [
  'LESCO',
  'K-Electric',
  'IESCO',
  'MEPCO',
  'FESCO',
  'GEPCO',
  'PESCO',
  'HESCO',
  'QESCO',
];

interface BillSolarViewProps {
  city: PakistaniCity;
  onSaveCase: (artifact: AgentArtifact) => void;
  savedArtifactTitles: Set<string>;
  onAskAgent: (prompt: string) => void;
}

export function BillSolarView({
  city,
  onSaveCase,
  savedArtifactTitles,
  onAskAgent,
}: BillSolarViewProps) {
  const [mode, setMode] = useState<'bill' | 'solar'>('bill');

  // Electricity bill controls
  const [disco, setDisco] = useState<DiscoProvider>(CITY_TO_DISCO[city]);
  const [units, setUnits] = useState<number>(215);
  const [isProtected, setIsProtected] = useState<boolean>(true);
  const [isFiler, setIsFiler] = useState<boolean>(true);

  // Solar controls
  const [fans, setFans] = useState<number>(4);
  const [lights, setLights] = useState<number>(8);
  const [fridges, setFridges] = useState<number>(1);
  const [inverterAcs, setInverterAcs] = useState<number>(1);
  const [waterPump, setWaterPump] = useState<boolean>(false);
  const [backupHours, setBackupHours] = useState<number>(4);

  const billResult = useMemo(
    () => calculateElectricityBill({ units, disco, isProtected, isFiler }),
    [units, disco, isProtected, isFiler]
  );

  const solarResult = useMemo(
    () =>
      calculateSolarBackup({
        city,
        fans,
        lights,
        fridges,
        inverterAcs,
        waterPump,
        backupHours,
      }),
    [city, fans, lights, fridges, inverterAcs, waterPump, backupHours]
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC] px-6 sm:px-8 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs text-slate-500">
              {city} · Real-Time Slab & Backup Estimator
            </div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              Electricity Slab & Solar Planner
            </h1>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setMode('bill')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'bill'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Electricity Bill Slabs
            </button>
            <button
              type="button"
              onClick={() => setMode('solar')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'solar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Solar & UPS Sizing
            </button>
          </div>
        </div>

        {mode === 'bill' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div>
                <label htmlFor="disco-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Electricity Provider (DISCO)
                </label>
                <select
                  id="disco-select"
                  value={disco}
                  onChange={(e) => setDisco(e.target.value as DiscoProvider)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]/20 focus:border-[#0F3D2E]"
                >
                  {DISCOS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="units-range" className="font-medium text-slate-700">
                    Monthly Units Consumed
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {units} kWh
                  </span>
                </div>
                <input
                  id="units-range"
                  type="range"
                  min={20}
                  max={900}
                  step={5}
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full accent-[#0F3D2E]"
                />
                <div className="mt-2">
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={units}
                    onChange={(e) => setUnits(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isProtected}
                    onChange={(e) => setIsProtected(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F3D2E] focus:ring-[#0F3D2E]"
                  />
                  <span>Eligible for Protected slab (&le; 200 units for 6 months)</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFiler}
                    onChange={(e) => setIsFiler(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0F3D2E] focus:ring-[#0F3D2E]"
                  />
                  <span>Active FBR Tax Filer (avoids 7.5% bill tax above PKR 25k)</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskAgent(
                    `My ${disco} meter is at ${units} units this month (${isFiler ? 'Filer' : 'Non-Filer'}). Analyze this bill, tell me exact practical ways to reduce units before billing closes, and draft a complaint if reading is inflated.`
                  )
                }
                className="w-full px-4 py-2.5 text-xs font-medium rounded-lg bg-[#0F3D2E] text-white hover:bg-[#0B2E22] transition-colors"
              >
                Ask Agent for Reduction Plan
              </button>
            </div>

            <ArtifactCard
              artifact={billResult}
              onSave={onSaveCase}
              isSaved={savedArtifactTitles.has(billResult.title)}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ceiling Fans</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={fans}
                    onChange={(e) => setFans(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">LED Lights</label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={lights}
                    onChange={(e) => setLights(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Fridges</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={fridges}
                    onChange={(e) => setFridges(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">1.5T Inverter ACs</label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={inverterAcs}
                    onChange={(e) => setInverterAcs(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="backup-hours" className="font-medium text-slate-700">
                    Load-Shedding Backup Hours
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {backupHours} hrs/day
                  </span>
                </div>
                <input
                  id="backup-hours"
                  type="range"
                  min={1}
                  max={14}
                  value={backupHours}
                  onChange={(e) => setBackupHours(Number(e.target.value))}
                  className="w-full accent-[#0F3D2E]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={waterPump}
                  onChange={(e) => setWaterPump(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F3D2E] focus:ring-[#0F3D2E]"
                />
                <span>Include 1HP Water Motor on backup</span>
              </label>

              <button
                type="button"
                onClick={() =>
                  onAskAgent(
                    `Compare tubular battery vs LiFePO4 lithium battery and recommend net-metering steps in ${city} for ${fans} fans, ${lights} lights, ${fridges} fridge, ${inverterAcs} inverter ACs, and ${backupHours} hours backup.`
                  )
                }
                className="w-full px-4 py-2.5 text-xs font-medium rounded-lg bg-[#0F3D2E] text-white hover:bg-[#0B2E22] transition-colors"
              >
                Ask Agent for Vendor & Net-Metering Advice
              </button>
            </div>

            <ArtifactCard
              artifact={solarResult}
              onSave={onSaveCase}
              isSaved={savedArtifactTitles.has(solarResult.title)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
