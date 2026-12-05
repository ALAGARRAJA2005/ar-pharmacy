import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { COLORS } from '../../theme/theme';
import { Order } from '../../types';
import { CartStackParamList } from './CartScreen';

type Props = NativeStackScreenProps<CartStackParamList, 'Checkout'>;

export function CheckoutScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.address?.street || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [stateVal, setStateVal] = useState(user?.address?.state || '');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '');
  const [notes, setNotes] = useState(user?.address?.landmark || '');
  const [placing, setPlacing] = useState(false);

  const handlePlaceOrder = async () => {
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !street.trim() ||
      !city.trim() ||
      !stateVal.trim() ||
      !postalCode.trim()
    ) {
      Alert.alert('Missing Details', 'Please complete all required delivery address fields.');
      return;
    }

    try {
      setPlacing(true);
      const res = await apiClient.post<{ order: Order }>('/orders', {
        paymentMethod: 'COD',
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateVal.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim(),
        },
      });

      await refreshCart();
      Alert.alert(
        'Order Placed!',
        `Order ${res.data.order.orderNumber} has been placed with Cash on Delivery. Track it in the Orders tab.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.popToTop(),
          },
        ]
      );
    } catch (err) {
      Alert.alert('Checkout Failed', extractErrorMessage(err, 'Could not place order'));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>Delivery Address</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Recipient Full Name *</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="John Doe"
          />

          <Text style={styles.label}>Phone Number *</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+1 555 0199"
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Street Address *</Text>
          <TextInput
            style={styles.input}
            value={street}
            onChangeText={setStreet}
            placeholder="House no., Street name, Apt"
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>City *</Text>
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="City"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>State *</Text>
              <TextInput
                style={styles.input}
                value={stateVal}
                onChangeText={setStateVal}
                placeholder="State"
              />
            </View>
          </View>

          <Text style={styles.label}>Postal Code *</Text>
          <TextInput
            style={styles.input}
            value={postalCode}
            onChangeText={setPostalCode}
            placeholder="Postal / ZIP Code"
          />

          <Text style={styles.label}>Delivery Notes (Optional)</Text>
          <TextInput
            style={styles.input}
            value={notes}
            onChangeText={setNotes}
            placeholder="Landmark, gate code, etc."
          />
        </View>

        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.codCard}>
          <View style={styles.codHeader}>
            <View style={styles.radioSelected}>
              <View style={styles.radioDot} />
            </View>
            <Ionicons name="cash" size={22} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.codTitle}>Cash on Delivery (COD)</Text>
              <Text style={styles.codSub}>
                Pay in cash when your pharmacy order arrives. (Only payment method accepted)
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Order Summary</Text>
        <View style={styles.card}>
          {cart.items.map((item) => (
            <View key={item.product._id} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.quantity}x {item.product.name}
              </Text>
              <Text style={styles.itemPrice}>₹{item.lineTotal.toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.itemRow}>
            <Text style={styles.totalLabel}>Total Payable on Delivery</Text>
            <Text style={styles.totalValue}>₹{cart.subtotal.toFixed(2)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.placeBtn, placing && { opacity: 0.7 }]}
          onPress={handlePlaceOrder}
          disabled={placing || cart.items.length === 0}
        >
          {placing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.placeBtnText}>
              Place COD Order (₹{cart.subtotal.toFixed(2)})
            </Text>
          )}
        </TouchableOpacity>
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
    paddingBottom: 34,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: COLORS.text,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  codCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    marginBottom: 14,
  },
  codHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  codTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  codSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
    gap: 10,
  },
  itemName: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.text,
  },
  itemPrice: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  placeBtn: {
    backgroundColor: COLORS.primary,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  placeBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
