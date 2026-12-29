import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Day, getAllDays } from '../db';
import { stats } from '../domain/stats';
import { exportReport } from '../report';
import { fmt, useColors } from '../theme';

const full = (d: string) => `${fmt(d)} ${d.slice(0, 4)}`;

export default function Analysis() {
  const c = useColors();
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => { getAllDays().then(setDays).catch((e) => setError(String(e))); }, []));
  if (!days) return <Text style={{ color: c.soft, padding: 24 }}>{error || 'Caricamento…'}</Text>;

  const s = stats(days);
  const max = s.range?.[1] ?? 1;
  const n = (v: number | null) => (v === null ? 'dati insufficienti' : `${v} giorni`);
  const summary = [
    `Durata media del ciclo: ${n(s.avgCycle)}`,
    `Variazione: ${s.range ? `da ${s.range[0]} a ${s.range[1]} giorni` : 'dati insufficienti'}`,
    `Durata media delle mestruazioni: ${n(s.avgPeriod)}`,
  ];
  const cycleLine = (x: (typeof s.cycles)[number]) => `${full(x.start)}: mestruazioni ${x.period} gg${x.length ? `, ciclo ${x.length} gg` : ''}`;
  const tagLine = ([t, v]: (typeof s.tags)[number]) => `${t}: ${v.total} volte (${v.during} durante, ${v.before} nei 5 giorni prima)`;
  const report = () => exportReport([
    'Report del ciclo', '', ...summary, '', 'Cicli', ...s.cycles.map(cycleLine), '', 'Sintomi e annotazioni', ...s.tags.map(tagLine), '',
    'Diario', ...days.map((d) => [full(d.date), d.flow ? `flusso ${['', 'spotting', 'leggero', 'medio', 'abbondante'][d.flow]}` : '', d.tags.join(', '),
      d.temp ? `${d.temp} °C` : '', d.weight ? `${d.weight} kg` : '', d.sleep ? `sonno ${d.sleep} h` : '', d.notes].filter(Boolean).join(' | ')),
  ].join('\n'));
  const title = { color: c.text, fontSize: 20, marginTop: 12 };

  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 10 }}>
      {summary.map((t) => <Text key={t} style={{ color: c.text, fontSize: 17 }}>{t}</Text>)}
      <Text style={title}>Storico dei cicli</Text>
      {s.cycles.length === 0 && <Text style={{ color: c.soft }}>Segna le mestruazioni nel calendario per vedere lo storico.</Text>}
      {s.cycles.map((x) => (
        <View key={x.start} style={{ gap: 4 }}>
          <Text style={{ color: c.soft }}>{cycleLine(x)}</Text>
          {x.length !== null && <View style={{ height: 8, borderRadius: 4, backgroundColor: c.accent, width: `${Math.min(100, (x.length / max) * 100)}%` }} />}
        </View>
      ))}
      <Text style={title}>Sintomi ricorrenti</Text>
      {s.tags.length === 0 && <Text style={{ color: c.soft }}>Compila il diario per vedere cosa ritorna.</Text>}
      {s.tags.map((t) => <Text key={t[0]} style={{ color: c.soft }}>{tagLine(t)}</Text>)}
      <Pressable onPress={report} accessibilityRole="button" style={{ backgroundColor: c.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 16 }}>
        <Text style={{ color: c.on, fontSize: 17 }}>Esporta report per il medico</Text>
      </Pressable>
    </ScrollView>
  );
}
