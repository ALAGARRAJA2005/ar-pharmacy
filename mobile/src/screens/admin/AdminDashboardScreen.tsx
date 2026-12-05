import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { apiClient } from '../../services/apiClient';
import { getSocket } from '../../services/socket';
import { StatusBadge } from '../../components/StatusBadge';
import { COLORS } from '../../theme/theme';
import { AdminStats, Order } from '../../types';

export function AdminDashboardScreen() {
  const navigation = useNavigation<any>();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiClient.get<{ stats: AdminStats; orders: Order[] }>(
        '/admin/orders'
      );
      setStats(res.data.stats);
      setRecentOrders((res.data.orders || []).slice(0, 5));
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const refresh = () => loadDashboard();
    socket.on('order:created', refresh);
    socket.on('order:updated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:updated', refresh);
    };
  }, [loadDashboard]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.badgeText}>ADMIN PORTAL</Text>
            <Text style={styles.title}>AR Pharmacy Overview</Text>
          </View>
          <View style={styles.shieldBox}>
            <Ionicons name="shield-checkmark" size={22} color="#FFFFFF" />
          </View>
        </View>

        {loading && !stats ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { backgroundColor: COLORS.primaryDark }]}>
                <Ionicons name="cash-outline" size={22} color="#A7F3D0" />
                <Text style={[styles.kpiValue, { color: '#FFFFFF' }]}>
                  ₹{(stats?.totalRevenue || 0).toFixed(2)}
                </Text>
                <Text style={[styles.kpiLabel, { color: '#D1FAE5' }]}>Total Revenue (COD)</Text>
              </View>

              <View style={styles.kpiCard}>
                <Ionicons name="time-outline" size={22} color={COLORS.warning} />
                <Text style={styles.kpiValue}>{stats?.activeOrders || 0}</Text>
                <Text style={styles.kpiLabel}>Active Orders</Text>
              </View>

              <View style={styles.kpiCard}>
                <Ionicons name="receipt-outline" size={22} color={COLORS.info} />
                <Text style={styles.kpiValue}>{stats?.totalOrders || 0}</Text>
                <Text style={styles.kpiLabel}>Total Orders</Text>
              </View>

              <View style={styles.kpiCard}>
                <Ionicons name="checkmark-done-circle-outline" size={22} color={COLORS.success} />
                <Text style={styles.kpiValue}>{stats?.deliveredOrders || 0}</Text>
                <Text style={styles.kpiLabel}>Delivered</Text>
              </View>

              <View style={styles.kpiCard}>
                <Ionicons name="cube-outline" size={22} color={COLORS.primary} />
                <Text style={styles.kpiValue}>{stats?.totalProducts || 0}</Text>
                <Text style={styles.kpiLabel}>Catalog Products</Text>
              </View>

              <View style={styles.kpiCard}>
                <Ionicons name="alert-circle-outline" size={22} color={COLORS.danger} />
                <Text style={styles.kpiValue}>
                  {(stats?.lowStockProducts || 0) + (stats?.outOfStockProducts || 0)}
                </Text>
                <Text style={styles.kpiLabel}>Low / Out of Stock</Text>
              </View>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionBtnPrimary}
                onPress={() =>
                  navigation.navigate('AdminProductsTab', {
                    screen: 'AdminProductForm',
                  })
                }
              >
                <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionPrimaryText}>Add Product</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtnSecondary}
                onPress={() => navigation.navigate('AdminOrdersTab')}
              >
                <Ionicons name="list-outline" size={20} color={COLORS.primary} />
                <Text style={styles.actionSecondaryText}>Manage Orders</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Recent Customer Orders</Text>
            {recentOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No customer orders placed yet.</Text>
              </View>
            ) : (
              recentOrders.map((order) => (
                <TouchableOpacity
                  key={order._id}
                  style={styles.orderCard}
                  onPress={() =>
                    navigation.navigate('AdminOrdersTab', {
                      screen: 'AdminOrderDetail',
                      params: { orderId: order._id, initialOrder: order },
                    })
                  }
                >
                  <View style={styles.orderTop}>
                    <Text style={styles.orderNum}>{order.orderNumber}</Text>
                    <StatusBadge status={order.status} />
                  </View>
                  <Text style={styles.customerName}>
                    {order.shippingAddress.fullName} • {order.shippingAddress.phone}
                  </Text>
                  <View style={styles.orderBottom}>
                    <Text style={styles.orderMeta}>
                      {order.items.length} item(s) • COD
                    </Text>
                    <Text style={styles.orderTotal}>
                      ₹{order.totalAmount.toFixed(2)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 16,
    paddingBottom: 28,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  shieldBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  kpiCard: {
    width: '48.2%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
  },
  kpiLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    marginBottom: 20,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    height: 46,
    borderRadius: 13,
  },
  actionPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  actionSecondaryText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    color: COLORS.textSecondary,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNum: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  customerName: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  orderBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  orderMeta: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  orderTotal: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
