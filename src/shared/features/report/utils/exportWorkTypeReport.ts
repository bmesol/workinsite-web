import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WorkTypeReportRow } from '../DTOs/WorkTypeReportProps';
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
// EXCEL
// ─────────────────────────────────────────────────────────────────────────────

export async function exportWorkTypeReportToExcel(
  rows: WorkTypeReportRow[],
  dateRange?: DateRange,
  fileName = 'Work_Rate_Abstract',
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const sheet = workbook.addWorksheet('Work Rate Abstract');
  sheet.columns = [
    { width: 8 }, { width: 32 }, { width: 16 }, { width: 14 }, { width: 20 }, { width: 20 },
  ];

  const hdrRowNum = addReportHeader(sheet, 'Work Rate Abstract', 6, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['S.No', 'Work Type', 'Quantity', 'Unit', 'Rate', 'Total Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  rows.forEach((row, i) => {
    const r = sheet.addRow([
      i + 1,
      row.workTypeName,
      row.totalQuantity,
      row.unit,
      row.rate,
      row.totalAmount,
    ]);
    styleDataRow(r);
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(3).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(3).numFmt = '#,##0.##';
    r.getCell(4).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(5).numFmt = '₹#,##0.00';
    r.getCell(6).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(6).numFmt = '₹#,##0.00';
  });

  const grandTotal = rows.reduce((sum, r) => sum + r.totalAmount, 0);
  const footRow = sheet.addRow(['', 'Grand Total', '', '', '', grandTotal]);
  footRow.height = 20;
  footRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 6) {
      cell.numFmt = '₹#,##0.00';
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF
// ─────────────────────────────────────────────────────────────────────────────

export async function exportWorkTypeReportToPDF(
  rows: WorkTypeReportRow[],
  dateRange?: DateRange,
  fileName = 'Work_Rate_Abstract',
): Promise<void> {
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
    // fall back to helvetica
  }
  doc.setFont(fontName, 'normal');

  const money = (v: number) =>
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
  doc.text('Work Rate Abstract', pageW / 2, 18, { align: 'center' });

  let startY = 26;
  if (dateRange?.from && dateRange?.to) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Period: ${dateRange.from} – ${dateRange.to}`, pageW / 2, 26, { align: 'center' });
    startY = 34;
  }

  const grandTotal = rows.reduce((sum, r) => sum + r.totalAmount, 0);

  autoTable(doc, {
    startY,
    head: [['S.No', 'Work Type', 'Quantity', 'Unit', 'Rate', 'Total Amount']],
    body: [
      ...rows.map((row, i) => [
        i + 1,
        row.workTypeName,
        row.totalQuantity.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
        row.unit,
        money(row.rate),
        money(row.totalAmount),
      ]),
      ['', 'Grand Total', '', '', '', money(grandTotal)],
    ],
    margin: { left: margin, right: margin },
    styles: {
      font: fontName,
      fontSize: 8,
      cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      valign: 'middle',
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'right', cellWidth: 24 },
      3: { halign: 'left', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 36 },
      5: { halign: 'right', cellWidth: 40 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === rows.length) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [226, 232, 240];
      }
    },
    didDrawPage: drawPageNumber,
  });

  doc.save(`${fileName}.pdf`);
}
