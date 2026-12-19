import { Platform, Share } from 'react-native';

import { showToast } from '../store/toastStore';

export const SHARE_LABEL = Platform.OS === 'web' ? 'Copy' : 'Share';

/** The phone's share sheet. A browser on a computer has none, so there the text is copied. */
export async function shareText(message: string) {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(message);
      showToast('Copied');
    } else {
      await Share.share({ message });
    }
  } catch {
    showToast('Could not share it. Select the text and copy it instead.');
  }
}
