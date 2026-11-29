import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Converter } from '@/features/exchange/converter';
import { ratesQuery } from '@/features/exchange/queries';
export const Route = createFileRoute('/converter')({
  head: () => ({ meta: [{ title: 'Конвертер валют — AURUM Exchange' }, { name: 'description', content: 'Мгновенный обмен USD, EUR, GBP, RUB и UAH по доступным курсам покупки, продажи и НБУ.' }, { property: 'og:title', content: 'Точный конвертер — AURUM Exchange' }, { property: 'og:description', content: 'Пересчёт суммы по реальным банковским и официальным курсам.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(ratesQuery), component: ConverterPage,
});
function ConverterPage() { const { data } = useSuspenseQuery(ratesQuery); return <main className="workspace"><div className="eyebrow">Обмен без догадок</div><h1 className="page-heading">КОНВЕРТЕР <span>ВАЛЮТ</span></h1><p className="page-subtitle">Банковский курс покупки и продажи или официальный курс НБУ.</p><div className="full-tool full-converter">{data.stale && <div className="warning">Внимание: курсы могут быть устаревшими.</div>}<Converter quotes={data.quotes}/></div></main>; }