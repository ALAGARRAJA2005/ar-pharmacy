import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { getSocket } from '../../services/socket';
import { OrderTimeline } from '../../components/OrderTimeline';
import { StatusBadge } from '../../components/StatusBadge';
import { SupportCard } from '../../components/SupportBar';
import { COLORS } from '../../theme/theme';
import { Order } from '../../types';
import { OrdersStackParamList } from './OrdersScreen';

type Props = NativeStackScreenProps<OrdersStackParamList, 'OrderTracking'>;

export function OrderTrackingScreen({ route }: Props) {
  const { orderId, initialOrder } = route.params;
  const [order, setOrder] = useState<Order | null>(initialOrder || null);
  const [loading, setLoading] = useState(!initialOrder);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await apiClient.get<{ order: Order }>(`/orders/${orderId}`);
      setOrder(res.data.order);
    } catch {
      // ignore transient
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onUpdated = ({ order: updated }: { order: Order }) => {
      if (updated._id === orderId) {
        setOrder(updated);
      }
    };

    socket.on('order:updated', onUpdated);
    return () => {
      socket.off('order:updated', onUpdated);
    };
  }, [orderId]);

  const handleCancelOrder = () => {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this Cash on Delivery order?',
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);
              const res = await apiClient.patch<{ order: Order }>(
                `/orders/${orderId}/cancel`,
                { reason: 'Customer cancelled from mobile app' }
              );
              setOrder(res.data.order);
            } catch (err) {
              Alert.alert('Cannot Cancel', extractErrorMessage(err));
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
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
        <Text style={styles.empty}>Order details unavailable.</Text>
      </View>
    );
  }

  const canCancel = ['Order Placed', 'Order Confirmed'].includes(order.status);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchOrder();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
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

          <View style={styles.paymentRow}>
            <Text style={styles.metaLabel}>Payment Method</Text>
            <Text style={styles.metaValue}>
              Cash on Delivery ({order.paymentStatus})
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Live Delivery Tracking</Text>
        <View style={styles.card}>
          <OrderTimeline
            currentStatus={order.status}
            statusHistory={order.statusHistory}
          />
        </View>

        <Text style={styles.sectionTitle}>Items Ordered</Text>
        <View style={styles.card}>
          {order.items.map((item, idx) => (
            <View key={`${item.product}-${idx}`} style={styles.itemRow}>
              <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemSub}>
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

        <Text style={styles.sectionTitle}>Delivery Address</Text>
        <View style={styles.card}>
          <Text style={styles.addrName}>{order.shippingAddress.fullName}</Text>
          <Text style={styles.addrLine}>{order.shippingAddress.phone}</Text>
          <Text style={styles.addrLine}>{order.shippingAddress.street}</Text>
          <Text style={styles.addrLine}>
            {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
            {order.shippingAddress.postalCode}
          </Text>
          {order.shippingAddress.notes ? (
            <Text style={styles.addrNote}>Note: {order.shippingAddress.notes}</Text>
          ) : null}
        </View>

        {canCancel ? (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancelOrder}
            disabled={cancelling}
          >
            {cancelling ? (
              <ActivityIndicator color={COLORS.danger} />
            ) : (
              <Text style={styles.cancelText}>Cancel Order</Text>
            )}
          </TouchableOpacity>
        ) : null}

        <SupportCard
          title="Need Help With This Order?"
          subtitle="Chat with AR Pharmacy on WhatsApp or call 9843484535"
          whatsappMessage={`Hello AR Pharmacy, I need help with my order ${order.orderNumber} (Status: ${order.status}).`}
        />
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
  empty: {
    color: COLORS.textSecondary,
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
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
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
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFF4F1',
  },
  metaLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 6,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#EEF4F0',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemSub: {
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
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  addrName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  addrLine: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  addrNote: {
    fontSize: 12.5,
    color: COLORS.primary,
    marginTop: 6,
    fontStyle: 'italic',
  },
  cancelBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
});
