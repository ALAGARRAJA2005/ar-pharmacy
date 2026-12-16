import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TextInput,
  TouchableOpacity,
  Switch,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { COLORS } from '../../theme/theme';
import { Product } from '../../types';

export type AdminProductsStackParamList = {
  AdminProductsList: undefined;
  AdminProductForm: { product?: Product } | undefined;
};

type Props = NativeStackScreenProps<AdminProductsStackParamList, 'AdminProductsList'>;

export function AdminProductsScreen({ navigation }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await apiClient.get<{ products: Product[] }>('/products', {
        params: {
          includeUnavailable: 'true',
          q: search.trim() || undefined,
          limit: 100,
        },
      });
      setProducts(res.data.products || []);
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  const toggleAvailability = async (product: Product, nextVal: boolean) => {
    try {
      const res = await apiClient.patch<{ product: Product }>(
        `/products/${product._id}/availability`,
        { isAvailable: nextVal }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.data.product : p))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const adjustStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      const res = await apiClient.patch<{ product: Product }>(
        `/products/${product._id}/availability`,
        { stock: nextStock }
      );
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.data.product : p))
      );
    } catch (err) {
      Alert.alert('Error', extractErrorMessage(err));
    }
  };

  const confirmDelete = (product: Product) => {
    Alert.alert('Delete Product', `Permanently delete "${product.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(`/products/${product._id}`);
            setProducts((prev) => prev.filter((p) => p._id !== product._id));
          } catch (err) {
            Alert.alert('Error', extractErrorMessage(err));
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Product }) => (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
        <View style={{ flex: 1 }}>
          <Text style={styles.catLabel}>{item.category}</Text>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.price}>₹{item.price.toFixed(2)}</Text>
        </View>
        <View style={styles.switchWrap}>
          <Text style={styles.availLabel}>
            {item.isAvailable ? 'Available' : 'Hidden'}
          </Text>
          <Switch
            value={item.isAvailable}
            onValueChange={(val) => toggleAvailability(item, val)}
            trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
            thumbColor={item.isAvailable ? COLORS.primary : '#64748B'}
          />
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.stockCtrl}>
          <Text style={styles.stockLabel}>Stock:</Text>
          <TouchableOpacity
            style={styles.stockBtn}
            onPress={() => adjustStock(item, -1)}
          >
            <Ionicons name="remove" size={15} color={COLORS.text} />
          </TouchableOpacity>
          <Text
            style={[
              styles.stockVal,
              item.stock <= 5 && { color: COLORS.danger },
            ]}
          >
            {item.stock}
          </Text>
          <TouchableOpacity
            style={styles.stockBtn}
            onPress={() => adjustStock(item, 1)}
          >
            <Ionicons name="add" size={15} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.actionBtns}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate('AdminProductForm', { product: item })}
          >
            <Ionicons name="create-outline" size={16} color={COLORS.primary} />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.delBtn}
            onPress={() => confirmDelete(item)}
          >
            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Manage Products</Text>
        <TouchableOpacity
          style={styles.addHeaderBtn}
          onPress={() => navigation.navigate('AdminProductForm')}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addHeaderText}>New Item</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search inventory..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={loadProducts}
        />
      </View>

      {loading && products.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadProducts();
              }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No products in catalog</Text>
              <Text style={styles.emptySub}>Tap "New Item" to add your first product.</Text>
            </View>
          }
        />
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addHeaderText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 13,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#EEF4F0',
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  name: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },
  switchWrap: {
    alignItems: 'center',
  },
  availLabel: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFF4F1',
  },
  stockCtrl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  stockBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 24,
    textAlign: 'center',
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  delBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: COLORS.dangerBg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 64,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
