import { Alert, Share } from 'react-native';
export const exportFile = (_name: string, content: string, _type: string) =>
  Alert.alert('File non cifrato', 'Condividi solo con chi può leggere i tuoi dati.', [
    { text: 'Annulla', style: 'cancel' },
    { text: 'Condividi', onPress: () => { Share.share({ message: content }); } },
  ]);
