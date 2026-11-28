import type { ReactNode } from "react";

/**
 * Iconos landing Nocteca.
 * Prioridad: legibilidad a ~50–110px, proporciones estables, trazo + rojo.
 */

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      className="gate-choice-icon"
      viewBox="0 0 64 64"
      width={64}
      height={64}
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      {children}
    </svg>
  );
}

const ink = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 2.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Mando tipo cápsula (sin grips raros) + D-pad + 4 botones. */
export function IconPad() {
  return (
    <Svg>
      <rect x="8" y="20" width="48" height="28" rx="14" {...ink} />
      {/* D-pad */}
      <path {...ink} d="M24 28.5 V41.5 M17.5 35 H30.5" />
      {/* 4 botones rojos */}
      <circle cx="42.5" cy="28.5" r="3.1" fill="var(--accent)" />
      <circle cx="48" cy="34" r="3.1" fill="var(--accent)" />
      <circle cx="37" cy="34" r="3.1" fill="var(--accent)" />
      <circle cx="42.5" cy="39.5" r="3.1" fill="var(--accent)" />
    </Svg>
  );
}

/** Libro abierto simétrico; página derecha roja. */
export function IconBook() {
  return (
    <Svg>
      {/* Izquierda */}
      <path d="M30 12 L11 17 L11 49 L30 54 Z" {...ink} />
      {/* Derecha relleno */}
      <path d="M34 12 L53 17 L53 49 L34 54 Z" fill="var(--accent)" stroke="none" />
      {/* Derecha contorno */}
      <path d="M34 12 L53 17 L53 49 L34 54 Z" {...ink} />
      {/* Lomo */}
      <path d="M32 11 V55" {...ink} />
    </Svg>
  );
}

/** Claqueta con cuerpo cuadrado y barra rayada. */
export function IconClapper() {
  return (
    <Svg>
      <rect x="13" y="26" width="38" height="28" rx="2.5" {...ink} />
      <rect x="13" y="36.5" width="38" height="5.5" fill="var(--accent)" stroke="none" />
      {/* Barra */}
      <path d="M14.5 26 L17.5 11 L50.5 16 L48.5 26" {...ink} />
      {/* Rayas diagonales bien espaciadas */}
      <path
        d="M23 12.8 L25.8 24.8 M31.5 14 L33.8 25.2 M40 15.2 L41.8 25.5 M48 16.4 L49.2 25.7"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
