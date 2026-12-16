import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let initialized = false;

export async function initOrderNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (!initialized) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    initialized = true;
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Order Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#0B5335',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function triggerOrderNotification(params: {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const granted = await initOrderNotifications();
    if (!granted) {
      return false;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: params.data || {},
      },
      trigger: Platform.OS === 'android' ? { channelId: 'orders' } : null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(): Promise<void> {
  const ok = await triggerOrderNotification({
    title: 'AR Pharmacy Alerts Active',
    body: 'You will receive real-time sound and banner notifications for orders.',
  });
  if (!ok) {
    Alert.alert(
      'Notifications Permission Disabled',
      'Please enable Notifications for AR Pharmacy in your phone Settings → Apps → AR Pharmacy.'
    );
  }
}
