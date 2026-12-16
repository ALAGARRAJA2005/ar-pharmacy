import React, { useState, useCallback, useEffect, memo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { COLORS, PRODUCT_CATEGORIES } from '../../theme/theme';
import { Product } from '../../types';
import { BrandLogo } from '../../components/BrandLogo';
import { SupportFloatingButtons } from '../../components/SupportBar';

export type ShopStackParamList = {
  ShopHome: undefined;
  ProductDetail: { product: Product };
};

type Props = NativeStackScreenProps<ShopStackParamList, 'ShopHome'>;

interface ProductCardProps {
  item: Product;
  isAdding: boolean;
  onPress: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const ProductGridCard = memo(function ProductGridCard({
  item,
  isAdding,
  onPress,
  onQuickAdd,
}: ProductCardProps) {
  const outOfStock = item.stock <= 0 || !item.isAvailable;
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => onPress(item)}
    >
      <View style={styles.imageBox}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.productImage}
          fadeDuration={150}
        />
        {item.requiresPrescription ? (
          <View style={styles.rxBadge}>
            <Text style={styles.rxText}>Rx</Text>
          </View>
        ) : null}
        {outOfStock ? (
          <View style={styles.outOverlay}>
            <Text style={styles.outText}>Out of Stock</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.brandText} numberOfLines={1}>
          {item.brand} • {item.dosageForm}
        </Text>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.price}>₹{item.price.toFixed(2)}</Text>
            <Text style={styles.stockHint}>
              {outOfStock ? 'Unavailable' : `${item.stock} in stock`}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}
            disabled={outOfStock || isAdding}
            onPress={() => onQuickAdd(item)}
          >
            {isAdding ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="add" size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
});

export function ShopScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [addingId, setAddingId] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (queryText = search, categoryText = selectedCategory) => {
      try {
        const res = await apiClient.get<{ products: Product[] }>('/products', {
          params: {
            q: queryText.trim() || undefined,
            category: categoryText !== 'All' ? categoryText : undefined,
          },
        });
        setProducts(res.data.products || []);
      } catch (err) {
        Alert.alert('Error', extractErrorMessage(err, 'Failed to load products'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, selectedCategory]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(search, selectedCategory);
    }, 220);
    return () => clearTimeout(timer);
  }, [search, selectedCategory, fetchProducts]);

  const handleQuickAdd = useCallback(
    async (product: Product) => {
      try {
        setAddingId(product._id);
        await addToCart(product._id, 1);
        Alert.alert('Added to Cart', `${product.name} added to your cart.`);
      } catch (err) {
        Alert.alert('Unable to Add', err instanceof Error ? err.message : 'Try again');
      } finally {
        setAddingId(null);
      }
    },
    [addToCart]
  );

  const handleOpenProduct = useCallback(
    (product: Product) => {
      navigation.navigate('ProductDetail', { product });
    },
    [navigation]
  );

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => (
      <ProductGridCard
        item={item}
        isAdding={addingId === item._id}
        onPress={handleOpenProduct}
        onQuickAdd={handleQuickAdd}
      />
    ),
    [addingId, handleOpenProduct, handleQuickAdd]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <BrandLogo size="sm" showTagline={false} />
        <Text style={styles.greeting}>Hi, {user?.name?.split(' ')[0] || 'Guest'}</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search medicines, vitamins, devices..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.listContent}
          renderItem={renderProduct}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          updateCellsBatchingPeriod={40}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchProducts();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="medkit-outline" size={46} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptySub}>
                Try adjusting your search or category filter.
              </Text>
            </View>
          }
        />
      )}

      <SupportFloatingButtons whatsappMessage="Hello AR Pharmacy, I have a doubt about a medicine or product." />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  greeting: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  categoryRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 115,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  card: {
    width: '48.2%',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E7EFEA',
    overflow: 'hidden',
  },
  imageBox: {
    height: 130,
    backgroundColor: '#EEF4F0',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  rxBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: COLORS.warning,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  rxText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  outOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  cardBody: {
    padding: 11,
  },
  brandText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  productName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 3,
    minHeight: 36,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  stockHint: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 64,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
