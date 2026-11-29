import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { codes, conversion, currencies, numberFormat } from '@/lib/currency';

export const getRates = createServerFn({ method: 'GET' }).handler(async () => {
  const { fetchRates } = await import('./rates.server');
  return fetchRates();
});
export const getHistory = createServerFn({ method: 'GET' }).inputValidator(z.object({ code: z.enum(codes), days: z.union([z.literal(1), z.literal(7), z.literal(30), z.literal(90), z.literal(365)]) })).handler(async ({ data }) => {
  const { historicalRates } = await import('./rates.server');
  return historicalRates(data.code, data.days);
});
const intentSchema = z.object({ action: z.enum(['convert', 'compare', 'changes', 'help']), amount: z.number().min(0).max(1e15), from: z.enum(codes), to: z.enum(codes), mode: z.enum(['buy', 'sell', 'official']) });
export const askAssistant = createServerFn({ method: 'POST' }).inputValidator(z.object({ question: z.string().trim().min(1).max(1000) })).handler(async ({ data }) => {
  const { fetchRates } = await import('./rates.server');
  const snapshot = await fetchRates();
  if (snapshot.stale || Date.now() - Date.parse(snapshot.fetchedAt) > 120000) return { answer: 'Свежие данные временно недоступны. Я не буду рассчитывать обмен по устаревшим курсам.' };
  try {
    const { generateResponse } = await import('@lovable.dev/ai-gateway');
    const result = await generateResponse({ model: 'openai/gpt-6.1-terra', reasoning: { effort: 'none' },
      instructions: 'You classify Russian currency questions into intent. Never provide rates or calculations. For how much UAH received for foreign currency use buy, for buying foreign with UAH use sell. For unspecified convert use buy. For official rate use official. For growth questions use changes. USD vs EUR use compare. Default currencies USD/UAH and amount 100. Unrelated questions use help. Return structured JSON.',
      input: data.question,
      text: { format: { type: 'json_schema', name: 'currency_intent', strict: true, schema: { type: 'object', additionalProperties: false, properties: { action: { type: 'string', enum: ['convert', 'compare', 'changes', 'help'] }, amount: { type: 'number' }, from: { type: 'string', enum: [...codes] }, to: { type: 'string', enum: [...codes] }, mode: { type: 'string', enum: ['buy', 'sell', 'official'] } }, required: ['action','amount','from','to','mode'] } } } });
    const text = result.output.flatMap(item => item.type === 'message' ? item.content.flatMap(content => content.type === 'output_text' ? [content.text] : []) : []).join('');
    const intent = intentSchema.parse(JSON.parse(text));
    if (intent.action === 'convert') {
      const amount = conversion(intent.amount, intent.from, intent.to, intent.mode, snapshot.quotes);
      if (amount === null) return { answer: 'Источник не предоставляет нужный курс покупки или продажи. Вы можете проверить официальный курс в конвертере, но он не является ценой обмена.' };
      return { answer: `${numberFormat(intent.amount)} ${intent.from} = ${numberFormat(amount)} ${intent.to}. Расчёт по ${intent.mode === 'official' ? 'официальному курсу НБУ — не цене обмена' : `курсу ${intent.mode === 'buy' ? 'покупки' : 'продажи'} ПриватБанка`}. Данные проверены ${new Date(snapshot.fetchedAt).toLocaleTimeString('ru-RU', { timeZone: 'Europe/Kyiv' })}.` };
    }
    if (intent.action === 'changes') return { answer: snapshot.quotes.filter(q => q.code !== 'UAH' && q.change !== null).map(q => `${q.code}: ${q.change !== null && q.change >= 0 ? '+' : ''}${numberFormat(q.change ?? 0)}% к предыдущему дню по НБУ.`).join('\n') || 'Данные об изменениях пока недоступны.' };
    if (intent.action === 'compare') return { answer: [intent.from, intent.to].map(code => { const q = snapshot.quotes.find(q => q.code === code); return `${currencies[code].name} (${code}): покупка ${q?.buy ? numberFormat(q.buy) : 'недоступна'}, продажа ${q?.sell ? numberFormat(q.sell) : 'недоступна'}, НБУ ${q?.official ? numberFormat(q.official, 4) : 'недоступен'} UAH.`; }).join('\n') };
    return { answer: 'Я помогу рассчитать обмен, сравнить валюты и проверить изменение официальных курсов. Например: «Сколько гривен я получу за 100 долларов?»' };
  } catch (error) {
    console.error('Currency assistant failed', error instanceof Error ? error.message : 'Unknown failure');
    return { answer: 'AI-ассистент временно недоступен. Ваш вопрос сохранён в переписке; расчёт можно выполнить в конвертере.' };
  }
});
