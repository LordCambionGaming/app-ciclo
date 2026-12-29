import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Chart } from '../components/Chart';
import { Day, getAllDays, getSummary } from '../db';
import { predict, todayISO } from '../domain/cycle';
import { toCsv, toIcs } from '../domain/export';
import { stats } from '../domain/stats';
import { exportFile } from '../report';
import { fmt, useColors } from '../theme';

const short = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export default function Analysis() {
  const c = useColors();
  const [data, setData] = useState<{ days: Day[]; next: ReturnType<typeof predict> } | null>(null);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    Promise.all([getAllDays(), getSummary()])
      .then(([days, s]) => setData({ days, next: predict(s.period, todayISO(), s.usual) }))
      .catch((e) => setError(String(e)));
  }, []));
  if (!data) return <Text style={{ color: c.soft, padding: 24 }}>{error || 'Caricamento…'}</Text>;

  const { days, next } = data;
  const s = stats(days);
  const past = [...s.cycles].reverse();
  const series = (key: 'temp' | 'weight' | 'sleep') => days.filter((d) => d[key] !== null).slice(-30).map((d) => ({ label: short(d.date), value: d[key]! }));
  const temps = series('temp');
  const weights = series('weight');
  const low = (p: { value: number }[], margin: number) => (p.length ? Math.min(...p.map((x) => x.value)) - margin : 0);
  const n = (v: number | null) => (v === null ? '–' : String(v));
  const card = (value: string, label: string) => (
    <View style={{ flex: 1, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 12, alignItems: 'center' }}>
      <Text style={{ color: c.accent, fontSize: 24 }}>{value}</Text>
      <Text style={{ color: c.soft, textAlign: 'center', fontSize: 12 }}>{label}</Text>
    </View>
  );
  const button = (label: string, press: () => void) => (
    <Pressable onPress={press} accessibilityRole="button" style={{ backgroundColor: c.accent, borderRadius: 14, padding: 16, alignItems: 'center' }}>
      <Text style={{ color: c.on, fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
  const top = s.tags[0]?.[1].total ?? 1;

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {card(n(s.avgCycle), 'giorni di ciclo in media')}
        {card(n(s.avgPeriod), 'giorni di mestruazioni')}
        {card(s.range ? `${s.range[1] - s.range[0]}` : '–', 'giorni di variazione')}
      </View>
      <Chart title="Durata dei cicli" unit="giorni" points={past.filter((x) => x.length !== null).map((x) => ({ label: short(x.start), value: x.length! }))} />
      <Chart title="Durata delle mestruazioni" unit="giorni" points={past.map((x) => ({ label: short(x.start), value: x.period }))} />
      <Chart title="Temperatura basale" unit="°C" points={temps} floor={low(temps, 0.2)} />
      <Chart title="Ore di sonno" unit="ore" points={series('sleep')} />
      <Chart title="Peso" unit="kg" points={weights} floor={low(weights, 1)} />
      <Text style={{ color: c.text, fontSize: 18 }}>Sintomi ricorrenti</Text>
      {s.tags.length === 0 && <Text style={{ color: c.soft }}>Compila il diario per vedere cosa ritorna.</Text>}
      {s.tags.map(([t, v]) => (
        <View key={t} style={{ gap: 4 }}>
          <Text style={{ color: c.text }}>{t}: {v.total} ({v.during} durante le mestruazioni, {v.before} nei 5 giorni prima)</Text>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: c.accent, width: `${(v.total / top) * 100}%` }} />
        </View>
      ))}
      <Text style={{ color: c.text, fontSize: 18 }}>Storico</Text>
      {s.cycles.map((x) => <Text key={x.start} style={{ color: c.soft }}>{fmt(x.start)} {x.start.slice(0, 4)}: mestruazioni {x.period} gg{x.length ? `, ciclo ${x.length} gg` : ''}</Text>)}
      {Platform.OS === 'web' && next && button('Aggiungi avvisi al calendario del telefono', () => exportFile('promemoria.ics', toIcs(next.next, next.cycle, todayISO()), 'text/calendar'))}
      {button('Esporta il diario (CSV)', () => exportFile('diario-ciclo.csv', toCsv(days), 'text/csv'))}
    </ScrollView>
  );
}
