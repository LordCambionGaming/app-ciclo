import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { setUsualCycle } from '../db';
import { predict, todayISO } from '../domain/cycle';
import { fmt, useColors } from '../theme';
import { useSummary } from '../useSummary';

export default function Today() {
  const c = useColors();
  const { data, error, reload } = useSummary();
  const today = todayISO();
  const p = data && predict(data.period, today, data.usual);
  const step = (n: number) => setUsualCycle(Math.min(60, Math.max(18, data!.usual + n))).then(reload);
  const button = (label: string, go: () => void) => (
    <Pressable onPress={go} accessibilityRole="button" style={{ backgroundColor: c.accent, borderRadius: 14, padding: 16, alignItems: 'center' }}>
      <Text style={{ color: c.on, fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
      {error !== '' && <Text style={{ color: c.accent }}>{error}</Text>}
      {p ? (
        <>
          <Text style={{ color: c.accent, fontSize: 56, fontWeight: '300' }}>Giorno {p.cycleDay}</Text>
          <Text style={{ color: c.text, fontSize: 20 }}>
            {p.daysToNext > 0 ? `Mestruazioni previste tra ${p.daysToNext} giorni` : p.daysToNext === 0 ? 'Mestruazioni previste oggi' : `In ritardo di ${-p.daysToNext} giorni`}
          </Text>
          <Text style={{ color: c.soft }}>Data stimata: {fmt(p.next)}{'\n'}Finestra fertile stimata: {fmt(p.fertileFrom)} – {fmt(p.fertileTo)}</Text>
          <Text style={{ color: c.soft }}>{p.reliable ? 'Basata sui tuoi ultimi cicli.' : 'Stima poco affidabile.'} Non è un metodo contraccettivo.</Text>
        </>
      ) : (
        data && <Text style={{ color: c.text, fontSize: 20 }}>Segna nel calendario i giorni delle ultime mestruazioni.</Text>
      )}
      {data && (!p || p.assumed) && (
        <View style={{ gap: 8 }}>
          <Text style={{ color: c.text }}>Ogni quanti giorni ti arriva di solito il ciclo? Conta dal primo giorno al primo giorno successivo.</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {button('−', () => step(-1))}
            <Text style={{ color: c.text, fontSize: 24 }}>{data.usual}</Text>
            {button('+', () => step(1))}
          </View>
        </View>
      )}
      {button('Compila il diario di oggi', () => router.push(`/giorno/${today}`))}
      {button('Apri il calendario', () => router.push('/calendario'))}
      {button('Analisi e storico', () => router.push('/analisi'))}
    </ScrollView>
  );
}
