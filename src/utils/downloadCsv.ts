type CsvCell = string | number | null | undefined;

export function downloadCsv(filename: string, rows: CsvCell[][], now = new Date()) {
  const escape = (value: CsvCell) => {
    let text = String(value ?? '').replace(/[\r\n\t]+/g, ' ');
    if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const content = '\uFEFF' + rows.map(row => row.map(escape).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}-${now.toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
