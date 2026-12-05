import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { StatusBadge } from '../../components/StatusBadge';
import { OrderTimeline } from '../../components/OrderTimeline';
import { COLORS, ORDER_STATUS_LIST } from '../../theme/theme';
import { Order, OrderStatus } from '../../types';
import { AdminOrdersStackParamList } from './AdminOrdersScreen';

type Props = NativeStackScreenProps<AdminOrdersStackParamList, 'AdminOrderDetail'>;

export function AdminOrderDetailScreen({ route }: Props) {
  const { orderId, initialOrder } = route.params;
  const [order, setOrder] = useState<Order | null>(initialOrder || null);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(
    initialOrder?.status || 'Order Placed'
  );
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(!initialOrder);
  const [updating, setUpdating] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await apiClient.get<{ order: Order }>(`/orders/${orderId}`);
      setOrder(res.data.order);
      setSelectedStatus(res.data.order.status);
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleUpdateStatus = async () => {
    if (!order) return;
    try {
      setUpdating(true);
      const res = await apiClient.patch<{ order: Order }>(
        `/admin/orders/${order._id}/status`,
        {
          status: selectedStatus,
          note: note.trim() || undefined,
        }
      );
      setOrder(res.data.order);
      setNote('');
      Alert.alert('Status Updated', `Order is now "${res.data.order.status}".`);
    } catch (err) {
      Alert.alert('Update Failed', extractErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !order) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text>Order not found.</Text>
      </View>
    );
  }

  const isFinalized = ['Delivered', 'Cancelled'].includes(order.status);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.orderNum}>{order.orderNumber}</Text>
              <Text style={styles.dateText}>
                {new Date(order.createdAt).toLocaleString()}
              </Text>
            </View>
            <StatusBadge status={order.status} />
          </View>
          <Text style={styles.paymentLine}>
            Cash on Delivery (COD) • Payment Status: {order.paymentStatus}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Update Order Status</Text>
        <View style={styles.card}>
          <View style={styles.statusList}>
            {ORDER_STATUS_LIST.map((st) => {
              const active = selectedStatus === st;
              return (
                <TouchableOpacity
                  key={st}
                  disabled={isFinalized}
                  style={[
                    styles.statusOption,
                    active && styles.statusOptionActive,
                    isFinalized && { opacity: 0.65 },
                  ]}
                  onPress={() => setSelectedStatus(st)}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      active && styles.statusOptionTextActive,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {!isFinalized ? (
            <>
              <TextInput
                style={styles.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder="Optional note for customer (e.g., Courier assigned)"
              />

              <TouchableOpacity
                style={[styles.updateBtn, updating && { opacity: 0.7 }]}
                onPress={handleUpdateStatus}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.updateBtnText}>Save Order Status</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.finalizedHint}>
              This order is finalized as "{order.status}" and cannot be modified.
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>Customer & Delivery Address</Text>
        <View style={styles.card}>
          <Text style={styles.custName}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.custLine}>{order.shippingAddress.phone}</Text>
          <Text style={styles.custLine}>{order.shippingAddress.street}</Text>
          <Text style={styles.custLine}>
            {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
            {order.shippingAddress.postalCode}
          </Text>
          {order.shippingAddress.notes ? (
            <Text style={styles.custNote}>Notes: {order.shippingAddress.notes}</Text>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>Order Items</Text>
        <View style={styles.card}>
          {order.items.map((item, idx) => (
            <View key={`${item.product}-${idx}`} style={styles.itemRow}>
              <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>
                  {item.quantity} x ₹{item.price.toFixed(2)}
                </Text>
              </View>
              <Text style={styles.itemTotal}>
                ₹{(item.price * item.quantity).toFixed(2)}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total (COD)</Text>
            <Text style={styles.totalVal}>₹{order.totalAmount.toFixed(2)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Status History</Text>
        <View style={styles.card}>
          <OrderTimeline
            currentStatus={order.status}
            statusHistory={order.statusHistory}
          />
        </View>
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
    paddingBottom: 32,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 10,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNum: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  paymentLine: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFF4F1',
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  statusList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusOption: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusOptionActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  statusOptionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statusOptionTextActive: {
    color: '#FFFFFF',
  },
  noteInput: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13.5,
    color: COLORS.text,
    marginTop: 12,
  },
  updateBtn: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  updateBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  finalizedHint: {
    marginTop: 10,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  custName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  custLine: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  custNote: {
    marginTop: 6,
    fontSize: 12.5,
    color: COLORS.primary,
    fontStyle: 'italic',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 6,
  },
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#EEF4F0',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemMeta: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
