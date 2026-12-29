export function exportReport(text: string) {
  if (!window.confirm('Il report non è cifrato. Scaricarlo?')) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' }));
  a.download = 'report-ciclo.txt';
  a.click();
}
