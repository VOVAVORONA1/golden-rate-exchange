import { useState } from 'react';
import { ArrowDownUp, ArrowRightLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { codes, currencies, conversion, numberFormat, type Currency, type Quote, type RateMode } from '@/lib/currency';

function CurrencySelect({ value, onChange, label }: { value: Currency; onChange: (value: Currency) => void; label: string }) {
  return <select className="currency-select" aria-label={label} value={value} onChange={e => { const code = codes.find(c => c === e.target.value); if (code) onChange(code); }}>{codes.map(code => <option key={code} value={code}>{currencies[code].flag} {code}</option>)}</select>;
}
export function Converter({ quotes }: { quotes: Quote[] }) {
  const [amount, setAmount] = useState('1000');
  const [from, setFrom] = useState<Currency>('USD');
  const [to, setTo] = useState<Currency>('UAH');
  const [mode, setMode] = useState<RateMode>('buy');
  const parsedAmount = amount.trim() === '' ? NaN : Number(amount.replace(',', '.'));
  const result = conversion(parsedAmount, from, to, mode, quotes);
  const unit = conversion(1, from, to, mode, quotes);
  return <div className="tool-panel"><h2 className="tool-title">Конвертер валют <ArrowRightLeft size={19}/></h2><p className="tool-subtitle">Точный расчёт по текущему курсу</p>
    <div className="segment converter-modes">{([['buy','Покупка'],['sell','Продажа'],['official','НБУ']] as const).map(([key,label]) => <Button key={key} variant="ghost" className={mode === key ? 'selected' : ''} onClick={() => setMode(key)} aria-pressed={mode === key}>{label}</Button>)}</div>
    <label className="field-label" htmlFor="exchange-amount">Отдаёте</label><div className="amount-field"><input id="exchange-amount" aria-label="Сумма для обмена" type="text" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} /><CurrencySelect value={from} onChange={setFrom} label="Исходная валюта"/></div>
    <div className="quick-amounts">{[100,500,1000,5000,10000].map(value => <Button key={value} variant="ghost" className={parsedAmount === value ? 'selected' : ''} onClick={() => setAmount(String(value))}>{numberFormat(value, 0)}</Button>)}</div>
    <div className="swap-row"><Button variant="ghost" size="icon" aria-label="Поменять валюты местами" title="Поменять валюты местами" onClick={() => { setFrom(to); setTo(from); }}><ArrowDownUp size={15}/></Button></div>
    <span className="field-label">Получаете</span><div className="amount-field result-field"><output className="result" aria-label="Результат конвертации" aria-live="polite">{result === null ? '—' : numberFormat(result)}</output><CurrencySelect value={to} onChange={setTo} label="Целевая валюта"/></div>
    <p className="conversion-line">{unit === null ? 'Курс для этой пары недоступен' : `1 ${from} = ${numberFormat(unit, unit < 1 ? 4 : 2)} ${to}`}</p>
    {!Number.isFinite(parsedAmount) || parsedAmount < 0 ? <p className="text-xs text-sell mt-3">Введите неотрицательную сумму.</p> : null}
    <div className="converter-bottom"><ShieldCheck size={16} className="text-primary shrink-0 mt-0.5"/><span>{mode === 'official' ? 'Официальный курс НБУ — справочный, не цена покупки или продажи.' : `Курс ${mode === 'buy' ? 'покупки' : 'продажи'} ПриватБанка. Комиссии банка в расчёт не включены.`}</span></div>
  </div>;
}
