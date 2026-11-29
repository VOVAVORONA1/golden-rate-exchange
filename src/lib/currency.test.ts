import { describe, expect, it } from 'vitest';
import { codes, quoteSchema, snapshotSchema, conversion, type Quote } from './currency';
const quotes: Quote[] = [
  { code: 'USD', buy: 44.8, sell: 45.4, official: 45.0165, change: 0 },
  { code: 'EUR', buy: 48.9, sell: 49.9, official: 49.3532, change: 0 },
];
describe('Currency rules', () => {
  it('converts the requested example 100 USD to UAH using buy rates', () => expect(conversion(100,'USD','UAH','buy',quotes)).toBe(4480));
  it('selects the actual sell rate rather than an official quote', () => expect(conversion(100,'USD','UAH','sell',quotes)).toBe(4540));
  it('converts UAH to foreign currency by dividing by the selected rate', () => expect(conversion(4990,'UAH','EUR','sell',quotes)).toBe(100));
  it('never invents a buy rate when only an official quote exists', () => expect(conversion(100,'EUR','UAH','buy',[{ code: 'EUR', buy: null, sell: null, official: 49.3532, change: null }])).toBeNull());
  it('allows separately selected official rates', () => expect(conversion(100,'USD','UAH','official',quotes)).toBe(4501.65));
  it('rejects negative sums', () => expect(conversion(-100,'USD','UAH','buy',quotes)).toBeNull());
  it('removes GBP from supported currencies', () => {
    expect(codes).not.toContain('GBP');
    expect(quoteSchema.safeParse({ ...quotes[0], code: 'GBP' }).success).toBe(false);
  });
  it('removes RUB from supported currencies', () => {
    expect(codes).not.toContain('RUB');
    expect(quoteSchema.safeParse({ ...quotes[0], code: 'RUB' }).success).toBe(false);
  });
  it('preserves supported saved quotes while removing legacy currencies', () => {
    const result = snapshotSchema.parse({ quotes: [...quotes, { code: 'GBP' }, { code: 'RUB' }], fetchedAt: '2026-11-29T08:00:00Z', bankAt: null, officialAt: null, stale: true, warnings: [] });
    expect(result.quotes.map(q => q.code)).toEqual(['USD', 'EUR']);
    expect(result.quotes[0]?.buy).toBe(44.8);
  });
});