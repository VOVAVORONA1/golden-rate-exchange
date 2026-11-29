import { describe, expect, it } from 'vitest';
import { conversion, type Quote } from './currency';
const quotes: Quote[] = [
  { code: 'USD', buy: 44.8, sell: 45.4, official: 45.0165, change: 0 },
  { code: 'EUR', buy: 48.9, sell: 49.9, official: 49.3532, change: 0 },
  { code: 'GBP', buy: null, sell: null, official: 59.0948, change: null },
  { code: 'RUB', buy: null, sell: null, official: null, change: null },
];
describe('Currency rules', () => {
  it('converts the requested example 100 USD to UAH using buy rates', () => expect(conversion(100,'USD','UAH','buy',quotes)).toBe(4480));
  it('selects the actual sell rate rather than an official quote', () => expect(conversion(100,'USD','UAH','sell',quotes)).toBe(4540));
  it('converts UAH to foreign currency by dividing by the selected rate', () => expect(conversion(4990,'UAH','EUR','sell',quotes)).toBe(100));
  it('never invents a buy rate when only an official quote exists', () => expect(conversion(100,'GBP','UAH','buy',quotes)).toBeNull());
  it('allows separately selected official rates', () => expect(conversion(100,'GBP','UAH','official',quotes)).toBe(5909.48));
  it('rejects negative sums', () => expect(conversion(-100,'USD','UAH','buy',quotes)).toBeNull());
  it('never invents missing RUB quotes', () => expect(conversion(100,'RUB','UAH','official',quotes)).toBeNull());
});