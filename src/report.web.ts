export function exportFile(name: string, content: string, type: string) {
  if (!window.confirm('Il file non è cifrato. Scaricarlo?')) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  a.download = name;
  a.click();
}
