"use client";

const PARCEL_BUILDINGS = [
  { id: "b1", x: 760, y: 170, w: 54, h: 36, floors: 4, delay: "0s" },
  { id: "b2", x: 845, y: 215, w: 42, h: 28, floors: 3, delay: "0.35s" },
  { id: "b3", x: 935, y: 145, w: 68, h: 42, floors: 5, delay: "0.7s" },
  { id: "b4", x: 1055, y: 245, w: 50, h: 32, floors: 3, delay: "1.1s" },
  { id: "b5", x: 880, y: 365, w: 58, h: 36, floors: 4, delay: "0.5s" },
  { id: "b6", x: 995, y: 410, w: 46, h: 30, floors: 2, delay: "0.9s" },
  { id: "b7", x: 1120, y: 375, w: 62, h: 40, floors: 5, delay: "1.3s" },
  { id: "b8", x: 730, y: 420, w: 44, h: 28, floors: 2, delay: "0.2s" },
  { id: "b9", x: 1185, y: 195, w: 52, h: 34, floors: 4, delay: "1.5s" },
  { id: "b10", x: 640, y: 255, w: 40, h: 26, floors: 2, delay: "0.8s" },
];

const HOUSES = [
  { id: "h1", x: 690, y: 195, delay: "0.4s" },
  { id: "h2", x: 985, y: 270, delay: "1.0s" },
  { id: "h3", x: 1090, y: 485, delay: "0.6s" },
  { id: "h4", x: 815, y: 475, delay: "1.2s" },
  { id: "h5", x: 1245, y: 330, delay: "0.25s" },
  { id: "h6", x: 605, y: 365, delay: "0.95s" },
];

const TREES = [
  { x: 720, y: 275, r: 9 },
  { x: 742, y: 265, r: 7 },
  { x: 865, y: 185, r: 8 },
  { x: 920, y: 295, r: 10 },
  { x: 1025, y: 195, r: 9 },
  { x: 1145, y: 280, r: 8 },
  { x: 950, y: 455, r: 9 },
  { x: 855, y: 420, r: 7 },
  { x: 1210, y: 425, r: 10 },
  { x: 660, y: 445, r: 8 },
  { x: 780, y: 335, r: 6 },
  { x: 1110, y: 165, r: 8 },
];

const LIVE_PINS = [
  { label: "Uttara", x: 788, y: 155, delay: "0s" },
  { label: "Bashundhara", x: 968, y: 130, delay: "0.5s" },
  { label: "Purbachal", x: 1210, y: 180, delay: "1.0s" },
  { label: "Aftabnagar", x: 910, y: 350, delay: "0.75s" },
  { label: "Mirpur", x: 660, y: 242, delay: "1.25s" },
  { label: "Jolshiri", x: 1150, y: 360, delay: "0.35s" },
];

/**
 * Bright, animated aerial location map backdrop with land parcels, roads,
 * rising houses/buildings, trees, and pulsing location pins.
 */
export function HeroMapScene() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#eaf1e6]" aria-hidden="true">
      <svg
        viewBox="0 0 1440 700"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <pattern
            id="jomi-grid"
            width="48"
            height="48"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="#cddbc6"
              strokeWidth="0.7"
              strokeDasharray="3 4"
            />
          </pattern>
          <linearGradient id="jomi-river" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#cfe6e8" />
            <stop offset="100%" stopColor="#b8d9dd" />
          </linearGradient>
        </defs>

        {/* Base land canvas + plot grid */}
        <rect width="1440" height="700" fill="#edf3e9" />
        <rect width="1440" height="700" fill="url(#jomi-grid)" opacity="0.65" />

        {/* Soft green zones & land parcels */}
        <polygon points="560,90 870,60 910,240 610,275" fill="#dfe9d8" rx="14" />
        <polygon points="935,70 1320,90 1280,295 940,260" fill="#d9e6d1" />
        <polygon points="620,310 925,295 955,515 585,495" fill="#e2ecdb" />
        <polygon points="975,305 1350,315 1315,565 990,540" fill="#dce8d5" />
        <polygon points="40,120 490,95 470,560 70,540" fill="#e5eee0" opacity="0.7" />

        {/* Winding Dhaka water body / lake */}
        <path
          d="M 1030,0 C 1010,120 1120,160 1075,280 C 1030,395 1135,470 1095,700 L 1140,700 C 1185,470 1075,390 1122,275 C 1165,165 1060,115 1075,0 Z"
          fill="url(#jomi-river)"
          opacity="0.85"
        />

        {/* Road network */}
        <g fill="none" strokeLinecap="round">
          {/* Major expressways */}
          <path
            d="M 0,290 C 320,270 590,305 890,285 C 1140,268 1280,255 1440,240"
            stroke="#ffffff"
            strokeWidth="22"
          />
          <path
            d="M 0,290 C 320,270 590,305 890,285 C 1140,268 1280,255 1440,240"
            stroke="#c5d0be"
            strokeWidth="1.5"
            strokeDasharray="10 10"
          />
          <path
            d="M 790,0 C 810,200 775,420 825,700"
            stroke="#ffffff"
            strokeWidth="16"
          />
          <path
            d="M 995,0 C 975,215 1015,430 965,700"
            stroke="#ffffff"
            strokeWidth="12"
          />
          <path
            d="M 520,160 C 760,180 1040,150 1440,190"
            stroke="#ffffff"
            strokeWidth="10"
          />
          <path
            d="M 480,455 C 760,440 1080,475 1440,445"
            stroke="#ffffff"
            strokeWidth="11"
          />
          <path
            d="M 1190,0 C 1225,240 1165,455 1235,700"
            stroke="#ffffff"
            strokeWidth="10"
          />
        </g>

        {/* Highlighted plot outlines */}
        <g fill="#d4f36a" fillOpacity="0.24" stroke="#70853f" strokeWidth="1.4" strokeDasharray="5 4">
          <rect x="742" y="158" width="88" height="62" rx="8" className="animate-plot-pulse" />
          <rect x="920" y="132" width="96" height="68" rx="8" className="animate-plot-pulse" style={{ animationDelay: "0.9s" }} />
          <rect x="862" y="352" width="92" height="64" rx="8" className="animate-plot-pulse" style={{ animationDelay: "1.6s" }} />
          <rect x="1104" y="362" width="94" height="66" rx="8" className="animate-plot-pulse" style={{ animationDelay: "0.4s" }} />
        </g>

        {/* Animated modern buildings */}
        {PARCEL_BUILDINGS.map((b) => (
          <g
            key={b.id}
            className="animate-building-rise"
            style={{ animationDelay: b.delay }}
          >
            {/* Soft shadow */}
            <rect
              x={b.x + 6}
              y={b.y + 8}
              width={b.w}
              height={b.h}
              rx="5"
              fill="#0b1714"
              opacity="0.12"
            />
            {/* Roof / top face */}
            <rect
              x={b.x}
              y={b.y - b.floors * 3}
              width={b.w}
              height={b.h}
              rx="5"
              fill="#ffffff"
              stroke="#9eb095"
              strokeWidth="1.2"
            />
            {/* Subtle lime rooftop accent */}
            <rect
              x={b.x + 6}
              y={b.y - b.floors * 3 + 6}
              width={b.w - 12}
              height={6}
              rx="2"
              fill="#d4f36a"
              opacity="0.7"
            />
            {/* Side facade */}
            <rect
              x={b.x}
              y={b.y + b.h - b.floors * 3 - 2}
              width={b.w}
              height={b.floors * 3 + 2}
              rx="2"
              fill="#263d35"
              opacity="0.82"
            />
          </g>
        ))}

        {/* Animated small houses */}
        {HOUSES.map((h) => (
          <g
            key={h.id}
            transform={`translate(${h.x}, ${h.y})`}
            className="animate-building-rise"
            style={{ animationDelay: h.delay }}
          >
            <ellipse cx="14" cy="24" rx="14" ry="5" fill="#0b1714" opacity="0.12" />
            <rect x="3" y="8" width="22" height="15" rx="2" fill="#f9faf7" stroke="#8ea386" strokeWidth="1" />
            <polygon points="0,10 14,-2 28,10" fill="#70853f" />
            <rect x="11" y="15" width="6" height="8" rx="1" fill="#0b1714" opacity="0.75" />
          </g>
        ))}

        {/* Trees */}
        {TREES.map((t, i) => (
          <g key={i} transform={`translate(${t.x}, ${t.y})`}>
            <circle cx="2" cy="3" r={t.r} fill="#0b1714" opacity="0.09" />
            <circle cx="0" cy="0" r={t.r} fill="#70853f" opacity="0.7" />
            <circle cx={-t.r * 0.25} cy={-t.r * 0.25} r={t.r * 0.45} fill="#a8c670" opacity="0.8" />
          </g>
        ))}

        {/* Pulsing live location pins */}
        {LIVE_PINS.map((pin) => (
          <g
            key={pin.label}
            transform={`translate(${pin.x}, ${pin.y})`}
            className="animate-pin-float"
            style={{ animationDelay: pin.delay }}
          >
            {/* Expanding radar ring */}
            <circle
              cx="0"
              cy="0"
              r="18"
              fill="none"
              stroke="#70853f"
              strokeWidth="2"
              className="animate-ping-soft"
              style={{ animationDelay: pin.delay }}
            />
            {/* Pin drop */}
            <path
              d="M0 0 C-8 -10 -12 -16 -12 -22 A12 12 0 1 1 12 -22 C12 -16 8 -10 0 0 Z"
              fill="#0b1714"
              stroke="#d4f36a"
              strokeWidth="2"
            />
            <circle cx="0" cy="-22" r="4" fill="#d4f36a" />
            {/* Label pill */}
            <g transform="translate(0, -44)">
              <rect
                x={-(pin.label.length * 3.8 + 10)}
                y="-11"
                width={pin.label.length * 7.6 + 20}
                height="20"
                rx="10"
                fill="#0b1714"
              />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fill="#d4f36a"
                fontSize="10"
                fontWeight="700"
                fontFamily="system-ui, sans-serif"
              >
                {pin.label}
              </text>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
