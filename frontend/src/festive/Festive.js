import './festive.css';

// Шинэ жилийн чимэглэл. Бүгд зөвхөн харагдах зориулалттай тул дэлгэц уншигчаас нуусан.

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 61.8) % 100}%`,
  '--size': `${4 + ((i * 7) % 8)}px`,
  '--drift': `${((i * 37) % 120) - 60}px`,
  animationDuration: `${9 + ((i * 5) % 11)}s`,
  animationDelay: `${-((i * 3.7) % 20)}s`,
}));

// Талст цасан ширхгүүд: том тусмаа хурдан унаж, эргэлдэнэ.
const CRYSTALS = Array.from({ length: 20 }, (_, i) => {
  const size = 24 + ((i * 17) % 37);
  return {
    left: `${(i * 38.2 + 3) % 98}%`,
    '--size': `${size}px`,
    '--drift': `${((i * 53) % 160) - 80}px`,
    '--turn': `${(i % 2 ? 1 : -1) * (180 + ((i * 47) % 240))}deg`,
    animationDuration: `${26 - size / 5}s`,
    animationDelay: `${-((i * 6.1) % 26)}s`,
  };
});

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((style, i) => <i key={i} style={style} />)}
      {CRYSTALS.map((style, i) => <i key={`crystal-${i}`} className="crystal" style={style} />)}
    </div>
  );
}

export function Garland() {
  return <div className="garland" aria-hidden="true" />;
}

function Reindeer({ x, nose }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g stroke="#6f4425" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path className="leg back" d="M22 84L10 100L14 120" />
        <path className="leg front" d="M70 84L84 98L80 118" />
      </g>
      <path d="M12 68Q4 62 6 54Q16 56 20 64Z" fill="#f3e3cd" />
      <path d="M14 72Q16 58 36 60H64Q74 54 80 36L98 42Q92 74 80 86Q66 94 48 88Q28 94 18 88Q12 82 14 72Z" fill="#9a6236" />
      <path d="M80 38Q78 24 92 22Q104 24 116 34Q118 42 108 44Q96 48 86 46Z" fill="#9a6236" />
      <path d="M82 28L68 26Q72 36 82 36Z" fill="#7d4d29" />
      <g stroke="#f0d9b0" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M88 23Q78 12 82 0M82 13L70 8M94 22Q96 10 108 4M98 13L96 2" />
      </g>
      <circle cx="98" cy="31" r="2.4" fill="#1d1208" />
      <circle cx="116" cy="37" r={nose ? 5 : 3.5} fill={nose ? '#ff3b30' : '#2b1a0d'} />
      <g stroke="#84522c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path className="leg front" d="M28 86L20 102L28 120" />
        <path className="leg back" d="M74 86L78 104L70 120" />
      </g>
      <path d="M78 46Q88 54 94 50" stroke="#d92b2b" strokeWidth="5" fill="none" />
      <path d="M50 60V90" stroke="#d92b2b" strokeWidth="5" />
      <circle cx="88" cy="55" r="3.5" fill="#f4c152" />
    </g>
  );
}

export function Santa() {
  return (
    <div className="santa" aria-hidden="true">
      <svg viewBox="0 0 440 136">
        {/* Бэлгийн шуудай */}
        <path d="M18 78Q6 34 40 26Q36 18 44 14Q54 12 54 24Q82 36 74 80Z" fill="#b9854b" />
        <path d="M38 26Q48 31 56 25" stroke="#f4c152" strokeWidth="4" fill="none" />
        {/* Өвлийн өвгөн */}
        <path d="M78 88Q72 48 98 44Q126 48 124 88Z" fill="#d92b2b" />
        <path d="M76 76H125" stroke="#2a1a14" strokeWidth="6" />
        <rect x="95" y="71" width="11" height="10" rx="2" fill="#f4c152" />
        <circle cx="101" cy="33" r="13" fill="#f6cfae" />
        <path d="M88 33Q86 58 104 60Q120 56 115 36Q108 42 102 38Q94 40 88 33Z" fill="#fff" />
        <path d="M86 27Q84 6 66 14Q76 -4 98 6Q112 12 115 27Z" fill="#d92b2b" />
        <path d="M85 27H116" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
        <circle cx="65" cy="16" r="6" fill="#fff" />
        <circle cx="108" cy="34" r="1.8" fill="#1d1208" />
        <circle cx="115" cy="38" r="3" fill="#ec9f84" />
        <path d="M100 56Q118 72 138 62" stroke="#b81f1f" strokeWidth="13" strokeLinecap="round" fill="none" />
        <circle cx="141" cy="61" r="7" fill="#fff" />
        {/* Жолоо */}
        <path d="M143 62Q200 80 226 72M143 62Q260 60 366 72" stroke="#f4c152" strokeWidth="2" fill="none" />
        {/* Чарга */}
        <path d="M8 62Q-2 50 10 46Q22 46 20 66Q40 76 118 76Q146 78 152 56Q168 60 160 84Q152 108 120 108H42Q14 106 8 62Z" fill="#8f1d2c" />
        <path d="M20 76Q50 88 120 87Q146 88 156 72" stroke="#f4c152" strokeWidth="4" fill="none" />
        <path d="M46 108V124M118 108V124M20 124H146Q170 124 170 104" stroke="#f4c152" strokeWidth="5" strokeLinecap="round" fill="none" />
        <Reindeer x={176} />
        <Reindeer x={316} nose />
      </svg>
    </div>
  );
}
