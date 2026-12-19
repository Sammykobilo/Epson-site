import type { Product } from "@/lib/catalog";

export function PrinterPicture({
  model,
  series,
  className = "",
}: {
  model: string;
  series: Product["series"];
  className?: string;
}) {
  const isTankPrinter = series === "L";
  const modelNumber = Number(model.match(/\d+/)?.[0] ?? 0);
  const width = (series === "PX" ? 178 : series === "TX" ? 196 : 188) + (modelNumber % 3 - 1) * 8;
  const bodyX = (240 - width) / 2;
  const bodyRight = bodyX + width;
  const tankX = bodyRight - 23;
  const slotEnd = isTankPrinter ? tankX - 10 : bodyRight - 20;

  return (
    <svg
      className={`printer-picture ${className}`}
      viewBox="0 0 240 170"
      role="img"
      aria-label={`Illustration of the Epson ${model} printer`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`paper-${model}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#f1f1f1" />
        </linearGradient>
        <linearGradient id={`shell-${model}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d9d9d9" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="145" rx={width / 2 + 10} ry="8" fill="#000" opacity=".08" />
      <path d="M91 20h58v83H91z" fill={`url(#paper-${model})`} stroke="#dedede" />
      <path d="M102 36h36M102 45h36M102 54h26" stroke="#ddd" strokeWidth="3" strokeLinecap="round" />
      {isTankPrinter ? (
        <>
          <path d={`M${bodyX + 7} 50h${width - 14}a10 10 0 0 1 10 10v13H${bodyX - 3}V60a10 10 0 0 1 10-10Z`} fill={`url(#shell-${model})`} stroke="#bdbdbd" />
          <path d={`M${bodyX} 71h${width - 13}a12 12 0 0 1 12 12v43H${bodyX - 12}V83a12 12 0 0 1 12-12Z`} fill={`url(#shell-${model})`} stroke="#b8b8b8" />
          <path d={`M${bodyX + 15} 89h${slotEnd - bodyX - 12}v6H${bodyX + 15}z`} fill="#444" />
          <rect x={tankX} y="82" width="25" height="45" rx="4" fill="#eee" stroke="#aaa" />
          <path d={`M${tankX + 5} 94h15v19h-15z`} fill="#d9ebf5" stroke="#b1ccd9" />
          <path d={`M${tankX + 9} 96v15m6-15v15`} stroke="#7293a0" strokeWidth="2" />
          <circle cx={bodyX + 23} cy="85" r="4" fill="#d21f2b" />
        </>
      ) : (
        <>
          <path d={`M${bodyX + 11} 59h${width - 22}v15H${bodyX + 11}z`} fill={`url(#shell-${model})`} stroke="#bdbdbd" />
          <path d={`M${bodyX + 3} 70h${width - 6}a12 12 0 0 1 12 12v42H${bodyX - 9}V82a12 12 0 0 1 12-12Z`} fill={`url(#shell-${model})`} stroke="#b8b8b8" />
          <path d={`M${bodyX + 20} 91h${width - 48}v6H${bodyX + 20}z`} fill="#444" />
          <circle cx={bodyRight - 24} cy="84" r="4" fill="#d21f2b" />
          {modelNumber % 2 === 0
            ? <rect x={bodyRight - 48} y="77" width="18" height="12" rx="2" fill="#e8e8e8" stroke="#aaa" />
            : <circle cx={bodyRight - 39} cy="83" r="5" fill="#e8e8e8" stroke="#aaa" />}
        </>
      )}
      <path d={`M${bodyX - 10} 125h${width + 20}v7q0 4-5 4H${bodyX - 5}q-5 0-5-4z`} fill="#c9c9c9" stroke="#aaa" />
      <path d={`M${bodyX + 22} 136h${width - 44}`} stroke="#aaa" strokeWidth="2" strokeLinecap="round" />
      <text x="120" y="159" textAnchor="middle" fill="#555" fontSize="9" fontWeight="700" letterSpacing="1">
        EPSON {model}
      </text>
    </svg>
  );
}
