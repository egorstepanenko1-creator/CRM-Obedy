/**
 * Minimal tests for VK brain: intent detection and contact parsing.
 * No DB required; pure functions only.
 */

import { detectIntent, parseContactFromText, maskForLog } from './vkBrain';

describe('detectIntent', () => {
  it('returns ORDER_FLOW when payload has action select_slot', () => {
    expect(detectIntent('', { action: 'select_slot', slot: 'today' })).toBe('ORDER_FLOW');
  });

  it('returns ORDER_FLOW when payload has action add_dish', () => {
    expect(detectIntent('', { action: 'add_dish', dishId: 'dish-1' })).toBe('ORDER_FLOW');
  });

  it('returns MENU_REQUEST for menu keywords', () => {
    expect(detectIntent('что сегодня в меню')).toBe('MENU_REQUEST');
    expect(detectIntent('меню')).toBe('MENU_REQUEST');
  });

  it('returns COMPLAINT for complaint keywords', () => {
    expect(detectIntent('плохо отравился')).toBe('COMPLAINT');
    expect(detectIntent('не привезли заказ')).toBe('COMPLAINT');
  });

  it('returns SUBSCRIPTION_INFO for subscription keywords', () => {
    expect(detectIntent('расскажи про подписку')).toBe('SUBSCRIPTION_INFO');
  });

  it('returns HELP for help keywords', () => {
    expect(detectIntent('как оформить заказ')).toBe('HELP');
  });

  it('returns ABOUT for about keywords', () => {
    expect(detectIntent('о нас')).toBe('ABOUT');
  });

  it('returns MENU_REQUEST for short greeting', () => {
    expect(detectIntent('привет')).toBe('MENU_REQUEST');
  });

  it('returns QUESTION for unknown text', () => {
    expect(detectIntent('какой-то произвольный вопрос')).toBe('QUESTION');
  });
});

describe('parseContactFromText', () => {
  it('parses phone, name, address from one line', () => {
    const r = parseContactFromText('79991234567 Иван ул. Ленина 1');
    expect(r).not.toBeNull();
    expect(r!.phone).toBe('+79991234567');
    expect(r!.name).toBe('Иван');
    expect(r!.address).toBe('ул. Ленина 1');
  });

  it('returns null when no phone', () => {
    expect(parseContactFromText('Иван ул. Ленина 1')).toBeNull();
  });

  it('returns null when address too short', () => {
    expect(parseContactFromText('79991234567 Иван ул')).toBeNull();
  });
});

describe('maskForLog', () => {
  it('masks long digit sequences', () => {
    expect(maskForLog('79991234567')).toMatch(/\d{3}\*+\d{4}/);
  });

  it('truncates to 200 chars', () => {
    const long = 'a'.repeat(300);
    expect(maskForLog(long).length).toBe(200);
  });
});
