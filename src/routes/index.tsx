import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChartNoAxesCombined, CircleHelp, Clock3, Info, Radio, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LedDisplay } from '@/components/led-display';
import { codes, currencies, conversion, numberFormat, type Currency } from '@/lib/currency';
import { ratesQuery } from '@/features/exchange/queries';
import { Converter } from '@/features/exchange/converter';
import { HistoryChart } from '@/features/exchange/history';
import { Assistant } from '@/features/exchange/assistant';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [ { title: 'AURUM Exchange — актуальные курсы валют' }, { name: 'description', content: 'Реальные курсы покупки и продажи ПриватБанка, официальные курсы НБУ, точечные LED-табло и конвертер валют.' }, { property: 'og:title', content: 'AURUM Exchange — курсы валют в реальном времени' }, { property: 'og:description', content: 'USD, EUR, GBP, UAH и RUB. Банковские котировки, история курсов и AI-помощник.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' } ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(ratesQuery),
  component: Index,
});

function Index() {
  const { data, refetch, isFetching, isError } = useSuspenseQuery(ratesQuery);
  const [mode, setMode] = useState<'bank'|'official'>('bank');
  const [base, setBase] = useState<Currency>('UAH');
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const time = data.bankAt ? new Date(data.bankAt).toLocaleTimeString('ru-RU', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';
  return <main className="workspace"><div className="heading-line"><div><div className="eyebrow">Ваш ориентир в мире валют</div><h1 className="page-heading">КУРС <span>ВАЛЮТ</span></h1><p className="page-subtitle">Реальные курсы. Точные расчёты. Взвешенные решения.</p></div><div className="date-block"><strong>{now?.toLocaleTimeString('ru-RU', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit' }) ?? '—:—'}</strong>{now?.toLocaleDateString('ru-RU', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', year: 'numeric' }) ?? 'Киев · местное время'} <span className="text-primary">· Киев</span></div></div>
    {(isError || data.stale || data.warnings.length > 0) && <div className="warning" role="status">{isError ? 'Не удалось обновить курсы. Показаны последние успешные данные.' : data.warnings.join(' ')}</div>}
    <div className="market-layout"><section aria-label="Курсы валют"><div className="section-toolbar"><div className="segment"><Button variant="ghost" className={mode === 'bank' ? 'selected' : ''} aria-pressed={mode === 'bank'} onClick={() => setMode('bank')}>Банковский курс</Button><Button variant="ghost" className={mode === 'official' ? 'selected' : ''} aria-pressed={mode === 'official'} onClick={() => setMode('official')}>Курс НБУ</Button></div><select className="select-compact" aria-label="Базовая валюта" value={base} onChange={e => { const code = codes.find(c => c === e.target.value); if(code) setBase(code); }}>{codes.map(code => <option key={code} value={code}>К {code} {currencies[code].flag}</option>)}</select></div>
      <div className="exchange-board"><div className="board-top"><span className="board-top-label"><Radio size={13} className="text-primary"/>ВАЛЮТНОЕ ТАБЛО <span className="text-primary">/ {base}</span></span><span className={`status-pill ${data.stale || isError ? 'text-primary' : ''}`}><span className="status-dot"/>{data.stale || isError ? 'Последние данные' : 'Источник подключён'}</span></div>
      <div className="board-grid board-head"><span>Валюта</span><span className="rate-column text-buy">{mode === 'bank' ? 'Покупка' : 'Официальный НБУ'}</span><span className="rate-column text-sell">Продажа</span><span className="change-heading text-right">За день ↗</span></div>
      {codes.filter(code => code !== base).map(code => { const quote = data.quotes.find(q => q.code === code); const buy = conversion(1,code,base, mode === 'bank' ? 'buy' : 'official',data.quotes); const sell = mode === 'bank' ? conversion(1,code,base,'sell',data.quotes) : null; return <div className="board-grid board-row" key={code}><div className="currency-cell"><span className="flag" role="img" aria-label={currencies[code].name}>{currencies[code].flag}</span><div><div className="currency-code">{code}</div><div className="currency-name">{currencies[code].name}</div></div></div><LedDisplay value={buy} tone="buy"/><LedDisplay value={sell} tone="sell"/><div className={`change ${(quote?.change ?? 0) >= 0 ? 'text-buy' : 'text-sell'}`}>{quote?.change !== null && quote?.change !== undefined ? <>{quote.change >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}{quote.change >= 0 ? '+' : ''}{numberFormat(quote.change)}%</> : <span className="text-muted-foreground">—</span>}</div></div>; })}
      <div className="board-bottom"><span><Clock3 size={11}/>Обновлено в {time}</span><span className="source-date">{mode === 'bank' ? 'Источник: ПриватБанк' : 'Источник: НБУ'}</span><Button variant="ghost" size="icon" aria-label="Обновить курсы" title="Обновить курсы" disabled={isFetching} onClick={() => void refetch()} className="h-5 w-5"><RefreshCw size={12} className={isFetching ? 'refreshing' : ''}/></Button></div></div>
      <p className="source-note"><Info size={12} className="shrink-0 mt-0.5"/><span>{mode === 'official' ? 'Официальный курс НБУ не является курсом покупки или продажи. ' : 'Покупка и продажа — реальные котировки ПриватБанка. '}{base !== 'UAH' ? 'Кросс-курсы рассчитаны, а не котируются банком. ' : ''}GBP и RUB: нет банковских котировок. «—» означает отсутствие данных. Изменение за день — по НБУ.</span></p>
    </section><aside className="converter-column"><Converter quotes={data.quotes}/><div className="mini-assistant"><div className="ai-icon"><Sparkles size={18}/></div><div><strong className="text-xs">Есть вопрос о валютах?</strong><p>Спросите нашего AI-ассистента</p></div><Button asChild variant="ghost" size="icon" className="text-primary ml-auto"><Link to="/assistant" aria-label="Открыть AI-ассистента"><ArrowUpRight size={18}/></Link></Button></div></aside></div>
    <div className="below-layout"><section><div className="section-heading"><h2><ChartNoAxesCombined/>Динамика курса</h2><span className="text-[9px] text-muted-foreground">ИСТОРИЯ НБУ</span></div><HistoryChart/></section><section><div className="section-heading"><h2><Sparkles/>AI-ассистент</h2><CircleHelp size={14} className="text-muted-foreground"/></div><Assistant/></section></div>
  </main>;
}
