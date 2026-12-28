import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPeriodDays, setPeriodDay } from '../db';
import { addDays, predict, todayISO } from '../domain/cycle';

const fmt = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long' });

export default function Today() {
  const dark = useColorScheme() === 'dark';
  const c = dark
    ? { bg: '#181320', text: '#F3EEF7', soft: '#B5AAC2', line: '#3A3147', accent: '#E8799F', on: '#181320' }
    : { bg: '#FBF9FD', text: '#2B2138', soft: '#6B5F7A', line: '#E4DCEC', accent: '#A8325F', on: '#FFFFFF' };
  const [days, setDays] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
  const load = () => getPeriodDays().then(setDays).catch(fail);
  useEffect(() => { load(); }, []);

  const today = todayISO();
  const p = days && predict(days, today);
  const toggle = (d: string) => {
    setError('');
    setPeriodDay(d, !days?.includes(d)).then(load).catch(fail);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={s.page}>
        {error !== '' && <Text style={{ color: c.accent }}>{error}</Text>}
        {p ? (
          <View style={{ gap: 6 }}>
            <Text style={[s.big, { color: c.accent }]}>Giorno {p.cycleDay}</Text>
            <Text style={[s.lead, { color: c.text }]}>
              {p.daysToNext > 0 ? `Mestruazioni previste tra ${p.daysToNext} giorni` : p.daysToNext === 0 ? 'Mestruazioni previste oggi' : `In ritardo di ${-p.daysToNext} giorni`}
            </Text>
            <Text style={{ color: c.soft }}>Data stimata: {fmt(p.next)}</Text>
            <Text style={{ color: c.soft }}>Finestra fertile stimata: {fmt(p.fertileFrom)} – {fmt(p.fertileTo)}</Text>
            <Text style={{ color: c.soft }}>
              {p.reliable ? 'Basata sui tuoi ultimi cicli.' : 'Stima poco affidabile: servono più cicli regolari.'} Non è un metodo contraccettivo.
            </Text>
          </View>
        ) : (
          days && <Text style={[s.lead, { color: c.text }]}>Segna qui sotto i giorni delle ultime mestruazioni per vedere le previsioni.</Text>
        )}
        {days && (
          <View>
            <Text style={[s.lead, { color: c.text }]}>Giorni con mestruazioni</Text>
            {Array.from({ length: 60 }, (_, i) => addDays(today, -i)).map((d) => {
              const on = days.includes(d);
              return (
                <Pressable key={d} onPress={() => toggle(d)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[s.row, { borderColor: c.line }]}>
                  <Text style={{ color: c.text }}>{d === today ? 'Oggi' : fmt(d)}</Text>
                  <View style={[s.pill, { borderColor: c.accent, backgroundColor: on ? c.accent : 'transparent' }]}>
                    <Text style={{ color: on ? c.on : c.accent }}>{on ? 'Segnato' : 'Segna'}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { padding: 24, gap: 28 },
  big: { fontSize: 56, fontWeight: '300' },
  lead: { fontSize: 20, lineHeight: 28 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56, borderBottomWidth: 1 },
  pill: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7 },
});
