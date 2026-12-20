import { registry, Style } from "@/packages/domain/design";
export function palette(style: Style) {
  const t = registry[style];
  return {
    "--ink": t.ink,
    "--paper": t.paper,
    "--gold": t.accent,
  } as React.CSSProperties;
}
export function Art({ style }: { style: Style }) {
  const n = registry[style].flower;
  if (style === "lunar")
    return (
      <svg
        viewBox="0 0 400 500"
        className="art"
        aria-hidden="true"
        fill="none"
        stroke="var(--gold)"
        strokeWidth=".8"
      >
        {[0, 1].map((i) => (
          <rect
            key={i}
            x={15 + 6 * i}
            y={15 + 6 * i}
            width={370 - 12 * i}
            height={470 - 12 * i}
            rx={160 - i * 6}
          />
        ))}
        {Array.from({ length: 85 }, (_, i) => (
          <circle
            key={i}
            cx={60 + ((i * 73) % 280)}
            cy={i % 2 ? 45 + ((i * 67) % 150) : 375 + ((i * 67) % 70)}
            r={i % 5 === 0 ? 1.2 : 0.5}
            fill="var(--gold)"
            className="star"
            style={{ animationDelay: -i * 0.21 + "s" }}
          />
        ))}
        <g transform="translate(200 125)">
          <g className="spin">
            {[0, 60, 120].map((a) => (
              <ellipse
                key={a}
                rx="101"
                ry="49"
                transform={"rotate(" + a + ")"}
              />
            ))}
          </g>
          <path
            d="M15 -38 A42 42 0 1 0 32 28 A40 40 0 0 1 15 -38"
            fill="var(--gold)"
          />
          <path
            d="M19 -24L22 -12L35 -9L22 -6L19 6L16 -6L3 -9L16 -12Z"
            fill="var(--gold)"
          />
        </g>
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            transform={"translate(0 " + i * 7 + ")"}
            d="M25 370 Q60 405 124 415 T375 370"
          />
        ))}
      </svg>
    );
  if (style === "rose")
    return (
      <svg
        viewBox="0 0 400 500"
        className="art"
        aria-hidden="true"
        fill="none"
        stroke="var(--gold)"
        strokeWidth=".8"
      >
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(400 500) rotate(180)" : ""}>
            <path d="M20 430V40Q20 20 40 20H365 M30 360V50Q30 30 50 30H320" />
            {Array.from({ length: 11 }, (_, j) => (
              <g
                key={j}
                transform={
                  "translate(" +
                  (36 + j * 21) +
                  " " +
                  (150 - 9 * j - 43 * Math.sin(j / 3)) +
                  ") rotate(" +
                  (-80 + j * 6) +
                  ")"
                }
              >
                <path
                  d="M0 0 Q20 -37 0 -53 Q-22 -30 0 0M0 0V-47"
                  fill="var(--paper)"
                />
              </g>
            ))}
            {[0, 1, 2].map((j) => (
              <g
                key={j}
                transform={
                  "translate(" +
                  (65 + 63 * j) +
                  " " +
                  (120 - 26 * j) +
                  ") scale(" +
                  (1 - j * 0.14) +
                  ")"
                }
              >
                {Array.from({ length: 15 }, (_, k) => (
                  <path
                    key={k}
                    d="M0 0 C-50 -54 50 -54 0 0"
                    transform={
                      "rotate(" + k * 137 + ") scale(" + (1 - k * 0.052) + ")"
                    }
                    fill="var(--paper)"
                  />
                ))}
              </g>
            ))}
          </g>
        ))}
        <path
          d="M200 199 C112 141 181 96 200 144 C219 96 288 141 200 199"
          className="heart"
        />
      </svg>
    );
  return (
    <svg
      viewBox="0 0 400 500"
      aria-hidden="true"
      className="art"
      fill="none"
      stroke="var(--gold)"
      strokeWidth=".85"
    >
      {[0, 8].map((i) => (
        <path
          key={i}
          d={`M${25 + i} 485V200 Q${25 + i} 120 90 110 Q95 70 145 62 Q180 55 200 ${18 + i} Q220 55 255 62 Q305 70 310 110 Q${375 - i} 120 ${375 - i} 200V485Z`}
        />
      ))}
      <g transform="translate(200,128)">
        <g className="spin">
          {Array.from({ length: n * 2 }, (_, i) => (
            <g key={i} transform={"rotate(" + (i * 180) / n + ")"}>
              <path d="M0 0Q-24 -30 0 -69Q24 -30 0 0M0 0V-55" />
              <circle cy="-74" r="1.6" fill="var(--gold)" />
            </g>
          ))}
        </g>
        <circle r="28" fill="var(--paper)" />
        {
          <path
            d="M0 -21 Q-4 -3 -18 0 Q-4 3 0 21 Q4 3 18 0 Q4 -3 0 -21"
            fill="var(--gold)"
          />
        }
      </g>
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(400) scale(-1 1)" : ""}>
          <path d="M5 490Q90 457 43 325M20 475Q52 410 128 424" />
          {Array.from({ length: 9 }, (_, j) => (
            <g
              key={j}
              transform={`translate(${49 + 9 * Math.sin(j / 3)} ${445 - j * 13}) rotate(${j % 2 ? 35 : -48})`}
            >
              <path
                d="M0 0Q-15 -18 0 -37Q12 -18 0 0M0 0V-31"
                fill="var(--paper)"
              />
            </g>
          ))}
          {[0, 1, 2].map((j) => (
            <g
              key={j}
              transform={`translate(${53 + j * 34} ${445 - j * 7}) scale(${1 - j * 0.19})`}
            >
              {Array.from({ length: n }, (_, k) => (
                <path
                  key={k}
                  transform={"rotate(" + (360 * k) / n + ")"}
                  d="M0 0C-28 -36 28 -36 0 0"
                  fill="var(--paper)"
                />
              ))}
              <circle r="6" fill="var(--gold)" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
