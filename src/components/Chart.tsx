import { ScrollView, Text, View } from 'react-native';
import { useColors } from '../theme';

export type Point = { label: string; value: number };

// Barre verticali scorrevoli; "floor" alza la base per rendere visibili piccole variazioni.
export function Chart({ title, points, unit, floor = 0 }: { title: string; points: Point[]; unit: string; floor?: number }) {
  const c = useColors();
  const max = Math.max(...points.map((p) => p.value), floor + 1);
  return (
    <View style={{ backgroundColor: c.tint, borderRadius: 20, padding: 16, gap: 10 }}>
      <Text style={{ color: c.text, fontSize: 18 }}>{title}</Text>
      {points.length < 2 ? (
        <Text style={{ color: c.text }}>Il grafico compare con almeno due valori.</Text>
      ) : (
        <ScrollView horizontal contentContainerStyle={{ gap: 8, alignItems: 'flex-end' }}>
          {points.map((p, i) => (
            <View key={i} accessible accessibilityLabel={`${p.label}: ${p.value} ${unit}`} style={{ alignItems: 'center', width: 42, gap: 4 }}>
              <Text style={{ color: c.text, fontSize: 12 }}>{p.value}</Text>
              <View style={{ width: 22, borderRadius: 11, backgroundColor: c.accent, height: 14 + 100 * Math.max(0, (p.value - floor) / (max - floor)) }} />
              <Text style={{ color: c.text, fontSize: 11 }}>{p.label}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
