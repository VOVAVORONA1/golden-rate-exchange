import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUp, LoaderCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { askAssistant } from './exchange.functions';

export function Assistant() {
  const ask = useServerFn(askAssistant);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);
  const [pending, setPending] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [messages, pending]);
  async function submit(question: string) {
    if (!question.trim() || pending) return;
    setInput(''); setPending(true); setMessages(previous => [...previous, { role: 'user', text: question }]);
    try { const result = await ask({ data: { question } }); setMessages(previous => [...previous, { role: 'assistant', text: result.answer }]); }
    catch { setMessages(previous => [...previous, { role: 'assistant', text: 'Соединение прервано. Попробуйте отправить вопрос ещё раз.' }]); }
    finally { setPending(false); }
  }
  return <div className="assistant-panel"><div className="assistant-intro"><div className="ai-icon"><Sparkles size={18}/></div><div><strong>Ваш валютный помощник</strong><p>На основе актуальных банковских данных</p></div></div>
    <div className="chat-history" ref={scroll} role="log" aria-live="polite">{messages.length === 0 ? <><div className="chat-message">Здравствуйте! Я помогу с расчётами и сравнением валют. Что вас интересует?</div>{['Сколько будет 100 долларов в гривнах?','Какая валюта сегодня выросла?'].map(text => <Button variant="ghost" className="chat-suggestion" key={text} onClick={() => void submit(text)}>{text}<ArrowUp size={12}/></Button>)}</> : messages.map((message,index) => <div className={`chat-message ${message.role === 'user' ? 'chat-user' : ''}`} key={index}>{message.text}</div>)}{pending && <div className="text-xs text-muted-foreground flex items-center gap-2"><LoaderCircle size={14} className="refreshing"/>Проверяю курсы…</div>}</div>
    <form className="chat-form" onSubmit={e => { e.preventDefault(); void submit(input); }}><input aria-label="Вопрос AI-ассистенту" placeholder="Спросите о валютах…" maxLength={1000} value={input} onChange={e => setInput(e.target.value)}/><Button type="submit" size="icon" disabled={pending || !input.trim()} aria-label="Отправить вопрос"><ArrowUp size={15}/></Button></form><p className="ai-disclaimer">AI не даёт инвестиционных рекомендаций</p>
  </div>;
}
