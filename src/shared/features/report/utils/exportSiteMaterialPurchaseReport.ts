import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { SiteMaterialPurchaseReportItem } from '../DTOs/SiteMaterialPurchaseReportProps';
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
// EXCEL EXPORT
// ─────────────────────────────────────────────────────────────────────────────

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

export async function exportSiteMaterialPurchaseToExcel(
  items: SiteMaterialPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Site_Material_Purchase_Report',
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const sheet = workbook.addWorksheet('Site Purchase');
  sheet.columns = [
    { width: 8 },
    { width: 14 },
    { width: 28 },
    { width: 32 },
    { width: 12 },
    { width: 12 },
    { width: 20 },
  ];
  const hdrRowNum = addReportHeader(sheet, 'Site-wise Material Purchase Report', 7, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['S.No', 'Date', 'Site', 'Material', 'Quantity', 'Unit', 'Total Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  items.forEach((item, i) => {
    const row = sheet.addRow([
      i + 1,
      item.date,
      item.siteName,
      item.materialName,
      Number(item.quantity),
      item.unit,
      Number(item.totalAmount),
    ]);
    styleDataRow(row);
    row.getCell(7).numFmt = '₹#,##0.00';
  });

  const grandTotal = items.reduce((sum, item) => sum + Number(item.totalAmount), 0);
  const grandTotalRow = sheet.addRow(['', '', '', '', '', 'Grand Total', grandTotal]);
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

// ─────────────────────────────────────────────────────────────────────────────
// PDF EXPORT
// ─────────────────────────────────────────────────────────────────────────────

async function setupPDF(title: string, dateRange?: DateRange): Promise<{
  doc: jsPDF;
  fontName: string;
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

  return { doc, fontName, money, pageW, margin, drawPageNumber, curY };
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

export async function exportSiteMaterialPurchaseToPDF(
  items: SiteMaterialPurchaseReportItem[],
  dateRange?: DateRange,
  fileName = 'Site_Material_Purchase_Report',
): Promise<void> {
  const { doc, fontName, money, margin, drawPageNumber, curY } = await setupPDF(
    'Site-wise Material Purchase Report', dateRange,
  );

  const grandTotal = items.reduce((sum, item) => sum + Number(item.totalAmount), 0);

  const bodyRows: (string | number)[][] = [
    ...items.map((item, i) => [
      i + 1,
      item.date,
      item.siteName,
      item.materialName,
      Number(item.quantity).toLocaleString('en-IN'),
      item.unit,
      money(item.totalAmount),
    ]),
    // "Grand Total" goes in the wide Material column (index 3) so it never wraps
    ['', '', '', 'Grand Total', '', '', money(grandTotal)],
  ];

  // Landscape A4 usable width = 297 - 14 - 14 = 269 mm
  // Fixed cols: 16 + 24 + 44 + 26 + 16 + 36 = 162 mm → auto (Material) gets 107 mm
  autoTable(doc, {
    startY: curY,
    head: [['S.No', 'Date', 'Site', 'Material', 'Quantity', 'Unit', 'Total Amount']],
    body: bodyRows,
    margin: { left: margin, right: margin },
    styles: { font: fontName, ...TABLE_STYLES },
    headStyles: HEAD_STYLES,
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 16 },   // 16 - 8mm padding = 8mm text; "S.No" needs ~7mm
      1: { halign: 'left',   cellWidth: 24 },
      2: { halign: 'left',   cellWidth: 44 },
      3: { halign: 'left',   cellWidth: 'auto' },
      4: { halign: 'right',  cellWidth: 26 },
      5: { halign: 'left',   cellWidth: 16 },
      6: { halign: 'right',  cellWidth: 36 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === bodyRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
        // Right-align the "Grand Total" label so it sits flush against the amount column
        if (data.column.index === 3) {
          data.cell.styles.halign = 'right';
        }
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}
