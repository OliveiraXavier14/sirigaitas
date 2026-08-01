export type OrderStatus = 'Novo' | 'Em Preparação' | 'Fechado';
export type PaymentStatus = 'Pendente' | 'Pago';
export type PaymentMethod = 'Numerário' | 'MBWay';

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  observation: string;
  delivered: boolean;
  deliveredQuantity?: number; // Delivered units count (0 to quantity)
  isNewItem?: boolean; // Highlight newly added products in Kitchen
}

export interface Order {
  id: string;
  eventId: string;
  orderNumber: number;
  customerName?: string;
  status: OrderStatus;
  urgent: boolean; // true = Normal (Urgente/Padrão), false = Sem Urgência
  pushedToBackAt?: string; // ISO date string when order was pushed to the end of the queue
  items: OrderItem[];
  subtotal: number;
  tip: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  mbwayAccountId?: string;
  mbwayAccountName?: string;
  createdAt: string; // ISO date string
  updatedAt: string;
  closedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  active: boolean;
  isFavorite?: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface MbwayAccount {
  id: string;
  name: string;
  active: boolean;
}

export interface EventItem {
  id: string;
  name: string;
  status: 'active' | 'closed';
  createdAt: string;
  closedAt?: string;
}

export interface AppSettings {
  id?: string;
  pin: string;
  appName: string;
  currentEventId: string;
  soundEnabled: boolean;
}

export type StatPeriod = 'today' | 'yesterday' | 'currentEvent' | 'custom';
