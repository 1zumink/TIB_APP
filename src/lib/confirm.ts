import { Alert, Platform } from 'react-native';
import { t } from './i18n';

/**
 * Cross-platform message box.
 *
 * `Alert.alert` renders nothing on web, and the app is deployed there too — so
 * anything worth interrupting someone with has to go through here, or it is
 * silent for half the users.
 */
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-alert
      window.alert(message ? `${title}\n\n${message}` : title);
    }
    return;
  }
  Alert.alert(title, message || undefined);
}

/**
 * Cross-platform confirm. React Native's Alert doesn't reliably show on web,
 * so there we fall back to window.confirm. onConfirm runs only if the user agrees.
 */
export function confirm(
  title: string,
  message: string,
  onConfirm: () => void,
  confirmLabel = t.common.delete
) {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    // eslint-disable-next-line no-alert
    if (typeof window !== 'undefined' && window.confirm(text)) onConfirm();
    return;
  }
  Alert.alert(title, message || undefined, [
    { text: t.common.cancel, style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}
