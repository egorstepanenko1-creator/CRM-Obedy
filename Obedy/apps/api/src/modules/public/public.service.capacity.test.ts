import { CAPACITY_ORDER_STATUSES } from './public.service';
import { OrderStatus } from '@prisma/client';

describe('CAPACITY_ORDER_STATUSES', () => {
  it('includes only NEW and CONFIRMED for capacity calculations', () => {
    expect(CAPACITY_ORDER_STATUSES).toEqual([OrderStatus.NEW, OrderStatus.CONFIRMED]);
  });
});

