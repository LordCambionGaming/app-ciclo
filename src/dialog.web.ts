export const notify = (title: string, text: string) => window.alert(`${title}\n${text}`);
export const confirmDelete = (title: string, text: string, ok: () => void) => { if (window.confirm(`${title}\n${text}`)) ok(); };
