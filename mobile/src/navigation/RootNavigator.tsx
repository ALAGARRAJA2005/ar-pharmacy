import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Vibration,
  AppState,
} from 'react-native';
import {
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { apiClient } from '../services/apiClient';
import { getSocket } from '../services/socket';
import {
  initOrderNotifications,
  triggerOrderNotification,
} from '../services/notifications';
import { BrandLogo } from '../components/BrandLogo';
import { COLORS } from '../theme/theme';
import { Order } from '../types';

import { AuthScreen, AuthStackParamList } from '../screens/auth/AuthScreen';
import { AdminLoginScreen } from '../screens/auth/AdminLoginScreen';

import { ShopScreen, ShopStackParamList } from '../screens/user/ShopScreen';
import { ProductDetailScreen } from '../screens/user/ProductDetailScreen';
import { CartScreen, CartStackParamList } from '../screens/user/CartScreen';
import { CheckoutScreen } from '../screens/user/CheckoutScreen';
import { OrdersScreen, OrdersStackParamList } from '../screens/user/OrdersScreen';
import { OrderTrackingScreen } from '../screens/user/OrderTrackingScreen';
import { ProfileScreen } from '../screens/user/ProfileScreen';

import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import {
  AdminProductsScreen,
  AdminProductsStackParamList,
} from '../screens/admin/AdminProductsScreen';
import { AdminProductFormScreen } from '../screens/admin/AdminProductFormScreen';
import {
  AdminOrdersScreen,
  AdminOrdersStackParamList,
} from '../screens/admin/AdminOrdersScreen';
import { AdminOrderDetailScreen } from '../screens/admin/AdminOrderDetailScreen';
import { AdminAccountScreen } from '../screens/admin/AdminAccountScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const ShopStack = createNativeStackNavigator<ShopStackParamList>();
const CartStack = createNativeStackNavigator<CartStackParamList>();
const OrdersStack = createNativeStackNavigator<OrdersStackParamList>();
const UserTabs = createBottomTabNavigator();

const AdminProductsStack = createNativeStackNavigator<AdminProductsStackParamList>();
const AdminOrdersStack = createNativeStackNavigator<AdminOrdersStackParamList>();
const AdminTabs = createBottomTabNavigator();

function ShopStackNavigator() {
  return (
    <ShopStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <ShopStack.Screen
        name="ShopHome"
        component={ShopScreen}
        options={{ headerShown: false }}
      />
      <ShopStack.Screen
        name="ProductDetail"
        component={ProductDetailScreen}
        options={{ title: 'Product Details' }}
      />
    </ShopStack.Navigator>
  );
}

function CartStackNavigator() {
  return (
    <CartStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <CartStack.Screen
        name="CartHome"
        component={CartScreen}
        options={{ headerShown: false }}
      />
      <CartStack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{ title: 'Cash on Delivery Checkout' }}
      />
    </CartStack.Navigator>
  );
}

function OrdersStackNavigator() {
  return (
    <OrdersStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <OrdersStack.Screen
        name="OrdersHome"
        component={OrdersScreen}
        options={{ headerShown: false }}
      />
      <OrdersStack.Screen
        name="OrderTracking"
        component={OrderTrackingScreen}
        options={{ title: 'Track Order' }}
      />
    </OrdersStack.Navigator>
  );
}

function UserTabNavigator({
  onNavigateToOrder,
}: {
  onNavigateToOrder: (orderId: string) => void;
}) {
  const { cart } = useCart();
  const statusMapRef = useRef<Map<string, string>>(new Map());
  const initializedRef = useRef(false);

  const notifyOrderUpdate = useCallback((order: Order) => {
    try {
      Vibration.vibrate([0, 200, 120, 200]);
    } catch {
      // ignore on web
    }
    triggerOrderNotification({
      title: `Order Update • ${order.orderNumber}`,
      body: `Your order status is now: ${order.status}`,
      data: { orderId: order._id },
    });
  }, []);

  const syncUserOrders = useCallback(async () => {
    try {
      const res = await apiClient.get<{ orders: Order[] }>('/orders/my');
      const orders = res.data.orders || [];
      if (!initializedRef.current) {
        orders.forEach((o) => statusMapRef.current.set(o._id, o.status));
        initializedRef.current = true;
        return;
      }
      for (const order of orders) {
        const prevStatus = statusMapRef.current.get(order._id);
        statusMapRef.current.set(order._id, order.status);
        if (prevStatus && prevStatus !== order.status) {
          notifyOrderUpdate(order);
        }
      }
    } catch {
      // ignore transient poll errors
    }
  }, [notifyOrderUpdate]);

  useEffect(() => {
    initOrderNotifications();
    syncUserOrders();
    const interval = setInterval(syncUserOrders, 10000);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncUserOrders();
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const orderId = response.notification.request.content.data?.orderId as
          | string
          | undefined;
        if (orderId) {
          onNavigateToOrder(orderId);
        }
      }
    );

    const socket = getSocket();
    const onOrderUpdated = ({ order }: { order: Order }) => {
      if (!order?._id) return;
      const prevStatus = statusMapRef.current.get(order._id);
      statusMapRef.current.set(order._id, order.status);
      if (prevStatus !== order.status) {
        notifyOrderUpdate(order);
      }
    };

    if (socket) {
      socket.on('order:updated', onOrderUpdated);
    }

    return () => {
      clearInterval(interval);
      appStateSub.remove();
      responseSub.remove();
      if (socket) {
        socket.off('order:updated', onOrderUpdated);
      }
    };
  }, [syncUserOrders, notifyOrderUpdate, onNavigateToOrder]);

  return (
    <UserTabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          borderTopColor: COLORS.border,
          backgroundColor: COLORS.surface,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'storefront-outline';
          if (route.name === 'ShopTab') {
            iconName = focused ? 'storefront' : 'storefront-outline';
          } else if (route.name === 'CartTab') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === 'OrdersTab') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <UserTabs.Screen
        name="ShopTab"
        component={ShopStackNavigator}
        options={{ title: 'Shop' }}
      />
      <UserTabs.Screen
        name="CartTab"
        component={CartStackNavigator}
        options={{
          title: 'Cart',
          tabBarBadge: cart.totalItems > 0 ? cart.totalItems : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.primary },
        }}
      />
      <UserTabs.Screen
        name="OrdersTab"
        component={OrdersStackNavigator}
        options={{ title: 'Orders' }}
      />
      <UserTabs.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </UserTabs.Navigator>
  );
}

function AdminProductsStackNavigator() {
  return (
    <AdminProductsStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <AdminProductsStack.Screen
        name="AdminProductsList"
        component={AdminProductsScreen}
        options={{ headerShown: false }}
      />
      <AdminProductsStack.Screen
        name="AdminProductForm"
        component={AdminProductFormScreen}
        options={({ route }) => ({
          title: route.params?.product ? 'Edit Product' : 'Add New Product',
        })}
      />
    </AdminProductsStack.Navigator>
  );
}

function AdminOrdersStackNavigator() {
  return (
    <AdminOrdersStack.Navigator
      screenOptions={{
        headerTintColor: COLORS.primary,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <AdminOrdersStack.Screen
        name="AdminOrdersList"
        component={AdminOrdersScreen}
        options={{ headerShown: false }}
      />
      <AdminOrdersStack.Screen
        name="AdminOrderDetail"
        component={AdminOrderDetailScreen}
        options={{ title: 'Manage Order' }}
      />
    </AdminOrdersStack.Navigator>
  );
}

function AdminTabNavigator({
  onNavigateToOrder,
}: {
  onNavigateToOrder: (order: Order) => void;
}) {
  const [unreadOrders, setUnreadOrders] = useState(0);
  const [bannerOrder, setBannerOrder] = useState<Order | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  const notifyNewOrder = useCallback((order: Order) => {
    if (seenIdsRef.current.has(order._id)) return;
    seenIdsRef.current.add(order._id);
    setUnreadOrders((prev) => prev + 1);
    setBannerOrder(order);
    try {
      Vibration.vibrate([0, 250, 150, 250]);
    } catch {
      // Vibration may not be available on web
    }
    triggerOrderNotification({
      title: `New COD Order • ${order.orderNumber}`,
      body: `${order.shippingAddress?.fullName || 'Customer'} ordered ₹${order.totalAmount.toFixed(2)}`,
      data: { orderId: order._id },
    });
  }, []);

  const syncOrders = useCallback(async () => {
    try {
      const res = await apiClient.get<{ orders: Order[] }>('/admin/orders');
      const orders = res.data.orders || [];
      if (!initializedRef.current) {
        orders.forEach((o) => seenIdsRef.current.add(o._id));
        const pendingCount = orders.filter((o) => o.status === 'Order Placed').length;
        if (pendingCount > 0) {
          setUnreadOrders(pendingCount);
        }
        initializedRef.current = true;
        return;
      }
      for (const order of orders) {
        if (!seenIdsRef.current.has(order._id)) {
          notifyNewOrder(order);
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, [notifyNewOrder]);

  useEffect(() => {
    initOrderNotifications();
    syncOrders();
    const interval = setInterval(syncOrders, 8000);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncOrders();
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const orderId = response.notification.request.content.data?.orderId as
          | string
          | undefined;
        if (orderId) {
          setBannerOrder(null);
          setUnreadOrders(0);
          onNavigateToOrder({ _id: orderId } as Order);
        }
      }
    );

    const socket = getSocket();
    const onOrderCreated = ({ order }: { order: Order }) => {
      if (order?._id) {
        notifyNewOrder(order);
      }
    };

    if (socket) {
      socket.on('order:created', onOrderCreated);
      socket.on('connect', syncOrders);
    }

    return () => {
      clearInterval(interval);
      appStateSub.remove();
      responseSub.remove();
      if (socket) {
        socket.off('order:created', onOrderCreated);
        socket.off('connect', syncOrders);
      }
    };
  }, [syncOrders, notifyNewOrder, onNavigateToOrder]);

  return (
    <View style={{ flex: 1 }}>
      {bannerOrder ? (
        <SafeAreaView edges={['top']} style={styles.bannerSafe}>
          <View style={styles.bannerCard}>
            <TouchableOpacity
              style={styles.bannerMain}
              onPress={() => {
                const target = bannerOrder;
                setBannerOrder(null);
                setUnreadOrders(0);
                onNavigateToOrder(target);
              }}
            >
              <View style={styles.bannerIcon}>
                <Ionicons name="notifications" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitle}>
                  New Order! {bannerOrder.orderNumber}
                </Text>
                <Text style={styles.bannerSub} numberOfLines={1}>
                  {bannerOrder.shippingAddress?.fullName || 'Customer'} • ₹
                  {bannerOrder.totalAmount.toFixed(2)} (COD) — Tap to view
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bannerClose}
              onPress={() => setBannerOrder(null)}
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      ) : null}

      <AdminTabs.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: COLORS.primaryDark,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: {
            borderTopColor: COLORS.border,
            backgroundColor: COLORS.surface,
            height: 60,
            paddingBottom: 6,
            paddingTop: 6,
          },
          tabBarIcon: ({ color, size, focused }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'grid-outline';
            if (route.name === 'AdminDashboardTab') {
              iconName = focused ? 'grid' : 'grid-outline';
            } else if (route.name === 'AdminProductsTab') {
              iconName = focused ? 'cube' : 'cube-outline';
            } else if (route.name === 'AdminOrdersTab') {
              iconName = focused ? 'clipboard' : 'clipboard-outline';
            } else if (route.name === 'AdminAccountTab') {
              iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <AdminTabs.Screen
          name="AdminDashboardTab"
          component={AdminDashboardScreen}
          options={{ title: 'Dashboard' }}
        />
        <AdminTabs.Screen
          name="AdminProductsTab"
          component={AdminProductsStackNavigator}
          options={{ title: 'Products' }}
        />
        <AdminTabs.Screen
          name="AdminOrdersTab"
          component={AdminOrdersStackNavigator}
          listeners={{
            tabPress: () => setUnreadOrders(0),
          }}
          options={{
            title: 'Orders',
            tabBarBadge: unreadOrders > 0 ? unreadOrders : undefined,
            tabBarBadgeStyle: { backgroundColor: COLORS.danger },
          }}
        />
        <AdminTabs.Screen
          name="AdminAccountTab"
          component={AdminAccountScreen}
          options={{ title: 'Admin' }}
        />
      </AdminTabs.Navigator>
    </View>
  );
}

function AuthStackNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="AuthHome" component={AuthScreen} />
      <AuthStack.Screen name="AdminLogin" component={AdminLoginScreen} />
    </AuthStack.Navigator>
  );
}

export function RootNavigator() {
  const { user, initializing } = useAuth();
  const navigationRef = useNavigationContainerRef<any>();

  if (initializing) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: COLORS.background,
          gap: 18,
        }}
      >
        <BrandLogo size="lg" showTagline />
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      {!user ? (
        <AuthStackNavigator />
      ) : user.role === 'admin' ? (
        <AdminTabNavigator
          onNavigateToOrder={(order) => {
            navigationRef.navigate('AdminOrdersTab', {
              screen: 'AdminOrderDetail',
              params: { orderId: order._id, initialOrder: order },
            });
          }}
        />
      ) : (
        <UserTabNavigator
          onNavigateToOrder={(orderId) => {
            navigationRef.navigate('OrdersTab', {
              screen: 'OrderTracking',
              params: { orderId },
            });
          }}
        />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bannerSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  bannerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  bannerSub: {
    color: '#D1FAE5',
    fontSize: 12,
    marginTop: 1,
  },
  bannerClose: {
    padding: 6,
  },
});
