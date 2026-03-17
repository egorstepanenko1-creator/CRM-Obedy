/**
 * Меню на день. Обновляйте при смене меню.
 * Позиции 1–2: суп, 3–4: горячее, 5–6: салат, 7–9: допы.
 * BASE_COMBO_PRICE — цена одного комбо (суп + горячее + салат).
 */
export const BASE_COMBO_PRICE = 330;

export const MENU_ITEMS = {
  1: { name: 'Суп гороховый', category: 'soup' },
  2: { name: 'Суп рыбный', category: 'soup' },
  3: { name: 'Дранники со сметаной', category: 'main' },
  4: { name: 'Макароны по-флотски', category: 'main' },
  5: { name: 'Салат фасолька', category: 'salad' },
  6: { name: 'Салат печёночный', category: 'salad' },
  7: { name: 'Компот 0,5л', category: 'extra', price: 70 },
  8: { name: 'Каша пшено', category: 'extra', price: 90 },
  9: { name: 'Курник', category: 'extra', price: 100 },
  10: { name: 'Резерв', category: 'extra' },
};
