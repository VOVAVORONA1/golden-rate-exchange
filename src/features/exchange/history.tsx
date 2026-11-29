import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { currencies, numberFormat, type Currency } from '@/lib/currency';
import { getHistory } from './exchange.functions';
const periods = [[1, '24 часа'],[7, '7 дней'],[30, '30 дней'],[90, '3 месяца'],[365, '1 год']] as const;
export function HistoryChart() {
  const [code, setCode] = useState<Currency>('USD');
  const [days, setDays] = useState<1|7|30|90|365>(30);
  const { data = [], isPending, isError } = useQuery({ queryKey: ['currency-history',code,days], queryFn: () => getHistory({ data: { code, days } }), staleTime: 60000, retry: 1 });
  const first = data[0]?.rate;
  const last = data.at(-1)?.rate;
  const change = first && last ? (last - first) / first * 100 : null;
  const labels = data.map(row => ({ ...row, label: new Date(row.date).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }) }));
  return <div className="chart-panel"><div className="chart-top"><select className="select-compact" aria-label="Валюта графика" value={code} onChange={e => { const c = (['USD','EUR','GBP','RUB'] as const).find(c => c === e.target.value); if(c) setCode(c); }}>{(['USD','EUR','GBP','RUB'] as const).map(c => <option key={c} value={c}>{currencies[c].flag} {c} / UAH</option>)}</select><div className="chart-periods">{periods.map(([key,label]) => <Button variant="ghost" className={days === key ? 'selected' : ''} aria-pressed={days === key} key={key} onClick={() => setDays(key)}>{label}</Button>)}</div></div>
    <div className="flex items-end gap-3"><div className="chart-value">{last ? numberFormat(last, 4) : '—'} <span className="text-xs text-muted-foreground">UAH</span></div>{change !== null && <span className={`text-xs mb-1 ${change >= 0 ? 'text-buy' : 'text-sell'}`}>{change >= 0 ? '+' : ''}{numberFormat(change)}%</span>}</div>
    <div className="text-[9px] text-muted-foreground mt-2">{days === 1 ? 'НБУ · сохранённые наблюдения за 24 часа' : 'Официальный курс Национального банка Украины'}</div>
    <div className="chart-stage history-chart">{isPending || isError || data.length < 2 ? <div className="empty-state">{isPending ? 'Загружаем историю НБУ…' : isError ? 'Источник истории временно недоступен.' : days === 1 ? 'История накапливается. Для графика нужно хотя бы два наблюдения.' : 'Источник не предоставляет историю этой валюты.'}</div> : <ResponsiveContainer width="100%" height="100%"><AreaChart data={labels} margin={{ top: 10, right: 8, bottom: 0, left: -20 }}><CartesianGrid vertical={false} strokeDasharray="3 5"/><XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={35}/><YAxis domain={['auto','auto']} tickLine={false} axisLine={false} tickFormatter={v => Number(v).toFixed(1)}/><Tooltip content={({ active, payload }) => active && payload?.[0] ? <div className="chart-tooltip">{String(payload[0].payload.label)}<br/>{numberFormat(Number(payload[0].value), 4)} UAH</div> : null}/><Area type="monotone" dataKey="rate" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.06} isAnimationActive={false}/></AreaChart></ResponsiveContainer>}</div>
    <div className="chart-stats"><div><p>Минимум за период</p><strong>{data.length ? numberFormat(Math.min(...data.map(d => d.rate)), 4) : '—'}</strong></div><div><p>Максимум за период</p><strong>{data.length ? numberFormat(Math.max(...data.map(d => d.rate)), 4) : '—'}</strong></div><div><p>Изменение</p><strong className={change !== null && change >= 0 ? 'text-buy' : 'text-sell'}>{change === null ? '—' : `${change >= 0 ? '+' : ''}${numberFormat(change)}%`}</strong></div></div>
  </div>;
}
