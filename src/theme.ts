import { useColorScheme } from 'react-native';
export function useColors() {
  return useColorScheme() === 'dark'
    ? { bg: '#181320', text: '#F3EEF7', soft: '#B5AAC2', line: '#3A3147', accent: '#E8799F', on: '#181320', tint: '#4A2335', fertile: '#5FC2B0' }
    : { bg: '#FBF9FD', text: '#2B2138', soft: '#6B5F7A', line: '#E4DCEC', accent: '#A8325F', on: '#FFFFFF', tint: '#F6D5E1', fertile: '#17796A' };
}
export const fmt = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long' });
