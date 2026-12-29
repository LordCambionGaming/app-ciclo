import { Alert } from 'react-native';
export const notify = (title: string, text: string) => Alert.alert(title, text);
export const confirmDelete = (title: string, text: string, ok: () => void) =>
  Alert.alert(title, text, [{ text: 'Annulla', style: 'cancel' }, { text: 'Cancella', style: 'destructive', onPress: ok }]);
