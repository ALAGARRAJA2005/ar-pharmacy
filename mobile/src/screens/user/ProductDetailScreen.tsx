import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCart } from '../../context/CartContext';
import { SupportCard } from '../../components/SupportBar';
import { COLORS } from '../../theme/theme';
import { ShopStackParamList } from './ShopScreen';

type Props = NativeStackScreenProps<ShopStackParamList, 'ProductDetail'>;

export function ProductDetailScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const outOfStock = product.stock <= 0 || !product.isAvailable;

  const handleAdd = async () => {
    try {
      setAdding(true);
      await addToCart(product._id, quantity);
      Alert.alert('Added to Cart', `${quantity} x ${product.name} added to your cart.`, [
        { text: 'Continue Shopping', onPress: () => navigation.goBack() },
        { text: 'OK' },
      ]);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to add to cart');
    } finally {
      setAdding(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Image source={{ uri: product.imageUrl }} style={styles.heroImage} />

        <View style={styles.content}>
          <View style={styles.badges}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
            {product.requiresPrescription ? (
              <View style={styles.rxBadge}>
                <Text style={styles.rxText}>Prescription Item</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.meta}>
            {product.brand} • {product.dosageForm}
          </Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{product.price.toFixed(2)}</Text>
            <View
              style={[
                styles.stockPill,
                { backgroundColor: outOfStock ? COLORS.dangerBg : COLORS.successBg },
              ]}
            >
              <Text
                style={[
                  styles.stockText,
                  { color: outOfStock ? COLORS.danger : COLORS.success },
                ]}
              >
                {outOfStock ? 'Out of Stock' : `In Stock (${product.stock} left)`}
              </Text>
            </View>
          </View>

          <View style={styles.codBox}>
            <Ionicons name="cash-outline" size={18} color={COLORS.primary} />
            <Text style={styles.codText}>
              Available for Cash on Delivery (COD)
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Product Description</Text>
          <Text style={styles.description}>{product.description}</Text>

          <SupportCard
            title="Have a Doubt About This Item?"
            subtitle="Ask our pharmacist on WhatsApp or call 9843484535"
            whatsappMessage={`Hello AR Pharmacy, I have a question about "${product.name}" (₹${product.price.toFixed(2)}).`}
          />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.stepper}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={outOfStock}
          >
            <Ionicons name="remove" size={18} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.qtyText}>{quantity}</Text>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
            disabled={outOfStock}
          >
            <Ionicons name="add" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
          onPress={handleAdd}
          disabled={outOfStock || adding}
        >
          {adding ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.addBtnText}>
              {outOfStock
                ? 'Unavailable'
                : `Add to Cart • ₹${(product.price * quantity).toFixed(2)}`}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scroll: {
    paddingBottom: 24,
  },
  heroImage: {
    width: '100%',
    height: 290,
    backgroundColor: '#EEF4F0',
    resizeMode: 'cover',
  },
  content: {
    padding: 18,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  categoryBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  rxBadge: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rxText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '700',
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  meta: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  price: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.primary,
  },
  stockPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stockText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  codBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  codText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 20,
    marginBottom: 6,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: COLORS.textSecondary,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    height: 48,
  },
  stepBtn: {
    padding: 8,
  },
  qtyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    minWidth: 26,
    textAlign: 'center',
  },
  addBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
