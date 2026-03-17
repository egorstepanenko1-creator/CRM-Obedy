/**
 * Конфигурация клиентского приложения.
 * API_URL — адрес CRM backend (obedy-crm).
 * ORDER_CLOSE_HOUR — час закрытия приёма заказов (локальное время).
 * TIMER_ENABLED — пока false: таймер в режиме ожидания, приём не блокируется.
 */
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
export const ORDER_CLOSE_HOUR = 21;
export const TIMER_ENABLED = false;
