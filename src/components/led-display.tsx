const glyphs: Record<string, string[]> = {
  '0': ['01110','11011','11011','11011','11011','11011','01110'],
  '1': ['00110','01110','00110','00110','00110','00110','01111'],
  '2': ['01110','11011','00011','00110','01100','11000','11111'],
  '3': ['11110','00011','00011','01110','00011','00011','11110'],
  '4': ['00011','00111','01111','11011','11111','00011','00011'],
  '5': ['11111','11000','11000','11110','00011','11011','01110'],
  '6': ['01110','11000','11000','11110','11011','11011','01110'],
  '7': ['11111','00011','00011','00110','01100','01100','01100'],
  '8': ['01110','11011','11011','01110','11011','11011','01110'],
  '9': ['01110','11011','11011','01111','00011','00011','01110'],
  '.': ['0','0','0','0','0','1','1'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
};

export function LedDisplay({ value, tone }: { value: number | null; tone: 'buy' | 'sell' }) {
  const text = value === null ? '--.--' : value.toFixed(value < 1 ? 3 : 2);
  let offset = 0;
  const dots = [...text].flatMap((character, index) => {
    const pattern = glyphs[character] ?? glyphs['-'] ?? [];
    const width = pattern[0]?.length ?? 5;
    const origin = offset;
    offset += (width + 1) * 6;
    return pattern.flatMap((row, y) => [...row].map((on, x) => <circle key={`${index}-${x}-${y}`} cx={origin + x * 6 + 3} cy={y * 6 + 3} r={2.05} className={on === '1' ? 'led-dot active' : 'led-dot'} />));
  });
  return <div className={`led-display led-${tone}`}><svg role="img" aria-label={value === null ? 'Курс недоступен' : value.toFixed(value < 1 ? 3 : 2)} viewBox={`0 0 ${offset - 6} 42`} preserveAspectRatio="xMidYMid meet">{dots}</svg></div>;
}