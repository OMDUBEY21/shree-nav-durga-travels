import type { SVGProps } from "react";

const windows = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** Decorative mountains, clouds and high-speed train for the reservation hero. */
export function TrainIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 760 200" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" {...props}>
      {/* Clouds */}
      <g fill="#ffffff" opacity="0.55">
        <path d="M70 62h86c0-12-12-17-22-13-4-18-34-20-40-3-12-6-25 3-24 16z" />
        <path d="M430 34h66c0-9-9-13-17-10-3-14-26-15-31-2-9-5-19 2-18 12z" />
        <path d="M660 30h74c0-10-10-14-19-11-4-15-29-17-34-2-10-5-22 2-21 13z" />
      </g>

      {/* Mountains, hills and water */}
      <path d="M0 165 90 112l50 30 75-62 85 70 60-38 90 55 100-70 70 48 60-33 80 40v48H0z" fill="#3b82f6" opacity="0.16" />
      <path d="M0 175c70-26 130-30 200-6 60-30 130-22 180 0 60-24 110-40 170-18 60-34 140-40 210-4v53H0z" fill="#0f766e" opacity="0.28" />
      <rect y="176" width="760" height="24" fill="#60a5fa" opacity="0.3" />

      {/* Track */}
      <path d="M230 196 760 162" stroke="#1e3a8a" strokeWidth="5" opacity="0.7" />

      {/* Train: nose on the left, cars receding to the right */}
      <path
        d="M262 182c-8-4-8-14 4-26 24-27 60-52 98-56 30-3 56 0 84 5l312 34v26l-420 21c-34 2-62 1-78-4z"
        fill="#f8fafc"
        stroke="#93b4dd"
        strokeWidth="1.5"
      />
      <path d="M262 177c60-2 120-9 190-12l308-9v9l-420 21c-34 2-62 1-78-9z" fill="#1d4ed8" />
      {/* Windscreen */}
      <path d="M322 134c14-15 32-25 50-27l22 1-14 24c-20 3-40 4-58 2z" fill="#1e3a8a" />
      {/* Passenger windows */}
      <g fill="#1e40af">
        {windows.map((i) => (
          <rect key={i} x={420 + i * 37} y={120 + i * 3} width={28 - i} height={17 - i} rx="3" />
        ))}
      </g>
      {/* Headlight and bogies */}
      <ellipse cx="286" cy="166" rx="9" ry="5" fill="#bfdbfe" stroke="#1e3a8a" strokeWidth="2" />
      <g fill="#172554">
        {[342, 362, 452, 472, 596, 614, 706, 722].map((x) => (
          <circle key={x} cx={x} cy={197 - (x - 300) * 0.07} r="7" />
        ))}
      </g>
    </svg>
  );
}
