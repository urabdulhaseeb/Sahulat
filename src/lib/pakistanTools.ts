import type {
  BudgetAllocationLine,
  CivicChecklistResult,
  DiscoProvider,
  ElectricityBillResult,
  HouseholdBudgetResult,
  PakistaniCity,
  SolarBackupResult,
} from '../types/sahulat.ts';

export const CITY_TO_DISCO: Record<PakistaniCity, DiscoProvider> = {
  Lahore: 'LESCO',
  Karachi: 'K-Electric',
  Islamabad: 'IESCO',
  Rawalpindi: 'IESCO',
  Faisalabad: 'FESCO',
  Multan: 'MEPCO',
  Peshawar: 'PESCO',
  Quetta: 'QESCO',
};

const CITY_SUN_HOURS: Record<string, number> = {
  Karachi: 5.5,
  Lahore: 5.1,
  Islamabad: 4.9,
  Rawalpindi: 4.9,
  Faisalabad: 5.3,
  Multan: 5.6,
  Peshawar: 5.0,
  Quetta: 5.9,
};

export function calculateElectricityBill(params: {
  units: number;
  disco?: string;
  isProtected?: boolean;
  isFiler?: boolean;
  includePeakTariffEstimate?: boolean;
}): ElectricityBillResult {
  const units = Math.max(0, Math.round(params.units));
  const disco = params.disco || 'LESCO';
  const isFiler = params.isFiler ?? true;
  // Protected category applies only up to 200 units (if <= 200 for 6 consecutive months)
  const isProtected = units <= 200 && (params.isProtected ?? true);

  const slabs: ElectricityBillResult['slabs'] = [];
  let baseEnergyCost = 0;

  if (units === 0) {
    slabs.push({ label: '0 Units', units: 0, ratePkr: 0, amountPkr: 0 });
  } else if (isProtected) {
    const s1 = Math.min(units, 100);
    if (s1 > 0) {
      const amt = s1 * 11.69;
      slabs.push({ label: '1 – 100 (Protected)', units: s1, ratePkr: 11.69, amountPkr: Math.round(amt) });
      baseEnergyCost += amt;
    }
    const s2 = Math.max(0, Math.min(units - 100, 100));
    if (s2 > 0) {
      const amt = s2 * 14.16;
      slabs.push({ label: '101 – 200 (Protected)', units: s2, ratePkr: 14.16, amountPkr: Math.round(amt) });
      baseEnergyCost += amt;
    }
  } else {
    const brackets: Array<{ limit: number; label: string; rate: number }> = [
      { limit: 100, label: '1 – 100 (Unprotected)', rate: 23.59 },
      { limit: 200, label: '101 – 200', rate: 30.07 },
      { limit: 300, label: '201 – 300', rate: 34.26 },
      { limit: 400, label: '301 – 400', rate: 39.15 },
      { limit: 500, label: '401 – 500', rate: 41.36 },
      { limit: 600, label: '501 – 600', rate: 42.78 },
      { limit: 700, label: '601 – 700', rate: 43.92 },
      { limit: Infinity, label: 'Above 700', rate: 48.84 },
    ];

    let remaining = units;
    let prevLimit = 0;
    for (const bracket of brackets) {
      if (remaining <= 0) break;
      const span = bracket.limit === Infinity ? remaining : bracket.limit - prevLimit;
      const slice = Math.min(remaining, span);
      const amt = slice * bracket.rate;
      slabs.push({
        label: bracket.label,
        units: slice,
        ratePkr: bracket.rate,
        amountPkr: Math.round(amt),
      });
      baseEnergyCost += amt;
      remaining -= slice;
      prevLimit = bracket.limit;
    }
  }

  const fcSurcharge = Math.round(units * 3.23);
  const fixedCharges = units > 300 ? (units > 700 ? 1000 : units > 500 ? 600 : 400) : 0;
  const electricityDuty = Math.round(baseEnergyCost * 0.015);
  const ptvFee = 35;
  const subtotalBeforeGst = baseEnergyCost + fcSurcharge + fixedCharges + electricityDuty;
  const gstAmount = Math.round(subtotalBeforeGst * 0.18);
  const preTaxTotal = subtotalBeforeGst + ptvFee + gstAmount;
  const incomeTax = !isFiler && preTaxTotal > 25000 ? Math.round(preTaxTotal * 0.075) : 0;
  const totalBillPkr = Math.round(preTaxTotal + incomeTax);
  const effectiveRatePerUnit = units > 0 ? Number((totalBillPkr / units).toFixed(2)) : 0;

  let thresholdAlert = 'Within steady consumption range.';
  let potentialSavingsPkr = 0;
  let potentialTargetUnits: number | null = null;

  if (units > 200 && units <= 235) {
    const protectedComparison = calculateElectricityBill({
      units: 200,
      disco,
      isProtected: true,
      isFiler,
    });
    potentialSavingsPkr = Math.max(0, totalBillPkr - protectedComparison.totalBillPkr);
    potentialTargetUnits = 200;
    thresholdAlert = `You crossed the 200-unit Protected boundary by ${units - 200} units. Dropping back to 200 units (for 6 consecutive cycles) saves ~PKR ${potentialSavingsPkr.toLocaleString()}.`;
  } else if (units >= 175 && units <= 200) {
    thresholdAlert = `Caution: Only ${200 - units} units left before crossing 200 units, which removes the Protected slab subsidy for 6 months.`;
  } else if (units > 300 && units <= 330) {
    const target300 = calculateElectricityBill({ units: 300, disco, isProtected: false, isFiler });
    potentialSavingsPkr = Math.max(0, totalBillPkr - target300.totalBillPkr);
    potentialTargetUnits = 300;
    thresholdAlert = `Only ${units - 300} units above the 300-unit bracket and fixed-charge threshold. Staying at 300 units saves ~PKR ${potentialSavingsPkr.toLocaleString()}.`;
  } else if (!isFiler && preTaxTotal > 25000) {
    thresholdAlert = `7.5% Income Tax (PKR ${incomeTax.toLocaleString()}) applied because monthly bill exceeds PKR 25,000 for a non-filer.`;
  }

  return {
    kind: 'bill_analysis',
    title: `${disco} Monthly Electricity Estimate (${units} kWh)`,
    disco,
    units,
    isProtected,
    isFiler,
    slabs,
    baseEnergyCost: Math.round(baseEnergyCost),
    fcSurcharge,
    fixedCharges,
    electricityDuty,
    ptvFee,
    gstAmount,
    incomeTax,
    totalBillPkr,
    effectiveRatePerUnit,
    thresholdAlert,
    potentialSavingsPkr,
    potentialTargetUnits,
    dailyUnitAllowance: Number((units / 30).toFixed(1)),
  };
}

export function calculateSolarBackup(params: {
  city?: string;
  fans?: number;
  lights?: number;
  fridges?: number;
  inverterAcs?: number;
  waterPump?: boolean;
  backupHours?: number;
}): SolarBackupResult {
  const city = params.city || 'Lahore';
  const fans = Math.max(0, params.fans ?? 4);
  const lights = Math.max(0, params.lights ?? 8);
  const fridges = Math.max(0, params.fridges ?? 1);
  const inverterAcs = Math.max(0, params.inverterAcs ?? 0);
  const waterPump = params.waterPump ?? false;
  const backupHours = Math.max(1, Math.min(16, params.backupHours ?? 4));

  // Typical Pakistani appliance wattages
  const fanWatts = fans * 65; // mix of AC/DC fans
  const lightWatts = lights * 12;
  const fridgeWatts = fridges * 180;
  const acWatts = inverterAcs * 1350; // 1.5 ton inverter AC running avg
  const pumpWatts = waterPump ? 750 : 0;

  const peakLoadWatts = fanWatts + lightWatts + fridgeWatts + acWatts + pumpWatts;
  // Daily energy estimate in kWh (fans 14h, lights 6h, fridge 12h duty cycle, AC 8h, pump 0.5h)
  const dailyLoadKwh = Number(
    (
      (fanWatts * 14 + lightWatts * 6 + fridgeWatts * 12 + acWatts * 8 + pumpWatts * 0.5) /
      1000
    ).toFixed(1)
  );

  // Recommended hybrid inverter size with 25% headroom
  const rawKw = (peakLoadWatts * 1.25) / 1000;
  let recommendedInverterKw = 3.2;
  if (rawKw > 8.5) recommendedInverterKw = 10;
  else if (rawKw > 5.5) recommendedInverterKw = 8;
  else if (rawKw > 3.5) recommendedInverterKw = 6;
  else if (rawKw > 2.2) recommendedInverterKw = 3.6;
  else recommendedInverterKw = 2.4;

  const sunHours = CITY_SUN_HOURS[city] ?? 5.2;
  const requiredSolarKw = (dailyLoadKwh * 1.2) / (sunHours * 0.82);
  const panelCount585W = Math.max(2, Math.ceil((requiredSolarKw * 1000) / 585));
  const solarCapacityKw = Number(((panelCount585W * 585) / 1000).toFixed(2));

  // Battery sizing for essential backup load (exclude water pump + keep 1 AC max if > 5kW)
  const backupDrawKw = Math.max(0.35, (fanWatts + lightWatts + fridgeWatts) / 1000);
  const neededKwhStorage = backupDrawKw * backupHours * 1.25;
  const batteryBankSpec =
    neededKwhStorage <= 2.8
      ? '2 × 180Ah Tubular Lead-Acid (24V)'
      : neededKwhStorage <= 5.2
        ? '1 × 48V 100Ah LiFePO4 Lithium Pack (5.1 kWh)'
        : '2 × 48V 100Ah LiFePO4 Lithium Packs (10.2 kWh)';

  // Realistic 2025/2026 Pakistan market cost estimate (panels + hybrid inverter + battery + structure/wiring)
  const panelCost = panelCount585W * 20500;
  const inverterCost =
    recommendedInverterKw <= 3.6 ? 145000 : recommendedInverterKw <= 6 ? 255000 : 385000;
  const batteryCost =
    neededKwhStorage <= 2.8 ? 110000 : neededKwhStorage <= 5.2 ? 265000 : 510000;
  const installationMisc = Math.round(panelCount585W * 12000 + 45000);
  const lowEstimate = Math.round((panelCost + inverterCost + batteryCost + installationMisc) * 0.92);
  const highEstimate = Math.round((panelCost + inverterCost + batteryCost + installationMisc) * 1.08);

  const monthlyGenerationKwh = Math.round(solarCapacityKw * sunHours * 30 * 0.8);
  const estimatedMonthlySavingsPkr = Math.round(monthlyGenerationKwh * 42);
  const midCost = (lowEstimate + highEstimate) / 2;
  const estimatedPaybackYears = Number((midCost / (estimatedMonthlySavingsPkr * 12)).toFixed(1));

  return {
    kind: 'solar_plan',
    title: `${solarCapacityKw} kW Hybrid Solar & Backup Plan (${city})`,
    city,
    peakLoadWatts,
    dailyLoadKwh,
    recommendedInverterKw,
    panelCount585W,
    solarCapacityKw,
    batteryBankSpec,
    estimatedCostRangePkr: `PKR ${(lowEstimate / 100000).toFixed(1)}L – ${(highEstimate / 100000).toFixed(1)}L`,
    monthlyGenerationKwh,
    estimatedMonthlySavingsPkr,
    estimatedPaybackYears,
    notes: [
      `Peak solar yield in ${city} averages ${sunHours} peak sun hours/day.`,
      `Switching ceiling fans to 30W–35W BLDC inverter fans cuts backup battery drain by ~45%.`,
      recommendedInverterKw >= 6
        ? 'Eligible for 3-phase net metering (Green Meter) application with your DISCO if roof space permits.'
        : 'Single-phase hybrid setup; configure inverter to prioritize solar + battery before grid draw during peak hours (6 PM – 10 PM).',
    ],
  };
}

export type CivicCategory =
  | 'nadra_cnic'
  | 'passport'
  | 'driving_license'
  | 'fbr_filer'
  | 'hec_attestation'
  | 'vehicle_challan';

export const CIVIC_WORKFLOWS: Record<
  CivicCategory,
  Omit<CivicChecklistResult, 'kind' | 'city'>
> = {
  nadra_cnic: {
    title: 'NADRA Smart CNIC Renewal / Modification',
    authority: 'NADRA (National Database & Registration Authority)',
    officialPortal: 'https://id.nadra.gov.pk',
    feeSummaryPkr: 'PKR 750 (Normal, 30 days) · PKR 1,500 (Urgent, 15 days) · PKR 2,500 (Executive, 7 days)',
    processingTime: '7 to 30 working days',
    requiredDocuments: [
      'Original expired or current CNIC (or FIR copy if lost)',
      'Copy of parent / sibling / spouse CNIC for family tree verification',
      'Proof of address or utility bill (only if changing permanent/present address)',
      'Biometric verification (thumbprint & live photo via Pak-ID app or Mega Center)',
    ],
    steps: [
      {
        id: 'nadra-1',
        stepNumber: 1,
        task: 'Choose Pak-ID App or NADRA Mega Center',
        detail: 'For straightforward renewals without address changes, apply online via the Pak-ID mobile app to skip physical queues.',
        completed: false,
      },
      {
        id: 'nadra-2',
        stepNumber: 2,
        task: 'Scan documents & capture biometrics',
        detail: 'Upload clear scans of old CNIC and capture fingerprints/photograph in bright daylight.',
        completed: false,
      },
      {
        id: 'nadra-3',
        stepNumber: 3,
        task: 'Pay fee via JazzCash, Easypaisa, or e-Sahulat',
        detail: 'Generate PSID tracking number and pay fee digitally; keep SMS confirmation.',
        completed: false,
      },
      {
        id: 'nadra-4',
        stepNumber: 4,
        task: 'Track status & collect Smart Card',
        detail: 'Track tracking ID via SMS to 8400 or Pak-ID portal; receive via TCS or center pickup.',
        completed: false,
      },
    ],
  },
  passport: {
    title: 'Pakistani E-Passport / Machine Readable Passport Renewal',
    authority: 'Directorate General of Immigration & Passports (DGIP)',
    officialPortal: 'https://onlinemrp.dgip.gov.pk',
    feeSummaryPkr: '5-Year 36-Page: PKR 4,500 (Normal) / PKR 7,500 (Urgent) · E-Passport starts ~PKR 9,000',
    processingTime: '5 working days (Urgent) · 15–21 working days (Normal)',
    requiredDocuments: [
      'Original valid CNIC / NICOP + 2 photocopies',
      'Original previous passport (for renewal) + photocopy of bio page',
      'Paid fee challan receipt (National Bank of Pakistan or Passport Fee Asaan app)',
      'NOC from department (only for government/armed forces employees)',
    ],
    steps: [
      {
        id: 'pass-1',
        stepNumber: 1,
        task: 'Generate & pay challan via Passport Fee Asaan app',
        detail: 'Generate PSID in the official Passport Fee Asaan app and pay via 1Link banking app, Easypaisa, or JazzCash.',
        completed: false,
      },
      {
        id: 'pass-2',
        stepNumber: 2,
        task: 'Book or visit Regional Passport Office (RPO) / Executive Center',
        detail: 'Arrive before 9:00 AM with original CNIC, old passport, and digital fee receipt.',
        completed: false,
      },
      {
        id: 'pass-3',
        stepNumber: 3,
        task: 'Complete biometric token, photo & data verification',
        detail: 'Double-check spelling of your name, father name, and CNIC digits on the preview screen before signing.',
        completed: false,
      },
      {
        id: 'pass-4',
        stepNumber: 4,
        task: 'Verify SMS 9988 dispatch & collect passport',
        detail: 'Wait for confirmation SMS from 9988, then collect in person with the original token slip.',
        completed: false,
      },
    ],
  },
  driving_license: {
    title: 'Driving License (Learner, New, or Renewal)',
    authority: 'DLIMS Punjab / Sindh DLS / Islamabad Traffic Police (ITP)',
    officialPortal: 'https://dlims.punjab.gov.pk',
    feeSummaryPkr: 'Learner: PKR 500–1,000 · Regular Car/Bike License: ~PKR 1,800–2,500/year validity',
    processingTime: 'Learner: Same day · Regular Card: 7–14 days after driving test',
    requiredDocuments: [
      'Original CNIC + 2 photocopies',
      'Medical Fitness Certificate (required for applicants aged 50+ or PSV)',
      'Valid Learner Permit (held for minimum 42 days before regular test)',
      '2 passport-size photographs (if applying at physical Khidmat Markaz)',
    ],
    steps: [
      {
        id: 'dl-1',
        stepNumber: 1,
        task: 'Apply for Learner Permit online or at Khidmat Markaz',
        detail: 'In Punjab, register directly on dlims.punjab.gov.pk; pay PSID via e-Pay Punjab.',
        completed: false,
      },
      {
        id: 'dl-2',
        stepNumber: 2,
        task: 'Complete 42-day learner period & practice road signs',
        detail: 'Use the 42-day window to review traffic signs and parallel/L-reverse parking rules.',
        completed: false,
      },
      {
        id: 'dl-3',
        stepNumber: 3,
        task: 'Appear for computerized sign test & practical driving test',
        detail: 'Bring your own insured vehicle (or test center vehicle where available) with original registration.',
        completed: false,
      },
      {
        id: 'dl-4',
        stepNumber: 4,
        task: 'Download e-License & await physical card',
        detail: 'Download the QR-verified e-License immediately upon passing; physical card arrives via courier.',
        completed: false,
      },
    ],
  },
  fbr_filer: {
    title: 'Become an Active Tax Filer (FBR IRIS & ATL)',
    authority: 'Federal Board of Revenue (FBR)',
    officialPortal: 'https://iris.fbr.gov.pk',
    feeSummaryPkr: 'Registration: Free · ATL Surcharge (if filing after deadline): PKR 1,000 (Individuals)',
    processingTime: 'NTN Registration: Instant · ATL status updates weekly (Monday)',
    requiredDocuments: [
      'Active Pakistani mobile SIM registered on your own CNIC',
      'Active email address & IBAN of personal bank account',
      'Annual Salary Certificate / Tax Deduction Certificate from employer (or bank statement)',
      'List of assets (property, vehicle registration, cash/bank balance as of June 30)',
    ],
    steps: [
      {
        id: 'fbr-1',
        stepNumber: 1,
        task: 'Register on FBR IRIS e-Registration',
        detail: 'Enter CNIC, registered mobile number, and email to receive SMS & email verification codes.',
        completed: false,
      },
      {
        id: 'fbr-2',
        stepNumber: 2,
        task: 'File Income Tax Return (Form 114(1)) & Wealth Statement (Form 116)',
        detail: 'Enter salary/business income, already deducted withholding tax (mobile/bank/utility), and reconcile net assets.',
        completed: false,
      },
      {
        id: 'fbr-3',
        stepNumber: 3,
        task: 'Pay ATL surcharge challan if filing late',
        detail: 'Generate PSID for PKR 1,000 ATL surcharge via IRIS e-Payment and pay through your bank app.',
        completed: false,
      },
      {
        id: 'fbr-4',
        stepNumber: 4,
        task: 'Verify Active Taxpayer status via SMS 9966',
        detail: 'Send "ATL <space> 13-digit CNIC" to 9966 to confirm Active status and cut bank/property/vehicle taxes in half.',
        completed: false,
      },
    ],
  },
  hec_attestation: {
    title: 'HEC Degree & Transcript Attestation',
    authority: 'Higher Education Commission (HEC)',
    officialPortal: 'https://eservices.hec.gov.pk',
    feeSummaryPkr: 'PKR 1,000 per original document · PKR 700 per photocopy · Urgent/Walk-in extra charges apply',
    processingTime: '5–10 working days (Courier/TCS) · Same day (Urgent slot)',
    requiredDocuments: [
      'Original Matric, Intermediate (IBCC verified if required), and University Degrees + Transcripts',
      'CNIC copy',
      'Printed HEC application form & paid fee challan',
    ],
    steps: [
      {
        id: 'hec-1',
        stepNumber: 1,
        task: 'Create profile & upload degree scans on eServices portal',
        detail: 'Ensure university name, registration number, and passing year exactly match your original transcript.',
        completed: false,
      },
      {
        id: 'hec-2',
        stepNumber: 2,
        task: 'Wait for online scrutiny approval',
        detail: 'HEC reviews uploaded scans (typically 2–4 working days) before unlocking appointment/courier dispatch.',
        completed: false,
      },
      {
        id: 'hec-3',
        stepNumber: 3,
        task: 'Pay fee & submit via designated TCS Express Center or urgent visit',
        detail: 'Use authorized HEC-TCS courier service or book urgent regional center slot in Islamabad/Lahore/Karachi/Peshawar/Quetta.',
        completed: false,
      },
    ],
  },
  vehicle_challan: {
    title: 'Vehicle Token Tax & E-Challan Verification',
    authority: 'Provincial Excise & Taxation / Safe City Authority',
    officialPortal: 'https://echallan.psca.gop.pk',
    feeSummaryPkr: 'Varies by engine CC (660cc–1000cc lifetime/annual) & violation type (PKR 500–5,000)',
    processingTime: 'Instant digital payment via e-Pay / 1Link',
    requiredDocuments: [
      'Vehicle Registration Number & Chassis/Owner CNIC',
      'Smart Card or Registration Book copy',
    ],
    steps: [
      {
        id: 'veh-1',
        stepNumber: 1,
        task: 'Check pending E-Challans using plate & CNIC',
        detail: 'Visit Safe City e-Challan portal (Lahore/Islamabad/Karachi) to view photo evidence and PSID.',
        completed: false,
      },
      {
        id: 'veh-2',
        stepNumber: 2,
        task: 'Verify Excise token tax status via e-Pay Punjab / Sindh Excise',
        detail: 'Confirm tax is cleared up to current June 30 fiscal cycle to avoid roadside penalties.',
        completed: false,
      },
      {
        id: 'veh-3',
        stepNumber: 3,
        task: 'Pay via 1Bill / Bank App & save digital receipt',
        detail: 'Pay using the 17-digit PSID under 1Bill / Government Payments and keep a screenshot in your phone.',
        completed: false,
      },
    ],
  },
};

export function generateCivicChecklist(params: {
  workflow: CivicCategory;
  city?: string;
}): CivicChecklistResult {
  const base = CIVIC_WORKFLOWS[params.workflow] ?? CIVIC_WORKFLOWS.nadra_cnic;
  return {
    kind: 'civic_checklist',
    city: params.city || 'Lahore',
    ...base,
    steps: base.steps.map((s) => ({ ...s })),
  };
}

export function calculateHouseholdBudget(params: {
  monthlyIncomePkr: number;
  city?: string;
  householdSize?: number;
  rentPkr?: number;
  utilitiesPkr?: number;
  committeeBcPkr?: number;
}): HouseholdBudgetResult {
  const income = Math.max(10000, Math.round(params.monthlyIncomePkr));
  const city = params.city || 'Lahore';
  const householdSize = Math.max(1, Math.round(params.householdSize ?? 4));
  const rentPkr = Math.max(0, Math.round(params.rentPkr ?? Math.round(income * 0.25)));
  const utilitiesPkr = Math.max(0, Math.round(params.utilitiesPkr ?? Math.round(income * 0.14)));
  const committeeBcPkr = Math.max(0, Math.round(params.committeeBcPkr ?? Math.round(income * 0.1)));

  const rashanPkr = Math.round(Math.min(income * 0.28, 12000 + householdSize * 7500));
  const transportFuelPkr = Math.round(income * 0.1);
  const educationHealthPkr = Math.round(income * 0.08);
  const emergencyBufferPkr = Math.max(
    0,
    income - (rentPkr + utilitiesPkr + committeeBcPkr + rashanPkr + transportFuelPkr + educationHealthPkr)
  );

  const allocations: BudgetAllocationLine[] = [
    {
      category: 'Housing / Rent & Maintenance',
      amountPkr: rentPkr,
      sharePercent: Number(((rentPkr / income) * 100).toFixed(1)),
      note: rentPkr === 0 ? 'Owned home (maintenance reserve recommended)' : `Standard urban rent share in ${city}`,
    },
    {
      category: 'Rashan & Kitchen Groceries',
      amountPkr: rashanPkr,
      sharePercent: Number(((rashanPkr / income) * 100).toFixed(1)),
      note: `Atta, cooking oil, daal, milk, tea & fresh produce for ${householdSize} people`,
    },
    {
      category: 'Bijli, Gas, Water & Internet',
      amountPkr: utilitiesPkr,
      sharePercent: Number(((utilitiesPkr / income) * 100).toFixed(1)),
      note: 'Includes DISCO bill, gas, and fiber/4G data package',
    },
    {
      category: 'Transport & Fuel / Commute',
      amountPkr: transportFuelPkr,
      sharePercent: Number(((transportFuelPkr / income) * 100).toFixed(1)),
      note: 'Bike/car petrol, Metrobus/Speedo, or ride-hailing commute',
    },
    {
      category: 'School, Medical & Family',
      amountPkr: educationHealthPkr,
      sharePercent: Number(((educationHealthPkr / income) * 100).toFixed(1)),
      note: 'Fees, stationery, routine pharmacy & clinic visits',
    },
    {
      category: 'Committee (BC) / Savings',
      amountPkr: committeeBcPkr,
      sharePercent: Number(((committeeBcPkr / income) * 100).toFixed(1)),
      note: 'Dedicated monthly saving or trusted BC contribution',
    },
  ];

  const totalPlannedPkr = allocations.reduce((sum, item) => sum + item.amountPkr, 0);
  const surplusOrDeficitPkr = income - totalPlannedPkr;

  if (emergencyBufferPkr > 0) {
    allocations.push({
      category: 'Unallocated Emergency Cushion',
      amountPkr: emergencyBufferPkr,
      sharePercent: Number(((emergencyBufferPkr / income) * 100).toFixed(1)),
      note: 'Keep liquid in bank / Sadapay / Nayapay savings pocket',
    });
  }

  const recommendations: string[] = [];
  if (surplusOrDeficitPkr < 0) {
    recommendations.push(
      `Your core expenses exceed monthly income by PKR ${Math.abs(surplusOrDeficitPkr).toLocaleString()}. Trim Committee (BC) temporarily or target a 200-unit DISCO slab cap.`
    );
  } else {
    recommendations.push(
      `You retain PKR ${surplusOrDeficitPkr.toLocaleString()}/month as an unallocated cushion. Route half into an emergency medical fund.`
    );
  }
  recommendations.push(
    'Buy dry rashan (20kg atta, daal, rice, tea) monthly from Utility Stores / wholesale mandi to cut grocery inflation by 10–15%.'
  );
  recommendations.push(
    'Check your DISCO meter reading on the 15th of every month so you never accidentally cross the 200-unit or 300-unit tariff cliff.'
  );

  return {
    kind: 'budget_plan',
    title: `Monthly PKR Household Plan (${city})`,
    city,
    householdSize,
    monthlyIncomePkr: income,
    totalPlannedPkr,
    surplusOrDeficitPkr,
    allocations,
    recommendations,
  };
}
