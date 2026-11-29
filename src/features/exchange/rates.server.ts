import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { codes, snapshotSchema, type Snapshot, type Currency } from '@/lib/currency';

export function publicDatabase() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Хранилище курсов недоступно');
  return createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } } });
}
const bankSchema = z.array(z.object({ ccy: z.string(), base_ccy: z.string(), buy: z.coerce.number().positive(), sale: z.coerce.number().positive() }));
const nbuSchema = z.array(z.object({ cc: z.string(), rate: z.number().positive(), exchangedate: z.string() }));
export const historicSchema = z.array(z.object({ exchangedate: z.string(), rate_per_unit: z.number().positive() }));
export const dateKey = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '');
async function json(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Источник временно недоступен');
  return response.json();
}

export async function fetchRates(): Promise<Snapshot> {
  let previous: Snapshot | null = null;
  try {
    const { data } = await publicDatabase().from('currency_snapshots').select('payload').order('bucket', { ascending: false }).limit(1).maybeSingle();
    const parsed = snapshotSchema.safeParse(data?.payload);
    if (parsed.success) previous = parsed.data;
  } catch { /* sources remain usable without persistence */ }
  if (previous && Date.now() - Date.parse(previous.fetchedAt) < 55000) return previous;
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  const [bank, nbu, old] = await Promise.allSettled([
    json('https://api.privatbank.ua/p24api/pubinfo?exchange&coursid=5').then(x => bankSchema.parse(x)),
    json(`https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?date=${dateKey(today)}&json`).then(x => nbuSchema.parse(x)),
    json(`https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?date=${dateKey(yesterday)}&json`).then(x => nbuSchema.parse(x)),
  ]);
  const now = today.toISOString();
  const warnings: string[] = [];
  if (bank.status === 'rejected') warnings.push('ПриватБанк недоступен. Показаны последние полученные курсы покупки и продажи.');
  if (nbu.status === 'rejected') warnings.push('НБУ недоступен. Официальные курсы могут быть устаревшими.');
  const quotes = codes.map(code => {
    if (code === 'UAH') return { code, buy: 1, sell: 1, official: 1, change: 0 };
    const saved = previous?.quotes.find(q => q.code === code);
    const b = bank.status === 'fulfilled' ? bank.value.find(q => q.ccy === code && q.base_ccy === 'UAH') : null;
    const n = nbu.status === 'fulfilled' ? nbu.value.find(q => q.cc === code) : null;
    const p = old.status === 'fulfilled' ? old.value.find(q => q.cc === code) : null;
    return { code, buy: bank.status === 'fulfilled' ? b?.buy ?? null : saved?.buy ?? null,
      sell: bank.status === 'fulfilled' ? b?.sale ?? null : saved?.sell ?? null,
      official: nbu.status === 'fulfilled' ? n?.rate ?? null : saved?.official ?? null,
      change: n && p ? (n.rate - p.rate) / p.rate * 100 : null };
  });
  const anySuccess = bank.status === 'fulfilled' || nbu.status === 'fulfilled';
  const result: Snapshot = { quotes, fetchedAt: anySuccess ? now : previous?.fetchedAt ?? now,
    bankAt: bank.status === 'fulfilled' ? now : previous?.bankAt ?? null,
    officialAt: nbu.status === 'fulfilled' ? now : previous?.officialAt ?? null,
    stale: warnings.length > 0, warnings };
  // This privileged write accepts no visitor-supplied rows: only schema-validated,
  // fixed upstream public rates. Public read paths use a publishable RLS client.
  if (anySuccess) {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const bucket = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
      const { error } = await supabaseAdmin.from('currency_snapshots').upsert({ bucket, fetched_at: now, payload: result }, { onConflict: 'bucket', ignoreDuplicates: true });
      if (error) result.warnings.push('История временно не сохраняется. Текущие курсы получены из банков.');
    } catch { result.warnings.push('История временно не сохраняется. Текущие курсы получены из банков.'); }
  }
  return result;
}

export async function historicalRates(code: Currency, days: number) {
  if (days === 1) {
    const since = new Date(Date.now() - 86400000).toISOString();
    const { data, error } = await publicDatabase().from('currency_snapshots').select('fetched_at,payload').gte('bucket', since).order('bucket', { ascending: true }).limit(1000);
    if (error) throw new Error('История временно недоступна');
    return (data ?? []).flatMap(row => {
      const parsed = snapshotSchema.safeParse(row.payload);
      const q = parsed.success ? parsed.data.quotes.find(q => q.code === code) : null;
      return q?.official ? [{ date: row.fetched_at, rate: q.official }] : [];
    });
  }
  if (code === 'UAH') return [];
  const end = new Date();
  const start = new Date(end.getTime() - (days - 1) * 86400000);
  const rows = historicSchema.parse(await json(`https://bank.gov.ua/NBU_Exchange/exchange_site?start=${dateKey(start)}&end=${dateKey(end)}&valcode=${code.toLowerCase()}&sort=exchangedate&order=asc&json`));
  return rows.map(row => { const [d, m, y] = row.exchangedate.split('.'); return { date: `${y}-${m}-${d}T00:00:00Z`, rate: row.rate_per_unit }; });
}
