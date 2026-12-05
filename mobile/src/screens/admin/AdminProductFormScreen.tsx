import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { API_URL } from '../../config/api';
import {
  apiClient,
  extractErrorMessage,
  TOKEN_STORAGE_KEY,
} from '../../services/apiClient';
import { COLORS, PRODUCT_CATEGORIES } from '../../theme/theme';
import { AdminProductsStackParamList } from './AdminProductsScreen';

type Props = NativeStackScreenProps<AdminProductsStackParamList, 'AdminProductForm'>;

const SELECTABLE_CATEGORIES = PRODUCT_CATEGORIES.filter((c) => c !== 'All');

function uploadMultipartWithXHR(
  url: string,
  method: 'POST' | 'PUT',
  token: string | null,
  formData: FormData
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    xhr.timeout = 30000;

    xhr.onload = () => {
      let parsed: { message?: string } = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        // ignore JSON parse failure
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(parsed);
      } else {
        reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading product image.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Image upload timed out. Please try again.'));
    };

    xhr.send(formData);
  });
}

export function AdminProductFormScreen({ route, navigation }: Props) {
  const editingProduct = route.params?.product;
  const isEditing = Boolean(editingProduct);

  const [name, setName] = useState(editingProduct?.name || '');
  const [description, setDescription] = useState(editingProduct?.description || '');
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : ''
  );
  const [stock, setStock] = useState(
    editingProduct ? String(editingProduct.stock) : '20'
  );
  const [category, setCategory] = useState(
    editingProduct?.category || 'Medicines'
  );
  const [brand, setBrand] = useState(editingProduct?.brand || 'AR Care');
  const [dosageForm, setDosageForm] = useState(
    editingProduct?.dosageForm || 'Standard Pack'
  );
  const [requiresPrescription, setRequiresPrescription] = useState(
    editingProduct?.requiresPrescription || false
  );
  const [isAvailable, setIsAvailable] = useState(
    editingProduct ? editingProduct.isAvailable : true
  );
  const [imageUrl, setImageUrl] = useState(editingProduct?.imageUrl || '');
  const [pickedAsset, setPickedAsset] = useState<ImagePicker.ImagePickerAsset | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access to upload a product image.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets.length > 0) {
      setPickedAsset(result.assets[0]);
    }
  };

  const handleSave = async () => {
    const numPrice = Number(price.trim());
    const numStock = Number(stock.trim());

    if (!name.trim() || !description.trim()) {
      Alert.alert('Validation Error', 'Product name and description are required.');
      return;
    }
    if (!price.trim() || Number.isNaN(numPrice) || numPrice < 0) {
      Alert.alert('Validation Error', 'Enter a valid non-negative price in ₹.');
      return;
    }
    if (!stock.trim() || Number.isNaN(numStock) || numStock < 0) {
      Alert.alert('Validation Error', 'Enter a valid non-negative stock quantity.');
      return;
    }
    if (!pickedAsset && !imageUrl.trim()) {
      Alert.alert(
        'Image Required',
        'Please pick a product image from your gallery or enter an image URL.'
      );
      return;
    }

    try {
      setSaving(true);

      if (pickedAsset) {
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('description', description.trim());
        formData.append('price', String(numPrice));
        formData.append('stock', String(numStock));
        formData.append('category', category);
        formData.append('brand', brand.trim() || 'AR Pharmacy');
        formData.append('dosageForm', dosageForm.trim() || 'Standard Pack');
        formData.append('requiresPrescription', String(requiresPrescription));
        formData.append('isAvailable', String(isAvailable));

        if (Platform.OS === 'web' && pickedAsset.file) {
          formData.append('image', pickedAsset.file);
        } else {
          const uri = pickedAsset.uri;
          const filename = pickedAsset.fileName || `product-${Date.now()}.jpg`;
          const mimeType = pickedAsset.mimeType || 'image/jpeg';
          formData.append('image', {
            uri,
            name: filename,
            type: mimeType,
          } as unknown as Blob);
        }

        const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        const endpoint =
          isEditing && editingProduct
            ? `${API_URL}/products/${editingProduct._id}`
            : `${API_URL}/products`;

        await uploadMultipartWithXHR(
          endpoint,
          isEditing && editingProduct ? 'PUT' : 'POST',
          token,
          formData
        );
      } else {
        const payload = {
          name: name.trim(),
          description: description.trim(),
          price: numPrice,
          stock: numStock,
          category,
          brand: brand.trim() || 'AR Pharmacy',
          dosageForm: dosageForm.trim() || 'Standard Pack',
          requiresPrescription,
          isAvailable,
          imageUrl: imageUrl.trim(),
        };

        if (isEditing && editingProduct) {
          await apiClient.put(`/products/${editingProduct._id}`, payload);
        } else {
          await apiClient.post('/products', payload);
        }
      }

      Alert.alert(
        'Success',
        isEditing ? 'Product updated successfully.' : 'Product added successfully.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert('Save Failed', extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const previewUri = pickedAsset?.uri || imageUrl.trim();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>Product Image</Text>
        <View style={styles.imageCard}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholderBox}>
              <Ionicons name="image-outline" size={38} color={COLORS.textMuted} />
              <Text style={styles.placeholderText}>No image selected</Text>
            </View>
          )}

          <TouchableOpacity style={styles.pickBtn} onPress={pickImage}>
            <Ionicons name="cloud-upload-outline" size={18} color="#FFFFFF" />
            <Text style={styles.pickText}>
              {pickedAsset ? 'Change Selected Image' : 'Pick Image from Device'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.orText}>Or paste direct Image URL</Text>
          <TextInput
            style={styles.input}
            value={imageUrl}
            onChangeText={setImageUrl}
            placeholder="https://..."
            autoCapitalize="none"
          />
        </View>

        <Text style={styles.sectionTitle}>Product Details</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Product Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g., Vitamin C 1000mg"
          />

          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Dosage, benefits, active ingredients..."
            multiline
            numberOfLines={4}
          />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Price (₹) *</Text>
              <TextInput
                style={styles.input}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                placeholder="199.00"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Stock Quantity *</Text>
              <TextInput
                style={styles.input}
                value={stock}
                onChangeText={setStock}
                keyboardType="number-pad"
                placeholder="50"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Brand</Text>
              <TextInput
                style={styles.input}
                value={brand}
                onChangeText={setBrand}
                placeholder="AR Care"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Pack / Form</Text>
              <TextInput
                style={styles.input}
                value={dosageForm}
                onChangeText={setDosageForm}
                placeholder="30 Tablets"
              />
            </View>
          </View>

          <Text style={styles.label}>Category</Text>
          <View style={styles.catGrid}>
            {SELECTABLE_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, selected && styles.catChipSelected]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      selected && styles.catChipTextSelected,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Available in Storefront</Text>
            <Switch
              value={isAvailable}
              onValueChange={setIsAvailable}
              trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
              thumbColor={isAvailable ? COLORS.primary : '#64748B'}
            />
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Requires Prescription (Rx)</Text>
            <Switch
              value={requiresPrescription}
              onValueChange={setRequiresPrescription}
              trackColor={{ false: '#CBD5E1', true: '#FDE68A' }}
              thumbColor={requiresPrescription ? COLORS.warning : '#64748B'}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveText}>
              {isEditing ? 'Save Changes' : 'Add Product to Catalog'}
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
    paddingBottom: 36,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 6,
  },
  imageCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 12,
    backgroundColor: '#EEF4F0',
    resizeMode: 'cover',
  },
  placeholderBox: {
    height: 150,
    borderRadius: 12,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: COLORS.textMuted,
    marginTop: 6,
    fontSize: 13,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    height: 44,
    borderRadius: 12,
    marginTop: 12,
  },
  pickText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  orText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginVertical: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 10,
    marginBottom: 5,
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
  textArea: {
    height: 92,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextSelected: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EFF4F1',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryDark,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
