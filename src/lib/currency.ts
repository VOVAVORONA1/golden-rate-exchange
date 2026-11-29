import { z } from 'zod';

export const codes = ['UAH', 'USD', 'EUR'] as const;
export type Currency = typeof codes[number];
export type RateMode = 'buy' | 'sell' | 'official';
export const currencies: Record<Currency, { name: string; flag: string; symbol: string }> = {
  UAH: { name: 'Украинская гривна', flag: '🇺🇦', symbol: '₴' },
  USD: { name: 'Доллар США', flag: '🇺🇸', symbol: '$' },
  EUR: { name: 'Евро', flag: '🇪🇺', symbol: '€' },
};
export const quoteSchema = z.object({ code: z.enum(codes), buy: z.number().positive().nullable(), sell: z.number().positive().nullable(), official: z.number().positive().nullable(), change: z.number().nullable() });
export const snapshotSchema = z.object({ quotes: z.preprocess(value => Array.isArray(value) ? value.filter(row => !(typeof row === 'object' && row !== null && 'code' in row && (row.code === 'GBP' || row.code === 'RUB'))) : value, z.array(quoteSchema)), fetchedAt: z.string(), bankAt: z.string().nullable(), officialAt: z.string().nullable(), stale: z.boolean(), warnings: z.array(z.string()) });
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Quote = z.infer<typeof quoteSchema>;

export function conversion(amount: number, from: Currency, to: Currency, mode: RateMode, quotes: Quote[]): number | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (from === to) return amount;
  const a = from === 'UAH' ? 1 : quotes.find(q => q.code === from)?.[mode];
  const b = to === 'UAH' ? 1 : quotes.find(q => q.code === to)?.[mode];
  return a && b ? amount * a / b : null;
}
export const numberFormat = (value: number, digits = 2) => value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });