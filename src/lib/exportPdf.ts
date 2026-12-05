import { jsPDF } from 'jspdf';
import type { AgentArtifact } from '../types/sahulat';

function slugifyFilename(title: string): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `sahulat-${clean || 'document'}.pdf`;
}

function sanitizeAscii(text: string): string {
  return text
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00b7/g, '|')
    .replace(/\u00d7/g, 'x')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

function hasUrduScript(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function getKindLabel(artifact: AgentArtifact): string {
  switch (artifact.kind) {
    case 'bill_analysis':
      return 'Electricity Slab Audit';
    case 'solar_plan':
      return 'Hybrid Solar & Backup Plan';
    case 'civic_checklist':
      return 'Pakistani Civic Workflow Checklist';
    case 'formal_letter':
      return 'Formal Correspondence';
    case 'budget_plan':
      return 'Monthly Household PKR Budget';
  }
}

export function exportArtifactToPdf(artifact: AgentArtifact): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const drawHairline = () => {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const writeWrapped = (
    text: string,
    opts?: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gapAfter?: number }
  ) => {
    const size = opts?.size ?? 10;
    const indent = opts?.indent ?? 0;
    const color = opts?.color ?? [51, 65, 85];
    const lineHeight = size * 1.45;
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(sanitizeAscii(text), maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
    if (opts?.gapAfter) {
      y += opts.gapAfter;
    }
  };

  // Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 61, 46);
  doc.text('SAHULAT', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const dateLabel = `Exported ${new Date().toLocaleDateString('en-PK')}`;
  doc.text(dateLabel, pageWidth - margin, y, { align: 'right' });
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(getKindLabel(artifact), margin, y);
  y += 16;

  writeWrapped(artifact.title, {
    size: 16,
    bold: true,
    color: [15, 23, 42],
    gapAfter: 6,
  });
  drawHairline();

  if (artifact.kind === 'bill_analysis') {
    // Summary strip
    ensureSpace(44);
    const colW = maxWidth / 3;
    const metrics = [
      ['Estimated Total', `PKR ${artifact.totalBillPkr.toLocaleString()}`],
      ['Effective Rate', `PKR ${artifact.effectiveRatePerUnit}/kWh`],
      ['Daily Target', `${artifact.dailyUnitAllowance} kWh/day`],
    ];
    metrics.forEach(([label, val], idx) => {
      const x = margin + idx * colW;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(label, x, y);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(val, x, y + 15);
    });
    y += 36;

    writeWrapped(
      `${artifact.disco} | ${artifact.units} kWh | ${
        artifact.isProtected ? 'Protected Category' : 'Unprotected Category'
      } | ${artifact.isFiler ? 'Tax Filer' : 'Non-Filer'}`,
      { size: 9.5, bold: true, color: [15, 23, 42], gapAfter: 3 }
    );
    writeWrapped(artifact.thresholdAlert, { size: 9.5, color: [71, 85, 105], gapAfter: 10 });

    drawHairline();
    writeWrapped('Slab & Tax Breakdown', { size: 11, bold: true, color: [15, 23, 42], gapAfter: 6 });

    // Table Header
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Component', margin, y);
    doc.text('Units', margin + maxWidth * 0.62, y, { align: 'right' });
    doc.text('Rate', margin + maxWidth * 0.78, y, { align: 'right' });
    doc.text('PKR', pageWidth - margin, y, { align: 'right' });
    y += 8;
    drawHairline();

    const rows: Array<[string, string, string, string]> = artifact.slabs.map((s) => [
      s.label,
      String(s.units),
      s.ratePkr.toFixed(2),
      s.amountPkr.toLocaleString(),
    ]);
    rows.push([
      'FC Surcharge (PKR 3.23/kWh)',
      String(artifact.units),
      '3.23',
      artifact.fcSurcharge.toLocaleString(),
    ]);
    if (artifact.fixedCharges > 0) {
      rows.push(['Fixed Meter Charges', '-', '-', artifact.fixedCharges.toLocaleString()]);
    }
    rows.push([
      'GST (18%) + Duty + PTV Fee',
      '-',
      '-',
      (artifact.gstAmount + artifact.electricityDuty + artifact.ptvFee).toLocaleString(),
    ]);
    if (artifact.incomeTax > 0) {
      rows.push([
        'Non-Filer Withholding Tax (7.5%)',
        '-',
        '-',
        artifact.incomeTax.toLocaleString(),
      ]);
    }

    for (const [comp, u, r, pkr] of rows) {
      ensureSpace(18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(sanitizeAscii(comp), margin, y);
      doc.text(u, margin + maxWidth * 0.62, y, { align: 'right' });
      doc.text(r, margin + maxWidth * 0.78, y, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(pkr, pageWidth - margin, y, { align: 'right' });
      y += 17;
    }

    y += 4;
    drawHairline();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 61, 46);
    doc.text('Total Estimated Bill', margin, y);
    doc.text(`PKR ${artifact.totalBillPkr.toLocaleString()}`, pageWidth - margin, y, {
      align: 'right',
    });
  } else if (artifact.kind === 'civic_checklist') {
    writeWrapped(`City: ${artifact.city}`, { size: 9.5, color: [71, 85, 105], gapAfter: 2 });
    writeWrapped(`Authority: ${artifact.authority}`, {
      size: 9.5,
      color: [51, 65, 85],
      gapAfter: 2,
    });
    writeWrapped(`Official Fees: ${artifact.feeSummaryPkr}`, {
      size: 9.5,
      color: [51, 65, 85],
      gapAfter: 2,
    });
    writeWrapped(`Processing Time: ${artifact.processingTime}`, {
      size: 9.5,
      color: [51, 65, 85],
      gapAfter: 2,
    });
    writeWrapped(`Official Portal: ${artifact.officialPortal}`, {
      size: 9.5,
      bold: true,
      color: [15, 61, 46],
      gapAfter: 10,
    });

    drawHairline();
    writeWrapped('Required Documents', { size: 11, bold: true, color: [15, 23, 42], gapAfter: 4 });
    for (const item of artifact.requiredDocuments) {
      writeWrapped(`- ${item}`, { size: 9.5, indent: 6, gapAfter: 2 });
    }

    y += 8;
    drawHairline();
    const doneCount = artifact.steps.filter((s) => s.completed).length;
    writeWrapped(`Action Checklist (${doneCount}/${artifact.steps.length} completed)`, {
      size: 11,
      bold: true,
      color: [15, 23, 42],
      gapAfter: 6,
    });

    for (const step of artifact.steps) {
      const box = step.completed ? '[x]' : '[ ]';
      writeWrapped(`${box} ${step.stepNumber}. ${step.task}`, {
        size: 10,
        bold: true,
        color: [15, 23, 42],
        gapAfter: 1,
      });
      writeWrapped(step.detail, {
        size: 9,
        color: [71, 85, 105],
        indent: 18,
        gapAfter: 6,
      });
    }
  } else if (artifact.kind === 'solar_plan') {
    writeWrapped(`Location: ${artifact.city}`, { size: 9.5, color: [71, 85, 105], gapAfter: 6 });
    writeWrapped(
      `Recommended Inverter: ${artifact.recommendedInverterKw} kW Hybrid | Solar Array: ${artifact.panelCount585W} x 585W (${artifact.solarCapacityKw} kW)`,
      { size: 10, bold: true, color: [15, 23, 42], gapAfter: 4 }
    );
    writeWrapped(`Battery Bank: ${artifact.batteryBankSpec}`, { size: 9.5, gapAfter: 4 });
    writeWrapped(
      `Estimated Cost: ${artifact.estimatedCostRangePkr} | Monthly Savings: ~PKR ${artifact.estimatedMonthlySavingsPkr.toLocaleString()} (${artifact.monthlyGenerationKwh} kWh/mo) | Payback: ${artifact.estimatedPaybackYears} yrs`,
      { size: 9.5, bold: true, color: [15, 61, 46], gapAfter: 10 }
    );
    drawHairline();
    writeWrapped('System Notes', { size: 11, bold: true, color: [15, 23, 42], gapAfter: 4 });
    for (const note of artifact.notes) {
      writeWrapped(`- ${note}`, { size: 9.5, indent: 6, gapAfter: 3 });
    }
  } else if (artifact.kind === 'formal_letter') {
    writeWrapped(`To: ${artifact.recipient}`, { size: 9.5, gapAfter: 2 });
    writeWrapped(`Department: ${artifact.department}`, { size: 9.5, gapAfter: 2 });
    writeWrapped(`Subject: ${artifact.subject}`, { size: 10, bold: true, color: [15, 23, 42], gapAfter: 2 });
    writeWrapped(`Submission Channel: ${artifact.submissionChannel}`, { size: 9.5, gapAfter: 10 });
    drawHairline();

    if (artifact.language === 'Urdu' || hasUrduScript(artifact.body)) {
      // Render RTL Urdu script onto canvas so Urdu glyphs appear cleanly
      const canvas = document.createElement('canvas');
      canvas.width = 1040;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const fontSize = 26;
        const lineHeight = 44;
        ctx.font = `${fontSize}px "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", Arial, sans-serif`;
        const paragraphs = artifact.body.split('\n');
        const wrappedLines: string[] = [];
        const usableW = canvas.width - 40;
        for (const para of paragraphs) {
          if (!para.trim()) {
            wrappedLines.push('');
            continue;
          }
          const words = para.split(' ');
          let line = '';
          for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;
            if (ctx.measureText(candidate).width > usableW) {
              wrappedLines.push(line);
              line = word;
            } else {
              line = candidate;
            }
          }
          if (line) wrappedLines.push(line);
        }
        canvas.height = Math.max(200, wrappedLines.length * lineHeight + 40);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#0F172A';
        ctx.font = `${fontSize}px "Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", Arial, sans-serif`;
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        let cy = 44;
        for (const l of wrappedLines) {
          if (l) ctx.fillText(l, canvas.width - 20, cy);
          cy += lineHeight;
        }
        const imgData = canvas.toDataURL('image/png');
        const imgHeight = (canvas.height / canvas.width) * maxWidth;
        ensureSpace(Math.min(imgHeight, pageHeight - margin * 2));
        doc.addImage(imgData, 'PNG', margin, y, maxWidth, imgHeight);
      }
    } else {
      for (const para of artifact.body.split('\n')) {
        if (!para.trim()) {
          y += 8;
          continue;
        }
        writeWrapped(para, { size: 10, color: [30, 41, 59], gapAfter: 3 });
      }
    }
  } else if (artifact.kind === 'budget_plan') {
    writeWrapped(
      `City: ${artifact.city} | Household Size: ${artifact.householdSize} | Monthly Income: PKR ${artifact.monthlyIncomePkr.toLocaleString()} | Planned Outflow: PKR ${artifact.totalPlannedPkr.toLocaleString()}`,
      { size: 9.5, bold: true, color: [15, 23, 42], gapAfter: 8 }
    );
    drawHairline();
    for (const line of artifact.allocations) {
      ensureSpace(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizeAscii(line.category), margin, y);
      doc.text(
        `PKR ${line.amountPkr.toLocaleString()} (${line.sharePercent}%)`,
        pageWidth - margin,
        y,
        { align: 'right' }
      );
      y += 13;
      writeWrapped(line.note, { size: 8.5, color: [100, 116, 139], gapAfter: 5 });
    }
    y += 4;
    drawHairline();
    writeWrapped('Recommendations', { size: 11, bold: true, color: [15, 23, 42], gapAfter: 4 });
    for (const rec of artifact.recommendations) {
      writeWrapped(`- ${rec}`, { size: 9.5, indent: 6, gapAfter: 3 });
    }
  }

  doc.save(slugifyFilename(artifact.title));
}
