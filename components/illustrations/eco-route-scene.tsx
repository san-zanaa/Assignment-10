import { cn } from "@/lib/utils"

/**
 * Shared EcoCycle flat-vector route scene used by the loading screen
 * and the 404 page. Decorative only — always rendered aria-hidden.
 * Colours come from the brand tokens in app/globals.css.
 */

function RecycleGlyph({
  x,
  y,
  scale = 1,
  color = "var(--warm-white)",
}: {
  x: number
  y: number
  scale?: number
  color?: string
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
      <g fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round">
        <path d="M -3.4 -9.4 A 10 10 0 0 1 9.4 -3.4" />
        <path d="M 9.8 1.7 A 10 10 0 0 1 -1.7 9.8" />
        <path d="M -6.4 7.7 A 10 10 0 0 1 -7.7 -6.4" />
      </g>
      <g fill={color}>
        <polygon points="13.5,-1.5 7.5,-6.5 10,1.5" />
        <polygon points="-5.5,8.5 -0.5,12.5 2.5,7" />
        <polygon points="-11.5,-9 -4.5,-11.5 -5,-4.5" />
      </g>
    </g>
  )
}

function Cloud({
  x,
  y,
  scale = 1,
  delay = "0s",
  opacity = 0.95,
}: {
  x: number
  y: number
  scale?: number
  delay?: string
  opacity?: number
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      className="eco-cloud"
      style={{ animationDelay: delay }}
      opacity={opacity}
      aria-hidden="true"
    >
      <ellipse cx="0" cy="0" rx="34" ry="15" fill="var(--warm-white)" />
      <ellipse cx="26" cy="-8" rx="25" ry="14" fill="var(--warm-white)" />
      <ellipse cx="-27" cy="-3" rx="23" ry="11" fill="var(--warm-white)" />
    </g>
  )
}

function Tree({
  x,
  y,
  scale = 1,
  swayDelay = "0s",
}: {
  x: number
  y: number
  scale?: number
  swayDelay?: string
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
      <g className="eco-sway" style={{ animationDelay: swayDelay }}>
        <path d="M -6 0 L -3 -44 L 3 -44 L 6 0 Z" fill="#7c5a3e" />
        <path
          d="M 0 -30 L -16 -44 M 0 -38 L 15 -50"
          stroke="#7c5a3e"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="0" cy="-80" r="35" fill="var(--forest)" />
        <circle cx="-30" cy="-58" r="25" fill="var(--leaf)" />
        <circle cx="30" cy="-58" r="25" fill="var(--green)" />
        <circle cx="0" cy="-54" r="27" fill="var(--light-green)" />
        <circle cx="-12" cy="-72" r="4" fill="var(--lime)" />
        <circle cx="14" cy="-62" r="3.5" fill="var(--yellow)" />
      </g>
    </g>
  )
}

function Pine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
      <rect x="-4" y="-14" width="8" height="14" rx="2" fill="#7c5a3e" />
      <path d="M -30 -8 L 0 -52 L 30 -8 Z" fill="var(--leaf)" />
      <path d="M -24 -40 L 0 -78 L 24 -40 Z" fill="var(--green)" />
      <path d="M -17 -68 L 0 -102 L 17 -68 Z" fill="var(--forest)" />
    </g>
  )
}

function Bush({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
      <ellipse cx="0" cy="0" rx="27" ry="14" fill="var(--green)" />
      <ellipse cx="-20" cy="2" rx="18" ry="10" fill="var(--leaf)" />
      <ellipse cx="20" cy="2" rx="18" ry="10" fill="var(--light-green)" />
      <circle cx="-8" cy="-6" r="3" fill="var(--yellow)" />
      <circle cx="10" cy="-3" r="2.5" fill="var(--warm-white)" />
    </g>
  )
}

function GrassTuft({
  x,
  y,
  delay = "0s",
}: {
  x: number
  y: number
  delay?: string
}) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <g
        className="eco-sway"
        style={{ animationDelay: delay }}
        fill="none"
        stroke="var(--lime)"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M 0 0 C -2 -9 -6 -13 -10 -17" />
        <path d="M 0 0 C 0 -11 1 -16 0 -22" />
        <path d="M 0 0 C 3 -9 7 -12 11 -15" />
      </g>
    </g>
  )
}

function Flower({
  x,
  y,
  petal = "var(--warm-white)",
}: {
  x: number
  y: number
  petal?: string
}) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <path d="M 0 0 L 0 12" stroke="var(--forest)" strokeWidth="2.5" strokeLinecap="round" />
      {[
        [0, -5],
        [5, -1],
        [3, 4],
        [-3, 4],
        [-5, -1],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.2" fill={petal} />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="var(--yellow)" />
    </g>
  )
}

function Wheel({
  cx,
  cy,
  animated,
}: {
  cx: number
  cy: number
  animated: boolean
}) {
  return (
    <g transform={`translate(${cx} ${cy})`} aria-hidden="true">
      <circle r="16" fill="var(--ink)" />
      <g className={animated ? "eco-wheel" : undefined}>
        <path
          d="M -11 0 L 11 0 M -5.5 -9.5 L 5.5 9.5 M -5.5 9.5 L 5.5 -9.5"
          stroke="var(--lime)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <circle r="5.5" fill="var(--warm-white)" stroke="var(--ink)" strokeWidth="3" />
    </g>
  )
}

function Truck({
  x,
  y,
  scale,
  animated,
  clipId,
}: {
  x: number
  y: number
  scale: number
  animated: boolean
  clipId: string
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} aria-hidden="true">
      <ellipse cx="95" cy="103" rx="108" ry="8" fill="var(--forest)" opacity="0.18" />
      <g className={animated ? "eco-truck-bob" : undefined}>
        {animated && (
          <>
            <circle className="eco-puff" cx="-16" cy="56" r="7" fill="var(--mint)" />
            <circle
              className="eco-puff"
              style={{ animationDelay: "0.7s" }}
              cx="-28"
              cy="48"
              r="5"
              fill="var(--mint)"
            />
          </>
        )}
        {/* Cargo box */}
        <rect
          x="0"
          y="6"
          width="118"
          height="64"
          rx="10"
          fill="var(--warm-white)"
          stroke="var(--forest)"
          strokeWidth="5"
        />
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="63" width="118" height="7" fill="var(--leaf)" />
        </g>
        <circle cx="59" cy="29" r="15" fill="var(--forest)" />
        <RecycleGlyph x={59} y={29} scale={0.95} />
        <text
          x="59"
          y="58"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="800"
          letterSpacing="2.5"
          fill="var(--forest)"
        >
          RECYCLING
        </text>
        {/* Cab */}
        <path
          d="M 118 70 L 118 24 Q 118 12 130 12 L 152 12 Q 162 12 168 24 L 182 46 Q 190 54 190 64 L 190 70 Z"
          fill="var(--leaf)"
          stroke="var(--forest)"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M 130 24 L 150 24 Q 156 24 160 32 L 168 44 L 130 44 Z"
          fill="var(--mint)"
        />
        <path
          d="M 130 70 L 130 48 L 166 48"
          fill="none"
          stroke="var(--forest)"
          strokeOpacity="0.35"
          strokeWidth="3"
        />
        <rect x="150" y="53" width="10" height="3.5" rx="1.75" fill="var(--forest)" />
        <circle cx="185" cy="58" r="5" fill="var(--yellow)" stroke="var(--forest)" strokeWidth="3" />
        <rect x="182" y="68" width="15" height="7" rx="3" fill="var(--ink)" />
        {/* Chassis + step */}
        <rect x="2" y="68" width="186" height="10" rx="4" fill="var(--ink)" />
        <rect x="138" y="76" width="28" height="5" rx="2.5" fill="var(--forest)" />
        <Wheel cx={34} cy={84} animated={animated} />
        <Wheel cx={92} cy={84} animated={animated} />
        <Wheel cx={162} cy={84} animated={animated} />
      </g>
    </g>
  )
}

function Bin({
  x,
  y,
  color,
}: {
  x: number
  y: number
  color: string
}) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <rect x="0" y="4" width="28" height="34" rx="5" fill={color} />
      <rect x="-2" y="0" width="32" height="7" rx="3.5" fill="var(--forest)" />
      <RecycleGlyph x={14} y={21} scale={0.62} />
    </g>
  )
}

function Signpost({
  x,
  y,
  variant,
}: {
  x: number
  y: number
  variant: "loading" | "not-found"
}) {
  const is404 = variant === "not-found"
  return (
    <g transform={`translate(${x} ${y}) rotate(-2)`} aria-hidden="true">
      <rect x="-5" y="-6" width="10" height="138" rx="4" fill="#7c5a3e" />
      <g transform="rotate(-3)">
        <rect x="-80" y="-60" width="146" height="56" rx="12" fill="var(--forest)" />
        <polygon points="62,-60 88,-32 62,-4" fill="var(--forest)" />
        <circle cx="-66" cy="-32" r="3.5" fill="var(--lime)" />
        <circle cx="54" cy="-32" r="3.5" fill="var(--lime)" />
        {is404 ? (
          <>
            <text
              x="-6"
              y="-26"
              textAnchor="middle"
              fontSize="30"
              fontWeight="800"
              letterSpacing="3"
              fill="var(--warm-white)"
            >
              404
            </text>
            <text
              x="-6"
              y="-11"
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              letterSpacing="2"
              fill="var(--lime)"
            >
              WRONG PATH
            </text>
          </>
        ) : (
          <>
            <text
              x="-6"
              y="-24"
              textAnchor="middle"
              fontSize="19"
              fontWeight="800"
              letterSpacing="2"
              fill="var(--warm-white)"
            >
              ECO ROUTE
            </text>
            <text
              x="-6"
              y="-11"
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              letterSpacing="2"
              fill="var(--lime)"
            >
              COLLECT · RECYCLE · REPEAT
            </text>
          </>
        )}
      </g>
    </g>
  )
}

export function EcoRouteScene({
  variant = "loading",
  className,
}: {
  variant?: "loading" | "not-found"
  className?: string
}) {
  const animated = variant === "loading"
  const clipId = `eco-truck-${variant}`
  const sceneClipId = `eco-scene-${variant}`

  return (
    <svg
      viewBox="0 0 920 520"
      className={cn("h-auto w-full", className)}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <clipPath id={sceneClipId}>
          <rect x="0" y="0" width="920" height="520" />
        </clipPath>
        <clipPath id={clipId}>
          <rect x="0" y="6" width="118" height="64" rx="10" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${sceneClipId})`}>
        {/* Sky */}
        <rect x="0" y="0" width="920" height="520" fill="#fdf8ec" />
        <circle cx="806" cy="88" r="58" fill="var(--mint)" opacity="0.55" />

        {/* Sun */}
        <g transform="translate(806 88)" aria-hidden="true">
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4
            const x1 = Math.cos(a) * 33
            const y1 = Math.sin(a) * 33
            const x2 = Math.cos(a) * 43
            const y2 = Math.sin(a) * 43
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--yellow)"
                strokeWidth="5"
                strokeLinecap="round"
              />
            )
          })}
          <circle r="26" fill="var(--yellow)" />
          <circle r="26" fill="none" stroke="#d99a1f" strokeWidth="3" opacity="0.5" />
        </g>

        {/* Clouds + birds */}
        <Cloud x={150} y={86} scale={1.15} />
        <Cloud x={430} y={58} scale={0.8} delay="1.6s" opacity={0.8} />
        <Cloud x={660} y={170} scale={0.65} delay="3s" opacity={0.7} />
        <g
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.5"
          aria-hidden="true"
        >
          <path d="M 300 128 q 7 -7 14 0 q 7 -7 14 0" />
          <path d="M 345 150 q 6 -6 12 0 q 6 -6 12 0" />
          <path d="M 275 158 q 5 -5 10 0 q 5 -5 10 0" />
        </g>

        {/* Hills */}
        <path
          d="M 0 318 C 150 258 300 332 470 282 C 640 232 790 312 920 262 L 920 520 L 0 520 Z"
          fill="var(--mint)"
          opacity="0.85"
        />
        <path
          d="M 0 368 C 180 310 360 392 560 338 C 720 296 840 352 920 322 L 920 520 L 0 520 Z"
          fill="var(--light-green)"
          opacity="0.55"
        />

        {/* Back trees */}
        <Tree x={72} y={448} scale={1.3} />
        <Pine x={872} y={392} scale={0.95} />
        <Tree x={848} y={430} scale={0.8} swayDelay="1.2s" />

        {/* Ground */}
        <path
          d="M 0 438 C 260 402 560 462 920 418 L 920 520 L 0 520 Z"
          fill="var(--green)"
        />

        {/* Road */}
        <path
          d="M -10 452 C 240 414 520 482 930 426 L 930 522 L -10 522 Z"
          fill="#ead9a8"
        />
        <path
          d="M -10 452 C 240 414 520 482 930 426"
          fill="none"
          stroke="#d9c284"
          strokeWidth="4"
        />
        <path
          d="M 20 480 C 260 446 540 506 910 458"
          fill="none"
          stroke="var(--warm-white)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="20 16"
          className={animated ? "eco-road-dash" : undefined}
          opacity="0.95"
        />

        {/* Signpost + bins */}
        <Signpost x={735} y={306} variant={variant} />
        <Bin x={596} y={430} color="var(--leaf)" />
        <Bin x={632} y={436} color="var(--yellow)" />
        <Bin x={668} y={430} color="var(--forest)" />

        {/* Truck */}
        {variant === "loading" ? (
          <Truck x={118} y={316} scale={1.3} animated clipId={clipId} />
        ) : (
          <Truck x={286} y={338} scale={1.08} animated={false} clipId={clipId} />
        )}

        {/* Foreground details */}
        <Bush x={120} y={486} />
        <Bush x={470} y={498} scale={0.85} />
        <Bush x={832} y={492} scale={1.1} />
        <GrassTuft x={60} y={505} />
        <GrassTuft x={250} y={512} delay="0.8s" />
        <GrassTuft x={560} y={508} delay="1.6s" />
        <GrassTuft x={770} y={514} delay="0.4s" />
        <Flower x={196} y={482} />
        <Flower x={540} y={490} petal="var(--lime)" />
        <Flower x={716} y={496} />
      </g>
    </svg>
  )
}
