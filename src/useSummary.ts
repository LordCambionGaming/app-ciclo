import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getSummary } from './db';

export function useSummary() {
  const [data, setData] = useState<Awaited<ReturnType<typeof getSummary>> | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    getSummary().then(setData).catch((e) => setError(String(e)));
  }, []);
  useFocusEffect(reload);
  return { data, error, reload };
}
