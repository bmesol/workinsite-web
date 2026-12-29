import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  SupplierPurchaseReportItem,
  SupplierBillItem,
  SupplierSiteInfo,
} from '../DTOs/SupplierPurchaseReportProps';
import { formatINR } from '@/shared/utils/formatters';
import {
  THIN_BORDER,
  styleHeaderRow,
  styleDataRow,
  addReportHeader,
  loadFontBinaryStr,
} from './reportExportHelpers';

type DateRange = { from: string; to: string };

// ─────────────────────────────────────────────────────────────────────────────
// EXCEL EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

export async function exportSuppliersToExcel(
  suppliers: SupplierPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Supplier_Purchase_Report',
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const sheet = workbook.addWorksheet('Suppliers');
  sheet.columns = [
    { width: 8 }, { width: 32 }, { width: 12 }, { width: 12 }, { width: 20 },
  ];
  const hdrRowNum = addReportHeader(sheet, 'Supplier-wise Purchase Report', 5, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['S.No', 'Supplier', 'Bills', 'Sites', 'Total Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  suppliers.forEach((s, i) => {
    const row = sheet.addRow([i + 1, s.supplierName, s.billsCount, s.sitesCount, Number(s.totalAmount)]);
    styleDataRow(row);
    row.getCell(5).numFmt = '₹#,##0.00';
  });

  const grandTotalRow = sheet.addRow([
    '', 'Grand Total',
    suppliers.reduce((sum, s) => sum + s.billsCount, 0),
    '',
    suppliers.reduce((sum, s) => sum + Number(s.totalAmount), 0),
  ]);
  grandTotalRow.height = 20;
  grandTotalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 5) cell.numFmt = '₹#,##0.00';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

export async function exportBillsToExcel(
  supplier: SupplierPurchaseReportItem,
  bills: SupplierBillItem[],
  dateRange?: DateRange,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_Bills`;

  const sheet = workbook.addWorksheet('Bills');
  sheet.columns = [
    { width: 20 }, { width: 16 }, { width: 30 }, { width: 12 }, { width: 20 },
  ];
  const hdrRowNum = addReportHeader(sheet, `${supplier.supplierName} – Bills`, 5, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['Bill No', 'Date', 'Site', 'Items', 'Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  bills.forEach((b) => {
    const billVal = String(b.billNumber);
    const row = sheet.addRow([billVal, b.date, b.site.name, b.purchaseMaterials.length, Number(b.totalAmount)]);
    styleDataRow(row);
    row.getCell(1).value = { formula: `"${billVal.replace(/"/g, '""')}"`, result: billVal };
    row.getCell(5).numFmt = '₹#,##0.00';
  });

  const grandTotalRow = sheet.addRow([
    'Total', '',
    '',
    bills.reduce((sum, b) => sum + b.purchaseMaterials.length, 0),
    bills.reduce((sum, b) => sum + Number(b.totalAmount), 0),
  ]);
  grandTotalRow.height = 20;
  grandTotalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 5) cell.numFmt = '₹#,##0.00';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

export async function exportMaterialsToExcel(
  supplier: SupplierPurchaseReportItem,
  bill: SupplierBillItem,
  dateRange?: DateRange,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const fileName = `Bill_${String(bill.billNumber).replace(/\s+/g, '_')}_Materials`;

  const sheet = workbook.addWorksheet('Materials');
  sheet.columns = [
    { width: 8 }, { width: 36 }, { width: 14 }, { width: 14 }, { width: 20 },
  ];
  const hdrRowNum = addReportHeader(
    sheet,
    `Bill ${bill.billNumber} – ${supplier.supplierName}`,
    5, generatedAt, dateRange,
  );
  styleHeaderRow(sheet.addRow(['S.No', 'Material', 'Qty', 'Unit', 'Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  bill.purchaseMaterials.forEach((m, i) => {
    const row = sheet.addRow([
      i + 1, m.material.name,
      Number(m.quantity), m.material.unit.name, Number(m.totalAmount),
    ]);
    styleDataRow(row);
    row.getCell(5).numFmt = '₹#,##0.00';
  });

  const grandTotalRow = sheet.addRow(['', 'Grand Total', '', '', Number(bill.totalAmount)]);
  grandTotalRow.height = 20;
  grandTotalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 5) cell.numFmt = '₹#,##0.00';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

function triggerDownload(buffer: ExcelJS.Buffer, fileName: string): void {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

async function setupPDF(title: string, dateRange?: DateRange): Promise<{
  doc: jsPDF;
  fontName: string;
  fontOk: boolean;
  money: (v: number | string) => string;
  pageW: number;
  margin: number;
  drawPageNumber: () => void;
  curY: number;
}> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let fontName = 'helvetica';
  let fontOk = false;

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const base: string = (import.meta as any).env?.BASE_URL ?? '/';
    const [regularStr, boldStr] = await Promise.all([
      loadFontBinaryStr(`${base}fonts/NotoSans-Regular.ttf`),
      loadFontBinaryStr(`${base}fonts/NotoSans-Bold.ttf`),
    ]);
    doc.addFileToVFS('NotoSans-Regular.ttf', regularStr);
    doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal', undefined, 'Identity-H');
    doc.addFileToVFS('NotoSans-Bold.ttf', boldStr);
    doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold', undefined, 'Identity-H');
    fontName = 'NotoSans';
    fontOk = true;
  } catch {
    // fall back to Helvetica
  }
  doc.setFont(fontName, 'normal');

  const money = (v: number | string) =>
    fontOk ? formatINR(v) : formatINR(v).replace(/₹\s*/g, 'Rs. ');

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;

  const drawPageNumber = () => {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, pageW / 2, pageH - 6, { align: 'center' });
  };

  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  doc.setFont(fontName, 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${generatedAt}`, pageW - margin, 8, { align: 'right' });

  doc.setFont(fontName, 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(title, pageW / 2, 18, { align: 'center' });

  let curY = 26;
  if (dateRange?.from && dateRange?.to) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Period: ${dateRange.from} – ${dateRange.to}`, pageW / 2, 26, { align: 'center' });
    curY = 34;
  }

  return { doc, fontName, fontOk, money, pageW, margin, drawPageNumber, curY };
}

const TABLE_STYLES = {
  fontSize: 8,
  cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
  lineColor: [203, 213, 225] as [number, number, number],
  lineWidth: 0.25,
  valign: 'middle' as const,
  textColor: [30, 41, 59] as [number, number, number],
};

const HEAD_STYLES = {
  fillColor: [37, 99, 235] as [number, number, number],
  textColor: [255, 255, 255] as [number, number, number],
  fontStyle: 'bold' as const,
  fontSize: 8.5,
  halign: 'center' as const,
};

export async function exportSuppliersToPDF(
  suppliers: SupplierPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Supplier_Purchase_Report',
): Promise<void> {
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(
    'Supplier-wise Purchase Report', dateRange,
  );

  const grandTotal = suppliers.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const totalBills = suppliers.reduce((sum, s) => sum + s.billsCount, 0);

  autoTable(doc, {
    startY: curY,
    head: [['S.No', 'Supplier', 'Bills', 'Sites', 'Total Amount']],
    body: [
      ...suppliers.map((s, i) => [i + 1, s.supplierName, s.billsCount, s.sitesCount, money(s.totalAmount)]),
      ['', 'Grand Total', totalBills, '', money(grandTotal)],
    ],
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 40 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === suppliers.length) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}

export async function exportBillsToPDF(
  supplier: SupplierPurchaseReportItem,
  bills: SupplierBillItem[],
  dateRange?: DateRange,
): Promise<void> {
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_Bills`;
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(
    `${supplier.supplierName} – Bills`, dateRange,
  );

  autoTable(doc, {
    startY: curY,
    head: [['Bill No', 'Date', 'Site', 'Items', 'Amount']],
    body: [
      ...bills.map((b) => [
        b.billNumber, b.date, b.site.name, b.purchaseMaterials.length, money(b.totalAmount),
      ]),
      ['Total', '', '', bills.reduce((sum, b) => sum + b.purchaseMaterials.length, 0), money(bills.reduce((sum, b) => sum + Number(b.totalAmount), 0))],
    ],
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'left', cellWidth: 32 },
      1: { halign: 'left', cellWidth: 24 },
      2: { halign: 'left', cellWidth: 'auto' },
      3: { halign: 'right', cellWidth: 16 },
      4: { halign: 'right', cellWidth: 40 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === bills.length) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}

export async function exportMaterialsToPDF(
  supplier: SupplierPurchaseReportItem,
  bill: SupplierBillItem,
  dateRange?: DateRange,
): Promise<void> {
  const fileName = `Bill_${String(bill.billNumber).replace(/\s+/g, '_')}_Materials`;
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(
    `Bill ${bill.billNumber} – ${supplier.supplierName}`, dateRange,
  );

  autoTable(doc, {
    startY: curY,
    head: [['S.No', 'Material', 'Qty', 'Unit', 'Amount']],
    body: [
      ...bill.purchaseMaterials.map((m, i) => [
        i + 1, m.material.name,
        Number(m.quantity).toLocaleString('en-IN'),
        m.material.unit.name,
        money(m.totalAmount),
      ]),
      ['', 'Grand Total', '', '', money(bill.totalAmount)],
    ],
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'left', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 40 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === bill.purchaseMaterials.length) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}

function resolveSiteName(s: SupplierSiteInfo): string {
  return s.name ?? s.siteName ?? 'Unknown Site';
}

export async function exportSupplierSiteMaterialsToExcel(
  supplier: SupplierPurchaseReportItem,
  site: SupplierSiteInfo | null,
  dateRange?: DateRange,
): Promise<void> {
  const siteName = site ? resolveSiteName(site) : supplier.supplierName;
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_${siteName.replace(/\s+/g, '_')}_Materials`;

  const sheet = workbook.addWorksheet('Materials');
  sheet.columns = [
    { width: 8 }, { width: 16 }, { width: 16 }, { width: 32 }, { width: 12 }, { width: 14 }, { width: 20 },
  ];
  const title = `${supplier.supplierName} – ${siteName} – Materials`;
  const hdrRowNum = addReportHeader(sheet, title, 7, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['S.No', 'Bill No', 'Date', 'Material', 'Unit', 'Quantity', 'Total Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  const materials = supplier.materials ?? [];
  let rowIndex = 0;
  materials.forEach((m) => {
    const name = m.material?.name ?? '—';
    const unit = m.material?.unit?.name ?? '—';
    const bills = m.bills && m.bills.length > 0 ? m.bills : [{ billNumber: '—', date: '—' }];
    bills.forEach((b) => {
      rowIndex += 1;
      const row = sheet.addRow([
        rowIndex,
        b.billNumber ?? '—',
        b.date ?? '—',
        name,
        unit,
        m.totalQuantity != null ? Number(m.totalQuantity) : '',
        m.totalAmount != null ? Number(m.totalAmount) : '',
      ]);
      styleDataRow(row);
      row.getCell(7).numFmt = '₹#,##0.00';
    });
  });

  const grandTotalRow = sheet.addRow(['', '', '', '', '', 'Grand Total', Number(supplier.totalAmount)]);
  grandTotalRow.height = 20;
  grandTotalRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 7) cell.numFmt = '₹#,##0.00';
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

export async function exportSupplierSiteMaterialsToPDF(
  supplier: SupplierPurchaseReportItem,
  site: SupplierSiteInfo | null,
  dateRange?: DateRange,
): Promise<void> {
  const siteName = site ? resolveSiteName(site) : supplier.supplierName;
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_${siteName.replace(/\s+/g, '_')}_Materials`;
  const title = `${supplier.supplierName} – ${siteName} – Materials`;
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(title, dateRange);

  const materials = supplier.materials ?? [];
  const bodyRows: (string | number)[][] = [];
  materials.forEach((m) => {
    const name = m.material?.name ?? '—';
    const unit = m.material?.unit?.name ?? '—';
    const bills = m.bills && m.bills.length > 0 ? m.bills : [{ billNumber: '—', date: '—' }];
    bills.forEach((b) => {
      bodyRows.push([
        bodyRows.length + 1,
        b.billNumber ?? '—',
        b.date ?? '—',
        name,
        unit,
        m.totalQuantity != null ? Number(m.totalQuantity).toLocaleString('en-IN') : '—',
        m.totalAmount != null ? money(m.totalAmount) : '—',
      ]);
    });
  });
  bodyRows.push(['', '', '', '', '', 'Grand Total', money(supplier.totalAmount)]);

  autoTable(doc, {
    startY: curY,
    head: [['S.No', 'Bill No', 'Date', 'Material', 'Unit', 'Quantity', 'Total Amount']],
    body: bodyRows,
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { halign: 'left', cellWidth: 24 },
      2: { halign: 'left', cellWidth: 24 },
      3: { halign: 'left', cellWidth: 'auto' },
      4: { halign: 'left', cellWidth: 16 },
      5: { halign: 'right', cellWidth: 20 },
      6: { halign: 'right', cellWidth: 36 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === bodyRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}

// ─────────────────────────────────────────────────────────────────────────────
// CONCURRENCY HELPER
// ─────────────────────────────────────────────────────────────────────────────

export async function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let nextIdx = 0;
  async function worker(): Promise<void> {
    while (nextIdx < tasks.length) {
      const i = nextIdx++;
      results[i] = await tasks[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED GRAND-ROW HELPER
// ─────────────────────────────────────────────────────────────────────────────

function addGrandRow(
  sheet: ExcelJS.Worksheet,
  cols: number,
  labelCol: number,
  label: string,
  amtCol: number,
  amount: number,
): void {
  const values = new Array<string | number>(cols).fill('');
  values[labelCol - 1] = label;
  values[amtCol - 1] = amount;
  const row = sheet.addRow(values);
  row.height = 20;
  row.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === amtCol) cell.numFmt = '₹#,##0.00';
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// FULL DETAIL EXCEL EXPORT (Suppliers / Bills view) — 3 sheets
// ─────────────────────────────────────────────────────────────────────────────

export async function exportSuppliersFullToExcel(
  items: SupplierPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Supplier_Purchase_Report_Full',
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  // ── Sheet 1: Summary ──────────────────────────────────────────────────────
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { width: 8 }, { width: 32 }, { width: 12 }, { width: 12 }, { width: 20 },
  ];
  const sumHdr = addReportHeader(summarySheet, 'Supplier-wise Purchase Report', 5, generatedAt, dateRange);
  styleHeaderRow(summarySheet.addRow(['S.No', 'Supplier', 'Bills', 'Sites', 'Total Amount']));
  summarySheet.views = [{ state: 'frozen', xSplit: 0, ySplit: sumHdr }];
  items.forEach((s, i) => {
    const row = summarySheet.addRow([i + 1, s.supplierName, s.billsCount, s.sitesCount, Number(s.totalAmount)]);
    styleDataRow(row);
    row.getCell(5).numFmt = '₹#,##0.00';
  });
  addGrandRow(
    summarySheet, 5, 2, 'Grand Total (Bill Totals)', 5,
    items.reduce((sum, s) => sum + Number(s.totalAmount), 0),
  );

  // ── Sheet 2: Bill Details ─────────────────────────────────────────────────
  const billSheet = workbook.addWorksheet('Bill Details');
  billSheet.columns = [
    { width: 8 }, { width: 28 }, { width: 24 }, { width: 18 }, { width: 14 },
    { width: 20 }, { width: 16 }, { width: 14 }, { width: 20 },
  ];
  billSheet.getColumn(6).numFmt = '@';
  const billHdr = addReportHeader(billSheet, 'Supplier-wise Purchase – Bill Details', 9, generatedAt, dateRange);
  styleHeaderRow(billSheet.addRow([
    'S.No', 'Supplier', 'Site', 'Bill No', 'Date', 'GSTIN', 'Add. Charges', 'Discount', 'Bill Total',
  ]));
  billSheet.views = [{ state: 'frozen', xSplit: 0, ySplit: billHdr }];
  let billIdx = 0;
  let billGrandTotal = 0;
  for (const supplier of items) {
    for (const site of supplier.sites) {
      const siteName = resolveSiteName(site);
      for (const purchase of site.purchases ?? []) {
        billIdx++;
        const billNo = String(purchase.billNumber ?? '—');
        const row = billSheet.addRow([
          billIdx,
          supplier.supplierName,
          siteName,
          billNo,
          purchase.date ?? '—',
          purchase.gst ?? '—',
          Number(purchase.additionalCharges ?? 0),
          Number(purchase.discount ?? 0),
          Number(purchase.totalAmount ?? 0),
        ]);
        styleDataRow(row);
        row.getCell(4).value = { formula: `"${billNo.replace(/"/g, '""')}"`, result: billNo };
        row.getCell(7).numFmt = '₹#,##0.00';
        row.getCell(8).numFmt = '₹#,##0.00';
        row.getCell(9).numFmt = '₹#,##0.00';
        billGrandTotal += Number(purchase.totalAmount ?? 0);
      }
    }
  }
  addGrandRow(billSheet, 9, 8, 'Grand Total (Bill Totals)', 9, billGrandTotal);

  // ── Sheet 3: Item Details (includes HSN Code) ─────────────────────────────
  const itemSheet = workbook.addWorksheet('Item Details');
  itemSheet.columns = [
    { width: 8 }, { width: 28 }, { width: 24 }, { width: 18 }, { width: 14 },
    { width: 32 }, { width: 16 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 20 },
  ];
  const itemHdr = addReportHeader(itemSheet, 'Supplier-wise Purchase – Item Details', 11, generatedAt, dateRange);
  styleHeaderRow(itemSheet.addRow([
    'S.No', 'Supplier', 'Site', 'Bill No', 'Date', 'Material', 'HSN Code', 'Unit', 'Qty', 'Rate', 'Amount',
  ]));
  itemSheet.views = [{ state: 'frozen', xSplit: 0, ySplit: itemHdr }];
  let itemIdx = 0;
  let itemGrandTotal = 0;
  for (const supplier of items) {
    for (const site of supplier.sites) {
      const siteName = resolveSiteName(site);
      for (const purchase of site.purchases ?? []) {
        const billNo = String(purchase.billNumber ?? '—');
        for (const pm of purchase.materials ?? []) {
          itemIdx++;
          const row = itemSheet.addRow([
            itemIdx,
            supplier.supplierName,
            siteName,
            billNo,
            purchase.date ?? '—',
            pm.material?.name ?? '—',
            pm.material?.hsnCode ?? '—',
            pm.material?.unit?.name ?? '—',
            Number(pm.receivedQuantity ?? 0),
            Number(pm.rate ?? 0),
            Number(pm.materialAmount ?? 0),
          ]);
          styleDataRow(row);
          row.getCell(4).value = { formula: `"${billNo.replace(/"/g, '""')}"`, result: billNo };
          row.getCell(10).numFmt = '₹#,##0.00';
          row.getCell(11).numFmt = '₹#,##0.00';
          itemGrandTotal += Number(pm.materialAmount ?? 0);
        }
      }
    }
  }
  addGrandRow(itemSheet, 11, 10, 'Items Subtotal', 11, itemGrandTotal);

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

// ─────────────────────────────────────────────────────────────────────────────
// FULL DETAIL PDF EXPORT (Suppliers / Bills view)
// Summary page + per-supplier Bills & Items sections
// ─────────────────────────────────────────────────────────────────────────────

export async function exportSuppliersFullToPDF(
  items: SupplierPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Supplier_Purchase_Report_Full',
): Promise<void> {
  const { doc, fontName, money, margin, drawPageNumber, curY: startY } = await setupPDF(
    'Supplier-wise Purchase Report', dateRange,
  );

  // ── Summary table ─────────────────────────────────────────────────────────
  const grandTotal = items.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const totalBills = items.reduce((sum, s) => sum + s.billsCount, 0);

  autoTable(doc, {
    startY: startY,
    head: [['S.No', 'Supplier', 'Bills', 'Sites', 'Total Amount']],
    body: [
      ...items.map((s, i) => [i + 1, s.supplierName, s.billsCount, s.sitesCount, money(s.totalAmount)]),
      ['', 'Grand Total (Bill Totals)', totalBills, '', money(grandTotal)],
    ],
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 40 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === items.length) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  // ── Per-supplier detail pages ─────────────────────────────────────────────
  for (const supplier of items) {
    doc.addPage();
    drawPageNumber();

    let curY = 20;
    doc.setFont(fontName, 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(supplier.supplierName, margin, curY);
    curY += 8;

    // ── Items first (no Bill No, no HSN Code in PDF) ──────────────────────
    const itemRows: (string | number)[][] = [];
    for (const site of supplier.sites) {
      const siteName = resolveSiteName(site);
      for (const purchase of site.purchases ?? []) {
        for (const pm of purchase.materials ?? []) {
          itemRows.push([
            siteName,
            pm.material?.name ?? '—',
            pm.material?.unit?.name ?? '—',
            Number(pm.receivedQuantity ?? 0).toLocaleString('en-IN'),
            money(pm.rate ?? 0),
            money(pm.materialAmount ?? 0),
          ]);
        }
      }
    }
    const itemSubtotal = supplier.sites.reduce(
      (sum, site) => sum + (site.purchases ?? []).reduce(
        (s2, p) => s2 + (p.materials ?? []).reduce((s3, m) => s3 + Number(m.materialAmount ?? 0), 0),
        0,
      ),
      0,
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const itemFooter: any[] = [
      { content: 'Items Subtotal', colSpan: 5, styles: { halign: 'right' } },
      money(itemSubtotal),
    ];

    doc.setFont(fontName, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(37, 99, 235);
    doc.text('Items', margin, curY);

    autoTable(doc, {
      startY: curY + 5,
      head: [['Site', 'Material', 'Unit', 'Qty', 'Rate', 'Amount']],
      body: [...itemRows, itemFooter],
      margin: { left: margin, right: margin },
      styles: { font: fontName, ...TABLE_STYLES },
      headStyles: HEAD_STYLES,
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: 'left', cellWidth: 48 },
        1: { halign: 'left', cellWidth: 'auto' },
        2: { halign: 'left', cellWidth: 16 },
        3: { halign: 'right', cellWidth: 20 },
        4: { halign: 'right', cellWidth: 28 },
        5: { halign: 'right', cellWidth: 36 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === itemRows.length) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [226, 232, 240];
        }
      },
      didDrawPage: drawPageNumber,
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    curY = ((doc as any).lastAutoTable?.finalY ?? curY + 20) + 8;

    // Guard: start new page if Bills section title would overflow
    if (curY > 170) {
      doc.addPage();
      drawPageNumber();
      curY = 20;
    }

    // ── Bills below ───────────────────────────────────────────────────────
    const billRows: (string | number)[][] = [];
    for (const site of supplier.sites) {
      const siteName = resolveSiteName(site);
      for (const purchase of site.purchases ?? []) {
        billRows.push([
          siteName,
          String(purchase.billNumber ?? '—'),
          purchase.date ?? '—',
          purchase.gst ?? '—',
          money(purchase.additionalCharges ?? 0),
          money(purchase.discount ?? 0),
          money(purchase.totalAmount ?? 0),
        ]);
      }
    }
    const billSubtotal = supplier.sites.reduce(
      (sum, site) => sum + (site.purchases ?? []).reduce((s2, p) => s2 + Number(p.totalAmount ?? 0), 0),
      0,
    );
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const billFooter: any[] = [
      { content: 'Bill Subtotal', colSpan: 6, styles: { halign: 'right' } },
      money(billSubtotal),
    ];

    doc.setFont(fontName, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(37, 99, 235);
    doc.text('Bills', margin, curY);

    autoTable(doc, {
      startY: curY + 5,
      head: [['Site', 'Bill No', 'Date', 'GSTIN', 'Add. Charges', 'Discount', 'Bill Total']],
      body: [...billRows, billFooter],
      margin: { left: margin, right: margin },
      styles: { font: fontName, ...TABLE_STYLES },
      headStyles: HEAD_STYLES,
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: 'left', cellWidth: 'auto' },
        1: { halign: 'left', cellWidth: 28 },
        2: { halign: 'left', cellWidth: 24 },
        3: { halign: 'left', cellWidth: 44 },
        4: { halign: 'right', cellWidth: 28 },
        5: { halign: 'right', cellWidth: 28 },
        6: { halign: 'right', cellWidth: 36 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === billRows.length) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [226, 232, 240];
        }
      },
      didDrawPage: drawPageNumber,
    });
  }

  doc.save(`${fileName}.pdf`);
}

// ─────────────────────────────────────────────────────────────────────────────
// FULL DETAIL EXPORTS — Materials view (one supplier + one site)
// ─────────────────────────────────────────────────────────────────────────────

export async function exportSupplierSiteMaterialsFullToExcel(
  supplier: SupplierPurchaseReportItem,
  enrichedSite: SupplierSiteInfo,
  dateRange?: DateRange,
): Promise<void> {
  const siteName = resolveSiteName(enrichedSite);
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_${siteName.replace(/\s+/g, '_')}_Details`;

  const sheet = workbook.addWorksheet('Item Details');
  sheet.columns = [
    { width: 8 }, { width: 18 }, { width: 14 }, { width: 32 },
    { width: 16 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 20 },
  ];
  const hdrRowNum = addReportHeader(
    sheet, `${supplier.supplierName} – ${siteName} – Items`, 9, generatedAt, dateRange,
  );
  styleHeaderRow(sheet.addRow(['S.No', 'Bill No', 'Date', 'Material', 'HSN Code', 'Unit', 'Qty', 'Rate', 'Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  let idx = 0;
  let grandTotal = 0;
  for (const purchase of enrichedSite.purchases ?? []) {
    const billNo = String(purchase.billNumber ?? '—');
    for (const pm of purchase.materials ?? []) {
      idx++;
      const row = sheet.addRow([
        idx,
        billNo,
        purchase.date ?? '—',
        pm.material?.name ?? '—',
        pm.material?.hsnCode ?? '—',
        pm.material?.unit?.name ?? '—',
        Number(pm.receivedQuantity ?? 0),
        Number(pm.rate ?? 0),
        Number(pm.materialAmount ?? 0),
      ]);
      styleDataRow(row);
      row.getCell(2).value = { formula: `"${billNo.replace(/"/g, '""')}"`, result: billNo };
      row.getCell(8).numFmt = '₹#,##0.00';
      row.getCell(9).numFmt = '₹#,##0.00';
      grandTotal += Number(pm.materialAmount ?? 0);
    }
  }
  addGrandRow(sheet, 9, 8, 'Items Subtotal', 9, grandTotal);

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, `${fileName}.xlsx`);
}

export async function exportSupplierSiteMaterialsFullToPDF(
  supplier: SupplierPurchaseReportItem,
  enrichedSite: SupplierSiteInfo,
  dateRange?: DateRange,
): Promise<void> {
  const siteName = resolveSiteName(enrichedSite);
  const fileName = `${supplier.supplierName.replace(/\s+/g, '_')}_${siteName.replace(/\s+/g, '_')}_Details`;
  const title = `${supplier.supplierName} – ${siteName} – Items`;
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(title, dateRange);

  const rows: (string | number)[][] = [];
  for (const purchase of enrichedSite.purchases ?? []) {
    const billNo = String(purchase.billNumber ?? '—');
    for (const pm of purchase.materials ?? []) {
      rows.push([
        rows.length + 1,
        billNo,
        pm.material?.name ?? '—',
        pm.material?.unit?.name ?? '—',
        Number(pm.receivedQuantity ?? 0).toLocaleString('en-IN'),
        money(pm.rate ?? 0),
        money(pm.materialAmount ?? 0),
      ]);
    }
  }
  const grandTotal = (enrichedSite.purchases ?? []).reduce(
    (sum, p) => sum + (p.materials ?? []).reduce((s2, m) => s2 + Number(m.materialAmount ?? 0), 0),
    0,
  );
  rows.push(['', '', '', '', '', 'Items Subtotal', money(grandTotal)]);

  autoTable(doc, {
    startY: curY,
    head: [['S.No', 'Bill No', 'Material', 'Unit', 'Qty', 'Rate', 'Amount']],
    body: rows,
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { halign: 'left', cellWidth: 28 },
      2: { halign: 'left', cellWidth: 'auto' },
      3: { halign: 'left', cellWidth: 16 },
      4: { halign: 'right', cellWidth: 20 },
      5: { halign: 'right', cellWidth: 28 },
      6: { halign: 'right', cellWidth: 36 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === rows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}
