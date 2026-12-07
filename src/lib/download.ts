/** Triggers a client-side download (nothing is uploaded anywhere). */
export function downloadFile(fileName: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJson(fileName: string, data: unknown): void {
  downloadFile(fileName, JSON.stringify(data, null, 2), 'application/json');
}
