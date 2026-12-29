import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Gate } from '../Gate';
import { useColors } from '../theme';

export default function Layout() {
  const c = useColors();
  return (
    <>
      <StatusBar style="auto" />
      <Gate>
      <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, headerShadowVisible: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="index" options={{ title: 'Oggi' }} />
        <Stack.Screen name="calendario" options={{ title: 'Calendario' }} />
        <Stack.Screen name="analisi" options={{ title: 'Analisi' }} />
        <Stack.Screen name="giorno/[date]" options={{ title: 'Diario' }} />
      </Stack>
      </Gate>
    </>
  );
}
