"use client";

import { useId } from "react";

type MascotProps = {
  className?: string;
  align?: "bottom" | "center";
};

/**
 * Maskot chibi Piko (teman jadwal) sebagai inline SVG 60fps.
 * Tersembunyi dari screen reader (dekoratif) dan otomatis menghormati prefers-reduced-motion.
 */
export function Mascot({ className = "", align = "bottom" }: MascotProps) {
  const uid = useId().replace(/:/g, "");
  const shellGradId = `piko-shell-${uid}`;
  const faceGradId = `piko-face-${uid}`;
  const sheenGradId = `piko-sheen-${uid}`;
  const shellClipId = `piko-clip-${uid}`;

  return (
    <div
      className={`illustration ${className}`.trim()}
      aria-hidden="true"
    >
      <svg
        className="mascot-svg"
        viewBox="0 0 360 248"
        preserveAspectRatio={
          align === "center" ? "xMidYMid meet" : "xMidYMax meet"
        }
        fill="none"
        stroke="#25434a"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.2"
      >
        <defs>
          <linearGradient
            id={shellGradId}
            x1="103"
            y1="77"
            x2="230"
            y2="190"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#a8e4cf" />
            <stop offset="0.55" stopColor="#7ecbb9" />
            <stop offset="1" stopColor="#5caea0" />
          </linearGradient>
          <linearGradient
            id={faceGradId}
            x1="243"
            y1="91"
            x2="307"
            y2="163"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#def4c5" />
            <stop offset="1" stopColor="#9fd489" />
          </linearGradient>
          <linearGradient id={sheenGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={shellClipId}>
            <path d="M94 144c-2-46 32-77 80-82 45-5 88 23 95 69 7 42-19 70-66 75l-55 3c-33-1-52-23-54-65Z" />
          </clipPath>
        </defs>

        {/* Jejak perjalanan & partikel gelembung liquid */}
        <path
          className="piko-trail"
          d="M72 111c-8 2-11 6-13 12m26-29c-6 1-9 4-11 8"
          stroke="#fff5da"
          strokeWidth="3"
          strokeDasharray="2 7"
          opacity="0.9"
        />
        <path
          className="piko-petal"
          d="M316 65c8-9 18-8 21 0-8-3-13 0-16 8-1-5-3-7-5-8Z"
          fill="#f6bf78"
          strokeWidth="2.5"
        />
        <circle
          className="piko-bubble-one"
          cx="80"
          cy="59"
          r="4.2"
          fill="#ffffffb8"
          stroke="#fff9e7"
          strokeWidth="1.6"
        />
        <circle
          className="piko-bubble-two"
          cx="103"
          cy="77"
          r="3"
          fill="#ffedb8c8"
          stroke="none"
        />
        <circle
          className="piko-bubble-three"
          cx="326"
          cy="96"
          r="3.4"
          fill="#ffffff9e"
          stroke="#fff9e7"
          strokeWidth="1.4"
        />
        <path
          className="piko-star"
          d="m82 69 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"
          fill="#ffedb8"
          stroke="none"
        />

        {/* Bayangan tanah yang ikut bernapas sinkron dengan gerak mengambang */}
        <ellipse
          className="piko-shadow"
          cx="184"
          cy="226"
          rx="118"
          ry="9"
          fill="#193f4826"
          stroke="none"
        />

        <g className="tutu">
          {/* Ekor & kaki belakang mengayuh bergantian */}
          <g className="piko-tail">
            <path
              d="M113 162c-20-5-31 4-32 15 11-5 19-2 28 7l13-12Z"
              fill="#8cc889"
            />
          </g>
          <g className="piko-foot-left">
            <path
              d="M133 175c-14 4-21 18-15 31 6 9 23 8 33 1l1-23Z"
              fill="#a6d790"
            />
            <path
              d="M143 195c-7 3-12 8-13 14m13-14c3 5 4 10 3 15"
              stroke="#77b77d"
              strokeWidth="2.2"
            />
          </g>
          <g className="piko-foot-right">
            <path
              d="M231 174c-6 9-5 21 1 28 9 9 25 5 31-3l-10-26Z"
              fill="#a6d790"
            />
            <path
              d="M238 196c-1 4-1 8 1 13m7-14c2 4 3 8 3 12"
              stroke="#77b77d"
              strokeWidth="2.2"
            />
          </g>

          {/* Cangkang kalender dengan kilau liquid lembut */}
          <path
            d="M94 144c-2-46 32-77 80-82 45-5 88 23 95 69 7 42-19 70-66 75l-55 3c-33-1-52-23-54-65Z"
            fill={`url(#${shellGradId})`}
            strokeWidth="4"
          />
          <g clipPath={`url(#${shellClipId})`} stroke="none">
            <rect
              className="piko-shell-sheen"
              x="120"
              y="54"
              width="44"
              height="165"
              fill={`url(#${sheenGradId})`}
            />
          </g>
          <path
            d="M116 118c7-23 26-39 49-45m34 1c27 8 44 27 49 51M117 162c4 17 13 29 26 36m72 1c12-4 22-11 29-20"
            stroke="#d7f1ce"
            strokeWidth="3"
            opacity="0.82"
          />
          <rect
            x="142"
            y="98"
            width="73"
            height="68"
            rx="16"
            fill="#fff9e7"
            stroke="#315e62"
            strokeWidth="3.5"
          />
          <path
            d="M142 115c0-9 7-17 16-17h41c9 0 16 8 16 17v4h-73Z"
            fill="#f28c70"
            stroke="none"
          />
          <path d="M160 95v10m37-10v10" stroke="#fff7e9" strokeWidth="4" />
          <rect
            x="153"
            y="128"
            width="20"
            height="14"
            rx="5"
            fill="#a2d6b5"
            stroke="none"
          />
          <rect
            x="183"
            y="128"
            width="20"
            height="14"
            rx="5"
            fill="#f6c56e"
            stroke="none"
          />
          <rect
            x="153"
            y="148"
            width="20"
            height="10"
            rx="5"
            fill="#f6c56e"
            stroke="none"
          />
          <path
            className="piko-plus"
            d="M185 153h15m-7-6v12"
            stroke="#76aaa0"
            strokeWidth="2.5"
          />

          {/* Kepala + antena daun yang menyatu dengan gerak follow-through */}
          <g className="piko-head">
            <g className="piko-antenna">
              <path
                d="M253 94c-1-17 7-30 18-39 1 14 7 20 13 25"
                stroke="#4d8873"
                strokeWidth="4"
              />
              <g className="piko-leaf">
                <path
                  d="M269 60c-2-12 6-18 17-14-1 11-7 17-17 14Z"
                  fill="#f2bb69"
                />
              </g>
            </g>
            <path
              d="M242 130c-3-25 10-45 33-48 24-4 41 13 43 37 2 28-14 48-39 50-22 1-35-14-37-39Z"
              fill={`url(#${faceGradId})`}
              strokeWidth="4"
            />
            <path
              className="piko-cheek-fin"
              d="M302 128c7-4 15-3 18 3-5 6-12 7-19 4"
              fill="#c7e9a7"
              strokeWidth="2.5"
            />
            <g className="piko-eyes-blink" stroke="none">
              <g className="piko-eye-glance">
                <ellipse cx="266" cy="117" rx="5.4" ry="8.2" fill="#244248" />
                <ellipse cx="290" cy="115" rx="5.4" ry="8.2" fill="#244248" />
                <circle cx="264" cy="114" r="2" fill="#fffdf1" />
                <circle cx="288" cy="112" r="2" fill="#fffdf1" />
                <circle
                  cx="268.2"
                  cy="120.5"
                  r="1.05"
                  fill="#fffdf1"
                  opacity="0.75"
                />
                <circle
                  cx="292.2"
                  cy="118.5"
                  r="1.05"
                  fill="#fffdf1"
                  opacity="0.75"
                />
              </g>
            </g>
            <g className="piko-blush" stroke="none">
              <ellipse cx="258" cy="133" rx="7" ry="4.2" fill="#f08c79" />
              <ellipse cx="296" cy="132" rx="7" ry="4.2" fill="#f08c79" />
            </g>
            <path
              className="piko-smile"
              d="M271 140c5 6 12 7 18 1"
              strokeWidth="2.8"
            />
            <path
              d="M272 155c5 3 11 4 17 2"
              stroke="#78b37e"
              strokeWidth="2.1"
            />
          </g>

          {/* Kaki depan melambai & mengayuh halus */}
          <g className="piko-forefoot-right">
            <path
              d="M242 164c-12 3-20 12-19 20 2 9 13 11 23 5l8-12Z"
              fill="#a6d790"
            />
            <path
              d="M235 181c-1 3-1 6 0 8m8-10c1 3 2 6 2 8"
              stroke="#77b77d"
              strokeWidth="2"
            />
          </g>
          <g className="piko-forefoot-left">
            <path
              d="M155 170c-8 1-13 8-11 15 2 7 12 9 20 5 8-4 7-13 1-17Z"
              fill="#a6d790"
            />
            <path
              d="M152 184v4m8-5 2 4"
              stroke="#77b77d"
              strokeWidth="2"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
