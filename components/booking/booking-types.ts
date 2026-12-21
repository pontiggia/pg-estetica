import type { TreatmentPrice } from '@/lib/pricing';
import type { Promotion, Treatment } from '@/lib/types';

export type BookingStep = 'treatments' | 'schedule' | 'confirm' | 'done';

/** A treatment with the price to show for it and the promo behind that price */
export interface PricedTreatment {
  treatment: Treatment;
  price: TreatmentPrice;
  promo: Promotion | null;
}

/** Sum of the prices that are known; `partial` when some have no price */
export interface Total {
  amount: number;
  listAmount: number;
  partial: boolean;
  hasAnyPrice: boolean;
}

export function totalOf(items: PricedTreatment[]): Total {
  let amount = 0;
  let listAmount = 0;
  let partial = false;
  let hasAnyPrice = false;
  for (const { price } of items) {
    if (price.unitPrice === null || price.listPrice === null) {
      partial = true;
      continue;
    }
    hasAnyPrice = true;
    amount += price.unitPrice;
    listAmount += price.listPrice;
  }
  return { amount, listAmount, partial, hasAnyPrice };
}
