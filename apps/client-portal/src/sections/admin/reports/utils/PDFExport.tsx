export const downloadPDF = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const exportReportPDF = async (
  exportPdfReport: any,
  companyId: number,
  documentId: number,
  reportName?: string
) => {
  const blob = await exportPdfReport({
    companyId,
    documentId,
  }).unwrap();

  const filename = reportName ? `${reportName}.pdf` : `payroll_report_${documentId}.pdf`;
  downloadPDF(blob, filename);
};

export const handleExportPDF = (onExportPDF: () => void) => {
  onExportPDF();
};
