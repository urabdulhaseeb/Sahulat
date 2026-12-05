import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  calculateElectricityBill,
  calculateSolarBackup,
  CITY_TO_DISCO,
} from '../lib/pakistanTools';
import type { AgentArtifact, DiscoProvider, PakistaniCity } from '../types/sahulat';
import { ArtifactCard } from './ArtifactCard';
import { PillSelect } from './PillSelect';
import { StepperInput } from './StepperInput';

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

const BILL_PRESETS = [
  { label: 'Protected Home (180 kWh)', units: 180, protectedFlag: true, filer: true },
  { label: '200-Unit Cliff Check (215 kWh)', units: 215, protectedFlag: true, filer: true },
  { label: 'Standard 1-AC Summer (360 kWh)', units: 360, protectedFlag: false, filer: true },
  { label: 'Heavy Summer Non-Filer (550 kWh)', units: 550, protectedFlag: false, filer: false },
];

const SOLAR_PRESETS = [
  {
    label: 'Essential UPS Backup (No AC)',
    fans: 4,
    lights: 8,
    fridges: 1,
    acs: 0,
    pump: false,
    hours: 5,
  },
  {
    label: 'Medium Home (1 Inverter AC)',
    fans: 5,
    lights: 10,
    fridges: 1,
    acs: 1,
    pump: true,
    hours: 6,
  },
  {
    label: 'Full Family Setup (2 Inverter ACs)',
    fans: 7,
    lights: 14,
    fridges: 2,
    acs: 2,
    pump: true,
    hours: 6,
  },
];

const UNIT_CHIPS = [
  { value: 100, label: '100' },
  { value: 200, label: '200 (Protected limit)' },
  { value: 300, label: '300' },
  { value: 500, label: '500' },
  { value: 700, label: '700' },
];

const BACKUP_CHIPS = [
  { value: 2, label: '2 hrs' },
  { value: 4, label: '4 hrs' },
  { value: 6, label: '6 hrs' },
  { value: 8, label: '8 hrs' },
  { value: 12, label: '12 hrs' },
];

interface BillSolarViewProps {
  city: PakistaniCity;
  onSaveCase: (artifact: AgentArtifact) => void;
  savedArtifactTitles: Set<string>;
  onAskAgent: (prompt: string) => void;
}

function getActiveBandLabel(units: number): string {
  if (units <= 100) return '1–100 units (Base Slab)';
  if (units <= 200) return '101–200 units (Protected Limit)';
  if (units <= 300) return '201–300 units (Unprotected Tier)';
  if (units <= 500) return '301–500 units (Mid-High Slab)';
  return '501+ units (Peak Slab)';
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
  const [billPresetIdx, setBillPresetIdx] = useState<number | ''>('');

  // Solar controls
  const [fans, setFans] = useState<number>(4);
  const [lights, setLights] = useState<number>(8);
  const [fridges, setFridges] = useState<number>(1);
  const [inverterAcs, setInverterAcs] = useState<number>(1);
  const [waterPump, setWaterPump] = useState<boolean>(false);
  const [backupHours, setBackupHours] = useState<number>(4);
  const [solarPresetIdx, setSolarPresetIdx] = useState<number | ''>('');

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

  const usageBands = [
    { label: '0-100', active: units > 0 },
    { label: '101-200', active: units > 100 },
    { label: '201-300', active: units > 200 },
    { label: '301-500', active: units > 300 },
    { label: '501+', active: units > 500 },
  ];

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain bg-[var(--bg-app)]">
      {/* Consistent Sub-Toolbar */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-[var(--surface)] rounded-full border border-[var(--border)] shadow-xs">
          <button
            type="button"
            onClick={() => setMode('bill')}
            className={`px-4 py-2 min-h-[40px] text-[13px] font-medium rounded-full transition-all duration-150 whitespace-nowrap ${
              mode === 'bill'
                ? 'bg-[var(--ink-1)] text-white shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
            }`}
          >
            Electricity Bill Slabs
          </button>
          <button
            type="button"
            onClick={() => setMode('solar')}
            className={`px-4 py-2 min-h-[40px] text-[13px] font-medium rounded-full transition-all duration-150 whitespace-nowrap ${
              mode === 'solar'
                ? 'bg-[var(--ink-1)] text-white shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--ink-1)]'
            }`}
          >
            Solar & UPS Sizing
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="bill-solar-preset"
            className="text-[12px] font-medium text-[var(--muted)] whitespace-nowrap"
          >
            Preset
          </label>
          {mode === 'bill' ? (
            <PillSelect
              id="bill-solar-preset"
              ariaLabel="Preset"
              value={billPresetIdx}
              placeholder="Load household scenario..."
              options={BILL_PRESETS.map((p, idx) => ({ value: idx, label: p.label }))}
              onChange={(idx) => {
                const preset = BILL_PRESETS[idx];
                if (!preset) return;
                setBillPresetIdx(idx);
                setUnits(preset.units);
                setIsProtected(preset.protectedFlag);
                setIsFiler(preset.filer);
              }}
              menuAlign="right"
              className="w-[220px] sm:w-[250px]"
            />
          ) : (
            <PillSelect
              id="bill-solar-preset"
              ariaLabel="Preset"
              value={solarPresetIdx}
              placeholder="Load home size..."
              options={SOLAR_PRESETS.map((p, idx) => ({ value: idx, label: p.label }))}
              onChange={(idx) => {
                const preset = SOLAR_PRESETS[idx];
                if (!preset) return;
                setSolarPresetIdx(idx);
                setFans(preset.fans);
                setLights(preset.lights);
                setFridges(preset.fridges);
                setInverterAcs(preset.acs);
                setWaterPump(preset.pump);
                setBackupHours(preset.hours);
              }}
              menuAlign="right"
              className="w-[220px] sm:w-[250px]"
            />
          )}
        </div>
      </div>

      <motion.div
        key={mode}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8"
      >
        <div>
          <div className="text-[12px] font-medium text-[var(--muted)]">
            {city} · Real-Time Slab & Backup Estimator
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.5rem)] font-medium tracking-[-0.03em] text-[var(--ink-1)] mt-1">
            {mode === 'bill' ? 'DISCO Electricity Slab Estimator' : 'Hybrid Solar & Battery Sizer'}
          </h1>
        </div>

        {mode === 'bill' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
            <div className="sahulat-card p-5 sm:p-6 space-y-6">
              <div>
                <label
                  htmlFor="disco-select"
                  className="block text-[13px] font-medium text-[var(--ink-1)] mb-2"
                >
                  Electricity Provider (DISCO)
                </label>
                <PillSelect
                  id="disco-select"
                  ariaLabel="Electricity Provider (DISCO)"
                  value={disco}
                  options={DISCOS.map((d) => ({ value: d, label: d }))}
                  onChange={(next) => setDisco(next)}
                />
              </div>

              <StepperInput
                id="units-range"
                label="Monthly Units Consumed"
                value={units}
                min={0}
                max={5000}
                step={5}
                unitSuffix="kWh"
                onChange={setUnits}
                chips={UNIT_CHIPS}
                usageBands={usageBands}
                activeBandLabel={getActiveBandLabel(units)}
              />

              <div className="space-y-3.5 pt-4 border-t border-[var(--border)]">
                <div className="text-[13px] font-medium text-[var(--ink-1)]">
                  Meter & Tax Options
                </div>

                {/* Custom Toggle Switch: Protected slab */}
                <label className="flex items-center justify-between gap-4 text-[13px] text-[var(--ink-2)] cursor-pointer py-1 min-h-[44px]">
                  <span>Protected slab (&le; 200 units for 6 months)</span>
                  <span className="sahulat-switch" data-checked={isProtected}>
                    <input
                      type="checkbox"
                      checked={isProtected}
                      onChange={(e) => setIsProtected(e.target.checked)}
                      className="sr-only"
                    />
                    <span className="sahulat-switch-knob" aria-hidden="true" />
                  </span>
                </label>

                {/* Custom Toggle Switch: Active FBR Tax Filer */}
                <label className="flex items-center justify-between gap-4 text-[13px] text-[var(--ink-2)] cursor-pointer py-1 min-h-[44px]">
                  <span>Active FBR Tax Filer</span>
                  <span className="sahulat-switch" data-checked={isFiler}>
                    <input
                      type="checkbox"
                      checked={isFiler}
                      onChange={(e) => setIsFiler(e.target.checked)}
                      className="sr-only"
                    />
                    <span className="sahulat-switch-knob" aria-hidden="true" />
                  </span>
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskAgent(
                    `My ${disco} meter is at ${units} units this month (${isFiler ? 'Filer' : 'Non-Filer'}). Analyze this bill, tell me exact practical ways to reduce units before billing closes, and draft a complaint if reading is inflated.`
                  )
                }
                className="btn-primary w-full px-5 py-2.5 text-[14px] font-medium"
              >
                Ask Agent for Reduction Plan
              </button>
            </div>

            <div className="lg:sticky lg:top-6">
              <ArtifactCard
                artifact={billResult}
                onSave={onSaveCase}
                isSaved={savedArtifactTitles.has(billResult.title)}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
            <div className="sahulat-card p-5 sm:p-6 space-y-6">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-[var(--muted)] mb-1.5">
                    Ceiling Fans
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={fans}
                    onChange={(e) => setFans(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 min-h-[48px] text-base sm:text-[15px] font-mono tabular-nums text-[var(--ink-1)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/60"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--muted)] mb-1.5">
                    LED Lights
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={lights}
                    onChange={(e) => setLights(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 min-h-[48px] text-base sm:text-[15px] font-mono tabular-nums text-[var(--ink-1)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/60"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--muted)] mb-1.5">
                    Fridges
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={fridges}
                    onChange={(e) => setFridges(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 min-h-[48px] text-base sm:text-[15px] font-mono tabular-nums text-[var(--ink-1)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/60"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[var(--muted)] mb-1.5">
                    1.5T Inverter ACs
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={inverterAcs}
                    onChange={(e) => setInverterAcs(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 min-h-[48px] text-base sm:text-[15px] font-mono tabular-nums text-[var(--ink-1)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/60"
                  />
                </div>
              </div>

              <StepperInput
                id="backup-hours"
                label="Load-Shedding Backup Hours"
                value={backupHours}
                min={1}
                max={14}
                step={1}
                unitSuffix="hrs"
                onChange={setBackupHours}
                chips={BACKUP_CHIPS}
              />

              {/* Custom Toggle Switch: Water Motor */}
              <label className="flex items-center justify-between gap-4 text-[13px] text-[var(--ink-2)] cursor-pointer pt-2 border-t border-[var(--border)] min-h-[48px]">
                <span>Include 1HP Water Motor on backup</span>
                <span className="sahulat-switch" data-checked={waterPump}>
                  <input
                    type="checkbox"
                    checked={waterPump}
                    onChange={(e) => setWaterPump(e.target.checked)}
                    className="sr-only"
                  />
                  <span className="sahulat-switch-knob" aria-hidden="true" />
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  onAskAgent(
                    `Compare tubular battery vs LiFePO4 lithium battery and recommend net-metering steps in ${city} for ${fans} fans, ${lights} lights, ${fridges} fridge, ${inverterAcs} inverter ACs, and ${backupHours} hours backup.`
                  )
                }
                className="btn-primary w-full px-5 py-2.5 text-[14px] font-medium"
              >
                Ask Agent for Vendor & Net-Metering Advice
              </button>
            </div>

            <div className="lg:sticky lg:top-6">
              <ArtifactCard
                artifact={solarResult}
                onSave={onSaveCase}
                isSaved={savedArtifactTitles.has(solarResult.title)}
              />
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
