export type UserRole = 'user' | 'admin';

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  landmark?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: Address;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  dosageForm: string;
  requiresPrescription: boolean;
  imageUrl: string;
  imagePublicId?: string;
  stock: number;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotal: number;
  totalItems: number;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Preparing / Processing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItemSnapshot {
  product: string;
  name: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  note: string;
  updatedBy?: string;
  timestamp: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  notes?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  user: string | { _id: string; name: string; email: string; phone?: string };
  items: OrderItemSnapshot[];
  totalAmount: number;
  paymentMethod: 'COD';
  paymentStatus: 'Pending' | 'Collected' | 'Cancelled';
  shippingAddress: ShippingAddress;
  status: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminStats {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}
