export const COLORS = {
  primary: '#0B5335',
  primaryDark: '#083E27',
  primaryLight: '#E7F3ED',
  crossBlue: '#6FB1E4',
  leafGreen: '#13794B',
  background: '#F4F7F5',
  surface: '#FFFFFF',
  inputBg: '#F6F8F7',
  border: '#E1E8E4',
  text: '#132A1E',
  textSecondary: '#5F756A',
  textMuted: '#8B9D93',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  info: '#1D4ED8',
  infoBg: '#DBEAFE',
  purple: '#6D28D9',
  purpleBg: '#EDE9FE',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
};

export const ORDER_STATUS_LIST = [
  'Order Placed',
  'Order Confirmed',
  'Preparing / Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export const ACTIVE_TRACKING_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Preparing / Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
] as const;

export const PRODUCT_CATEGORIES = [
  'All',
  'Medicines',
  'Vitamins & Supplements',
  'First Aid',
  'Personal Care',
  'Baby & Mom',
  'Medical Devices',
] as const;

export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toFixed(2)}`;
}

export function getStatusStyle(status: string): { bg: string; fg: string } {
  switch (status) {
    case 'Order Placed':
      return { bg: COLORS.infoBg, fg: COLORS.info };
    case 'Order Confirmed':
      return { bg: COLORS.purpleBg, fg: COLORS.purple };
    case 'Preparing / Processing':
      return { bg: COLORS.warningBg, fg: COLORS.warning };
    case 'Ready for Delivery':
      return { bg: '#E0F2FE', fg: '#0369A1' };
    case 'Out for Delivery':
      return { bg: '#FEF9C3', fg: '#A16207' };
    case 'Delivered':
      return { bg: COLORS.successBg, fg: COLORS.success };
    case 'Cancelled':
      return { bg: COLORS.dangerBg, fg: COLORS.danger };
    default:
      return { bg: COLORS.inputBg, fg: COLORS.textSecondary };
  }
}
