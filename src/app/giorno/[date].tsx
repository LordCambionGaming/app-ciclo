import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Day, deleteDay, getDay, saveDay } from '../../db';
import { confirmDelete, notify } from '../../dialog';
import { todayISO } from '../../domain/cycle';
import { fmt, useColors } from '../../theme';

const FLOW = ['Nessuno', 'Spotting', 'Leggero', 'Medio', 'Abbondante'];
const GROUPS = {
  Sintomi: ['Crampi', 'Mal di testa', 'Mal di schiena', 'Seno dolente', 'Gonfiore', 'Nausea', 'Acne', 'Stanchezza'],
  Umore: ['Serena', 'Energica', 'Irritabile', 'Triste', 'Ansiosa'],
  Perdite: ['Secche', 'Cremose', 'Acquose', 'Tipo albume'],
  'Test e rapporti': ['LH positivo', 'LH negativo', 'Rapporto protetto', 'Rapporto non protetto'],
};
const NUMBERS = [['temp', 'Temperatura basale (°C)', 34, 42], ['weight', 'Peso (kg)', 20, 300], ['sleep', 'Ore di sonno', 0, 24]] as const;

export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const c = useColors();
  const [day, setDay] = useState<Day | null>(null);
  const [text, setText] = useState({ temp: '', weight: '', sleep: '' });
  const fail = (e: unknown) => notify('Non riuscito', String(e));

  useEffect(() => {
    getDay(date).then((d) => {
      setDay(d);
      setText({ temp: d.temp?.toString() ?? '', weight: d.weight?.toString() ?? '', sleep: d.sleep?.toString() ?? '' });
    }).catch(fail);
  }, [date]);
  if (!day || date > todayISO()) return null;

  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} onPress={press} accessibilityState={{ selected: on }} style={{ borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : 'transparent', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 }}>
      <Text style={{ color: on ? c.on : c.text }}>{label}</Text>
    </Pressable>
  );
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
  const input = { borderWidth: 1, borderColor: c.line, borderRadius: 10, padding: 12, color: c.text };
  const title = { color: c.text, fontSize: 17, marginTop: 10 };

  const save = () => {
    const next = { ...day };
    for (const [k, label, min, max] of NUMBERS) {
      const raw = text[k].trim().replace(',', '.');
      const n = raw === '' ? null : Number(raw);
      if (n !== null && !(n >= min && n <= max)) return notify('Valore non valido', `${label}: tra ${min} e ${max}.`);
      next[k] = n;
    }
    saveDay(next).then(() => (router.canGoBack() ? router.back() : router.replace('/'))).catch(fail);
  };
  const remove = () => confirmDelete('Cancellare questo giorno?', fmt(date), () => { deleteDay(date).then(() => (router.canGoBack() ? router.back() : router.replace('/'))).catch(fail); });

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 10, paddingBottom: 60 }}>
        <Text style={{ color: c.text, fontSize: 24 }}>{fmt(date)}</Text>
        <Text style={title}>Flusso</Text>
        <View style={row}>{FLOW.map((f, i) => chip(f, day.flow === i, () => setDay({ ...day, flow: i })))}</View>
        {Object.entries(GROUPS).map(([name, items]) => (
          <View key={name} style={{ gap: 8 }}>
            <Text style={title}>{name}</Text>
            <View style={row}>{items.map((t) => chip(t, day.tags.includes(t), () =>
              setDay({ ...day, tags: day.tags.includes(t) ? day.tags.filter((x) => x !== t) : [...day.tags, t] })))}</View>
          </View>
        ))}
        {NUMBERS.map(([k, label]) => (
          <View key={k} style={{ gap: 6 }}>
            <Text style={title}>{label}</Text>
            <TextInput value={text[k]} onChangeText={(v) => setText({ ...text, [k]: v })} keyboardType="decimal-pad" style={input} accessibilityLabel={label} />
          </View>
        ))}
        <Text style={title}>Note</Text>
        <TextInput value={day.notes} onChangeText={(notes) => setDay({ ...day, notes })} multiline style={[input, { minHeight: 90, textAlignVertical: 'top' }]} accessibilityLabel="Note" />
        <View style={[row, { marginTop: 16 }]}>{chip('Salva', true, save)}{chip('Cancella giorno', false, remove)}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
