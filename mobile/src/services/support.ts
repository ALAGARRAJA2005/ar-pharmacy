import { Alert, Linking } from 'react-native';

export const PHARMACY_PHONE_DISPLAY = '9843484535';
export const PHARMACY_PHONE_E164 = '+919843484535';
export const PHARMACY_WHATSAPP_NUMBER = '919843484535';

export async function openWhatsAppChat(customMessage?: string): Promise<void> {
  const message =
    customMessage ||
    'Hello AR Pharmacy, I have a question about a medicine / order.';
  const encoded = encodeURIComponent(message);
  const waUrl = `https://wa.me/${PHARMACY_WHATSAPP_NUMBER}?text=${encoded}`;

  try {
    await Linking.openURL(waUrl);
  } catch {
    Alert.alert(
      'WhatsApp Unavailable',
      `Could not open WhatsApp. You can message or call us at ${PHARMACY_PHONE_DISPLAY}.`
    );
  }
}

export async function callPharmacy(): Promise<void> {
  const telUrl = `tel:${PHARMACY_PHONE_E164}`;
  try {
    await Linking.openURL(telUrl);
  } catch {
    Alert.alert(
      'Dialer Unavailable',
      `Please dial ${PHARMACY_PHONE_DISPLAY} from your phone.`
    );
  }
}
