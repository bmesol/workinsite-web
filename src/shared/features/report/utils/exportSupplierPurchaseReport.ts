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
