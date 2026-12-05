import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/theme';
import {
  callPharmacy,
  openWhatsAppChat,
  PHARMACY_PHONE_DISPLAY,
} from '../services/support';

interface SupportCardProps {
  title?: string;
  subtitle?: string;
  whatsappMessage?: string;
}

export function SupportCard({
  title = 'Need Help or Have a Doubt?',
  subtitle = `Chat on WhatsApp or call our pharmacist (${PHARMACY_PHONE_DISPLAY})`,
  whatsappMessage,
}: SupportCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={styles.waBtn}
          onPress={() => openWhatsAppChat(whatsappMessage)}
          activeOpacity={0.85}
        >
          <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          <Text style={styles.btnText}>WhatsApp Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.callBtn}
          onPress={callPharmacy}
          activeOpacity={0.85}
        >
          <Ionicons name="call" size={18} color="#FFFFFF" />
          <Text style={styles.btnText}>Call Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function SupportFloatingButtons({
  whatsappMessage,
}: {
  whatsappMessage?: string;
}) {
  return (
    <View style={styles.fabWrap} pointerEvents="box-none">
      <TouchableOpacity
        style={[styles.fab, styles.fabCall]}
        onPress={callPharmacy}
        activeOpacity={0.85}
        accessibilityLabel="Call AR Pharmacy"
      >
        <Ionicons name="call" size={21} color="#FFFFFF" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.fab, styles.fabWa]}
        onPress={() => openWhatsAppChat(whatsappMessage)}
        activeOpacity={0.85}
        accessibilityLabel="WhatsApp AR Pharmacy"
      >
        <Ionicons name="logo-whatsapp" size={23} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 3,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#16A34A',
    height: 44,
    borderRadius: 12,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primaryDark,
    height: 44,
    borderRadius: 12,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  fabWrap: {
    position: 'absolute',
    right: 16,
    bottom: 18,
    gap: 10,
    alignItems: 'center',
  },
  fab: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  fabCall: {
    backgroundColor: COLORS.primaryDark,
  },
  fabWa: {
    backgroundColor: '#25D366',
  },
});
