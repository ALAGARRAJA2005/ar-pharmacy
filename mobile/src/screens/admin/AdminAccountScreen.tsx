import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL } from '../../config/api';
import { sendTestNotification } from '../../services/notifications';
import { COLORS } from '../../theme/theme';

export function AdminAccountScreen() {
  const { user, signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <Text style={styles.pageTitle}>Admin Account</Text>

        <View style={styles.card}>
          <View style={styles.shield}>
            <Ionicons name="shield-checkmark" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>

          <View style={styles.rolePill}>
            <Text style={styles.roleText}>ROLE: ADMINISTRATOR</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Security & Permissions</Text>
          <Text style={styles.infoItem}>• Restricted admin-only login active</Text>
          <Text style={styles.infoItem}>• Full catalog & Cloudinary image upload access</Text>
          <Text style={styles.infoItem}>• Full order status management access</Text>
          <Text style={styles.apiText}>Connected API: {API_BASE_URL}</Text>
        </View>

        <TouchableOpacity
          style={styles.testNotifBtn}
          onPress={sendTestNotification}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.primary} />
          <Text style={styles.testNotifText}>Test Order Alert Notification</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out of Admin Portal</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  shield: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  email: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rolePill: {
    marginTop: 10,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  roleText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.primary,
  },
  infoCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  infoItem: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  apiText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 10,
  },
  testNotifBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginBottom: 12,
  },
  testNotifText: {
    color: COLORS.primary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});
