import { Share } from 'react-native';
export const exportReport = (text: string) => { Share.share({ message: text }); };
