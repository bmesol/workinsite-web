import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ClientTransactionGroup } from '../DTOs/ClientTransactionReportProps';
import { formatINR } from '@/shared/utils/formatters';
import {
  THIN_BORDER,
  styleHeaderRow,
  styleDataRow,
  addReportHeader,
  loadFontBinaryStr,
} from './reportExportHelpers';

type DateRange = { from: string; to: string };

interface FlatRow {
  date: string;
  clientName: string;
  siteName: string;
  paymentMethod: string;
  amount: number;
}

function flatten(groups: ClientTransactionGroup[]): FlatRow[] {
  return groups.flatMap((g) =>
    g.allocations.map((a) => ({
      date: g.date,
      clientName: g.clientName,
      siteName: a.siteName,
      paymentMethod: g.paymentMethod,
      amount: a.amount,
    })),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXCEL
// ─────────────────────────────────────────────────────────────────────────────

export async function exportClientTransactionReportToExcel(
  groups: ClientTransactionGroup[],
  dateRange?: DateRange,
  fileName = 'Client_Transaction_Report',
): Promise<void> {
  const rows = flatten(groups);
  const workbook = new ExcelJS.Workbook();
  const generatedAt = new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const sheet = workbook.addWorksheet('Client Transactions');
  sheet.columns = [
    { width: 14 }, { width: 28 }, { width: 24 }, { width: 18 }, { width: 20 },
  ];

  const hdrRowNum = addReportHeader(sheet, 'Client Transaction Report', 5, generatedAt, dateRange);
  styleHeaderRow(sheet.addRow(['Date', 'Client', 'Site', 'Payment Method', 'Amount']));
  sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: hdrRowNum }];

  rows.forEach((row) => {
    const r = sheet.addRow([
      row.date,
      row.clientName,
      row.siteName,
      row.paymentMethod?.replace('_', ' '),
      row.amount,
    ]);
    styleDataRow(r);
    r.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(3).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(4).alignment = { horizontal: 'left', vertical: 'middle' };
    r.getCell(5).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(5).numFmt = '₹#,##0.00';
  });

  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const footRow = sheet.addRow(['', '', '', 'Total', total]);
  footRow.height = 20;
  footRow.eachCell({ includeEmpty: true }, (cell, col) => {
    cell.font = { bold: true };
    cell.border = THIN_BORDER;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    if (col === 5) {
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

export async function exportClientTransactionReportToPDF(
  groups: ClientTransactionGroup[],
  dateRange?: DateRange,
  fileName = 'Client_Transaction_Report',
): Promise<void> {
  const rows = flatten(groups);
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
  doc.text('Client Transaction Report', pageW / 2, 18, { align: 'center' });

  let startY = 26;
  if (dateRange?.from && dateRange?.to) {
    doc.setFont(fontName, 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Period: ${dateRange.from} – ${dateRange.to}`, pageW / 2, 26, { align: 'center' });
    startY = 34;
  }

  const total = rows.reduce((sum, r) => sum + r.amount, 0);

  autoTable(doc, {
    startY,
    head: [['Date', 'Client', 'Site', 'Payment Method', 'Amount']],
    body: [
      ...rows.map((row) => [
        row.date,
        row.clientName,
        row.siteName,
        row.paymentMethod?.replace('_', ' '),
        money(row.amount),
      ]),
      ['', '', '', 'Total', money(total)],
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
      0: { halign: 'left', cellWidth: 28 },
      1: { halign: 'left', cellWidth: 'auto' },
      2: { halign: 'left', cellWidth: 40 },
      3: { halign: 'left', cellWidth: 40 },
      4: { halign: 'right', cellWidth: 40 },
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
