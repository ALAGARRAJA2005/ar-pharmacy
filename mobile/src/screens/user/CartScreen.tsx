import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCart } from '../../context/CartContext';
import { COLORS } from '../../theme/theme';
import { CartItem } from '../../types';

export type CartStackParamList = {
  CartHome: undefined;
  Checkout: undefined;
};

type Props = NativeStackScreenProps<CartStackParamList, 'CartHome'>;

export function CartScreen({ navigation }: Props) {
  const { cart, loading, refreshCart, updateQuantity, removeFromCart } = useCart();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleQtyChange = async (item: CartItem, nextQty: number) => {
    try {
      setBusyId(item.product._id);
      await updateQuantity(item.product._id, nextQty);
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = (item: CartItem) => {
    Alert.alert('Remove Item', `Remove ${item.product.name} from cart?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusyId(item.product._id);
            await removeFromCart(item.product._id);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Unable to remove');
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: CartItem }) => {
    const busy = busyId === item.product._id;
    return (
      <View style={styles.card}>
        <Image source={{ uri: item.product.imageUrl }} style={styles.thumb} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>
            {item.product.name}
          </Text>
          <Text style={styles.unitPrice}>
            ₹{item.product.price.toFixed(2)} • {item.product.dosageForm}
          </Text>

          <View style={styles.controlsRow}>
            <View style={styles.stepper}>
              <TouchableOpacity
                style={styles.stepBtn}
                disabled={busy}
                onPress={() => handleQtyChange(item, item.quantity - 1)}
              >
                <Ionicons name="remove" size={16} color={COLORS.text} />
              </TouchableOpacity>
              {busy ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.qty}>{item.quantity}</Text>
              )}
              <TouchableOpacity
                style={styles.stepBtn}
                disabled={busy}
                onPress={() => handleQtyChange(item, item.quantity + 1)}
              >
                <Ionicons name="add" size={16} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.lineTotal}>₹{item.lineTotal.toFixed(2)}</Text>

            <TouchableOpacity onPress={() => handleRemove(item)} disabled={busy}>
              <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Shopping Cart</Text>
        <Text style={styles.count}>{cart.totalItems} item(s)</Text>
      </View>

      {loading && cart.items.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={cart.items}
          keyExtractor={(item) => item.product._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          onRefresh={refreshCart}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="cart-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Your cart is empty</Text>
              <Text style={styles.emptySub}>
                Browse medicines and wellness products in the Shop tab to add items.
              </Text>
            </View>
          }
        />
      )}

      {cart.items.length > 0 ? (
        <View style={styles.summaryBar}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>₹{cart.subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery & Payment</Text>
            <Text style={styles.codTag}>FREE • Cash on Delivery Only</Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => navigation.navigate('Checkout')}
          >
            <Text style={styles.checkoutText}>
              Proceed to COD Checkout (₹{cart.subtotal.toFixed(2)})
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  count: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  thumb: {
    width: 82,
    height: 82,
    borderRadius: 12,
    backgroundColor: '#EEF4F0',
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  unitPrice: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 4,
    height: 34,
  },
  stepBtn: {
    padding: 6,
  },
  qty: {
    minWidth: 24,
    textAlign: 'center',
    fontWeight: '700',
    color: COLORS.text,
  },
  lineTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 72,
    paddingHorizontal: 28,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  summaryBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  codTag: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    height: 50,
    borderRadius: 14,
    marginTop: 10,
  },
  checkoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
