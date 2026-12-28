import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { addDays, predict, todayISO } from '../domain/cycle';
import { useColors } from '../theme';
import { useSummary } from '../useSummary';

export default function Calendar() {
  const c = useColors();
  const { data, error } = useSummary();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = `${month}-01`;
  const [y, m] = month.split('-').map(Number) as [number, number];
  const blanks = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const length = new Date(y, m, 0).getDate();
  const p = data && predict(data.period, today, data.usual);
  const shift = (n: number) => setMonth(addDays(first, n < 0 ? -1 : 32).slice(0, 7));
  const cell = { width: `${100 / 7}%`, height: 52, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      {error !== '' && <Text style={{ color: c.accent }}>{error}</Text>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable onPress={() => shift(-1)} accessibilityLabel="Mese precedente" style={{ padding: 16 }}><Text style={{ color: c.accent, fontSize: 24 }}>‹</Text></Pressable>
        <Text style={{ color: c.text, fontSize: 20 }}>{new Date(y, m - 1, 15).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</Text>
        <Pressable onPress={() => shift(1)} accessibilityLabel="Mese successivo" style={{ padding: 16 }}><Text style={{ color: c.accent, fontSize: 24 }}>›</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d, i) => <View key={i} style={cell}><Text style={{ color: c.soft }}>{d}</Text></View>)}
        {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={cell} />)}
        {Array.from({ length }, (_, i) => {
          const d = addDays(first, i);
          const on = data?.period.includes(d);
          const predicted = p && d >= today && d >= p.next && d < addDays(p.next, 5);
          const fertile = p && d >= p.fertileFrom && d <= p.fertileTo;
          return (
            <Pressable key={d} disabled={d > today} onPress={() => router.push(`/giorno/${d}`)} style={cell}>
              <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
                backgroundColor: on ? c.accent : predicted ? c.tint : 'transparent', borderWidth: d === today || fertile ? 2 : 0, borderColor: fertile ? c.fertile : c.text }}>
                <Text style={{ color: on ? c.on : c.text }}>{i + 1}{data?.logged.includes(d) && !on ? '•' : ''}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: c.soft, lineHeight: 22 }}>Pieno: mestruazioni. Sfondo chiaro: previste. Bordo verde: fertilità stimata. Punto: diario compilato. Tocca un giorno passato per modificarlo.</Text>
    </ScrollView>
  );
}
