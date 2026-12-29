import { ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { backupText, hasPassword, openWithoutPassword, readBackup, replaceData, setPassword, unlock, wipe } from './db/index.web';
import { useColors } from './theme';

export function Gate({ children }: { children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(false);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false); // apertura automatica non riuscita
  const run = async (job: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await job(); setText(''); }
    catch { setMessage('Operazione non riuscita: controlla la password o il file. I dati non sono stati modificati.'); }
    setBusy(false);
  };
  useEffect(() => {
    navigator.storage?.persist?.();
    if (!hasPassword()) run(async () => {
      try { await openWithoutPassword(); setOpen(true); }
      catch (e) { setFailed(true); throw e; }
    });
  }, []);
  const long = (job: () => Promise<void>) => (text.length < 8 ? setMessage('Scrivi una password di almeno 8 caratteri.') : run(job));
  const enter = () => run(async () => { await unlock(text); setOpen(true); });
  const download = () => long(async () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([await backupText(text)], { type: 'application/json' }));
    a.download = `ciclo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMessage('Backup scaricato. Per ripristinarlo servirà la password appena scritta.');
  });
  const pick = () => {
    if (!text) return setMessage('Scrivi prima la password del backup.');
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) run(async () => {
        const backup = await readBackup(await file.text(), text); // controllato prima di chiedere conferma
        if (!window.confirm(`Sostituire i dati attuali con il backup (${Object.keys(backup.days).length} giorni)?`)) return;
        await replaceData(backup);
        window.location.reload();
      });
    };
    input.click();
  };
  const erase = () => { if (window.confirm('Cancellare definitivamente tutti i dati?')) { wipe(); window.location.reload(); } };
  const link = (label: string, press: () => void) => (
    <Pressable onPress={press} disabled={busy} accessibilityRole="button" style={{ padding: 14, alignItems: 'center' }}>
      <Text style={{ color: c.accent, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
  const field = (
    <TextInput secureTextEntry value={text} onChangeText={setText} onSubmitEditing={open ? undefined : enter} accessibilityLabel="Password" placeholder="Password" placeholderTextColor={c.soft}
      style={{ borderWidth: 1, borderColor: c.line, borderRadius: 10, padding: 14, color: c.text, fontSize: 16 }} />
  );
  const note = message !== '' && <Text style={{ color: c.accent }}>{message}</Text>;
  const page = { padding: 24, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' } as const;

  if (!open) return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={page}>
      {hasPassword() || failed ? (
        <>
          <Text style={{ color: c.text, fontSize: 28 }}>Bentornata</Text>
          {field}{note}
          {link(busy ? 'Attendi…' : 'Sblocca', enter)}
          {link('Cancella tutti i dati', erase)}
        </>
      ) : (
        <Text style={{ color: c.soft }}>{message || 'Apertura…'}</Text>
      )}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, display: panel ? 'none' : 'flex' }}>{children}</View>
      {panel && (
        <ScrollView contentContainerStyle={page}>
          <Text style={{ color: c.text, fontSize: 24 }}>Backup e password</Text>
          <Text style={{ color: c.soft }}>I dati stanno solo su questo dispositivo. La password è facoltativa: senza, chiunque usi il telefono può aprire l’app. Se la attivi e la dimentichi, non si recupera.</Text>
          {field}{note}
          {link(hasPassword() ? 'Cambia password' : 'Attiva la password', () => long(async () => { await setPassword(text); setMessage('Password attivata.'); }))}
          {hasPassword() && link('Rimuovi la password', () => run(async () => { await setPassword(null); setMessage('Password rimossa.'); }))}
          {link('Scarica backup', download)}
          {link('Ripristina un backup', pick)}
          {link('Cancella tutti i dati', erase)}
        </ScrollView>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderColor: c.line }}>
        {link(panel ? 'Torna all’app' : 'Backup e password', () => { setPanel(!panel); setText(''); setMessage(''); })}
        {hasPassword() && link('Blocca', () => window.location.reload())}
      </View>
    </View>
  );
}
