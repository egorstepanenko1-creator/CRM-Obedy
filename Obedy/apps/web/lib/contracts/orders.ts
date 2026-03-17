/**
 * Orders contract — types for order creation and list.
 * Backend defines the rules; frontend only sends and displays.
 */

export interface CreateOrderBody {
  cityId: string;
  slotId: string;
  deliveryDate: string;
  customerName: string;
  phone: string;
  address: string;
  comment?: string;
  items: { dishId: string; qty: number }[];
  applyBoxPricing?: boolean;
  companyId?: string;
  companySlug?: string;
}

export interface CreateOrderResponse {
  ok: true;
  orderId: string;
  currentStreak?: number;
}

export type OrderStatusUI =
  | "NEW"
  | "CONFIRMED"
  | "COOKING"
  | "READY"
  | "DELIVERING"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderItemUI {
  id: string;
  dishId: string;
  name: string;
  category: string;
  quantity: number;
}

export interface OrderListItemUI {
  id: string;
  status: OrderStatusUI;
  deliveryDate: string;
  deliverySlotLabel: string;
  totalPrice: number;
  items: OrderItemUI[];
  createdAt: string;
}
