import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { backupText, hasData, restore, unlock, wipe } from './db/index.web';
import { useColors } from './theme';

export function Gate({ children }: { children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = !hasData();
  const run = async (job: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await job(); setPassword(''); setOpen(true); }
    catch { setMessage('Operazione non riuscita: controlla la password o il file.'); }
    setBusy(false);
  };
  const enter = () => {
    if (isNew && password.length < 8) return setMessage('Usa almeno 8 caratteri.');
    navigator.storage?.persist?.();
    run(() => unlock(password));
  };
  const pick = () => {
    if (!password) return setMessage('Scrivi prima la password del backup.');
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file && (isNew || window.confirm('Sostituire i dati attuali con il backup?'))) run(async () => restore(await file.text(), password));
    };
    input.click();
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
    a.download = `ciclo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const link = (label: string, press: () => void) => (
    <Pressable onPress={press} disabled={busy} accessibilityRole="button" style={{ padding: 14, alignItems: 'center' }}>
      <Text style={{ color: c.accent, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
  if (open) return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1 }}>{children}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderColor: c.line }}>
        {link('Scarica backup', download)}
        {link('Blocca', () => window.location.reload())}
      </View>
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 24, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
      <Text style={{ color: c.text, fontSize: 28 }}>{isNew ? 'Crea la tua password' : 'Bentornata'}</Text>
      <Text style={{ color: c.soft }}>I dati restano cifrati su questo dispositivo. La password non si può recuperare.</Text>
      <TextInput secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={enter} accessibilityLabel="Password" placeholder="Password" placeholderTextColor={c.soft}
        style={{ borderWidth: 1, borderColor: c.line, borderRadius: 10, padding: 14, color: c.text, fontSize: 16 }} />
      {message !== '' && <Text style={{ color: c.accent }}>{message}</Text>}
      {link(busy ? 'Attendi…' : isNew ? 'Crea e apri' : 'Sblocca', enter)}
      {link('Ripristina un backup', pick)}
      {!isNew && link('Cancella tutti i dati', () => { if (window.confirm('Cancellare definitivamente tutti i dati?')) { wipe(); window.location.reload(); } })}
    </ScrollView>
  );
}
