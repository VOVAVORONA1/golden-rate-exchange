import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ChartNoAxesCombined, ArrowRightLeft, Sparkles, Radio } from 'lucide-react';
import type { ReactNode } from 'react';

export function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 40 46" fill="none" aria-hidden="true"><path d="M20 2 37 12v22L20 44 3 34V12L20 2Z" stroke="currentColor" strokeWidth="1.7"/><path d="m12 31 8-19 8 19M15 25h10" stroke="currentColor" strokeWidth="2"/><path d="M20 2v6M3 12l5 3M37 12l-5 3M3 34l5-3M37 34l-5-3M20 44v-6" stroke="currentColor" strokeWidth="1"/></svg>;
}
export function AppShell({ children }: { children: ReactNode }) {
  return <><header className="site-header"><div className="header-inner">
    <Link to="/" className="brand"><BrandMark/><div><div className="brand-name">AURUM<span className="text-foreground">.</span></div><div className="brand-sub">EXCHANGE & ANALYTICS</div></div></Link>
    <nav className="main-nav" aria-label="Главная навигация">
      <Link to="/" activeOptions={{ exact: true }} activeProps={{ className: 'active' }}><Radio size={13}/>Курсы валют</Link>
      <Link to="/converter" activeProps={{ className: 'active' }}><ArrowRightLeft size={13}/>Конвертер</Link>
      <Link to="/history" activeProps={{ className: 'active' }}><ChartNoAxesCombined size={13}/>Аналитика</Link>
      <Link to="/assistant" activeProps={{ className: 'active' }}><Sparkles size={13}/>AI-ассистент</Link>
    </nav>
    <div className="header-right"><span className="status-pill"><span className="status-dot"/>Банковские данные</span><span className="text-xs text-muted-foreground">RU <ArrowUpRight size={11} className="inline"/></span></div>
  </div></header>{children}<footer className="site-footer"><span>© {new Date().getFullYear()} AURUM Exchange. Все права защищены.</span><span>ПриватБанк · Национальный банк Украины</span><span>Курсы информативны. Не является публичной офертой.</span></footer></>;
}
