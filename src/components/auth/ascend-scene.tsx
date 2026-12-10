"use client";

import { useEffect, useRef } from "react";

/** [x, y, radius, delay (s), duration (s)] — fixed so server and client render the same sky. */
const STARS: readonly (readonly [number, number, number, number, number])[] = [[926,286,1.6,4.7,4.1],[1202,97,0.8,3.1,4.7],[381,48,1.1,0.9,4.4],[1420,324,0.7,5.9,5.9],[1339,378,1.3,0.9,2.6],[1082,32,0.7,1.1,3.3],[61,398,1.2,2.6,5.4],[1063,119,1.4,3.0,4.8],[936,335,0.9,6.0,6.0],[170,362,0.9,4.5,4.3],[60,35,1.3,0.6,2.9],[595,197,0.7,0.1,4.9],[437,107,1.7,0.3,3.8],[813,214,0.7,3.8,5.2],[552,172,0.7,2.0,5.9],[241,68,0.9,0.6,2.7],[997,90,1.4,1.1,4.3],[268,214,1.4,0.7,4.0],[435,0,0.9,5.8,5.3],[622,10,0.9,2.4,5.5],[1314,295,0.7,5.9,3.2],[528,4,1.5,2.0,3.5],[150,38,0.7,3.5,3.4],[1231,188,1.0,2.7,5.9],[990,426,1.3,5.2,3.1],[315,159,1.7,4.9,3.4],[388,81,1.5,5.6,3.2],[795,247,1.3,2.5,2.9],[79,262,1.8,1.4,5.0],[526,215,1.6,3.6,3.5],[359,368,1.8,0.8,4.2],[1338,315,1.3,1.7,5.7],[417,383,0.6,1.6,4.1],[123,23,0.8,2.2,4.5],[269,47,1.0,5.3,5.9],[1345,375,1.4,3.5,3.0],[71,9,1.2,2.1,3.6],[68,10,1.3,0.4,2.7],[637,163,0.8,0.4,4.1],[753,377,0.7,5.6,5.1],[265,406,1.8,2.0,2.8],[969,39,1.6,2.5,5.3],[1023,293,0.6,4.0,3.8],[25,311,0.7,0.5,2.9],[526,213,1.5,2.3,5.1],[1189,234,1.1,5.0,2.8],[1053,15,1.0,0.5,2.6],[1430,57,1.2,3.7,5.7],[523,5,1.0,0.9,4.6],[1061,86,1.5,2.1,5.8],[1020,123,1.0,4.0,3.2],[882,411,1.6,5.5,5.6],[787,112,1.3,1.9,3.0],[1016,179,1.6,5.1,5.0],[566,420,0.8,2.7,3.5],[438,425,1.1,3.8,4.2],[645,366,1.6,5.9,4.1],[152,424,0.6,5.2,2.6],[575,292,1.0,3.9,4.5],[1312,69,1.1,1.1,5.2],[545,121,1.5,4.8,5.9],[236,228,0.7,3.2,4.7],[755,39,1.4,1.2,4.2],[365,365,0.6,2.8,5.0],[366,115,0.9,2.1,4.9],[1065,256,1.3,4.5,3.9],[1433,114,0.7,5.6,5.0],[266,230,1.1,3.8,5.7],[771,281,1.3,5.3,5.3],[702,237,1.0,5.9,2.8]];

const RIDGES = [
  "M-40 900 L-40 548 L2 556 L44 541 L87 507 L129 476 L171 430 L213 386 L256 351 L298 322 L340 333 L382 384 L424 422 L467 471 L509 481 L551 490 L593 465 L636 399 L678 345 L720 287 L762 247 L804 268 L847 330 L889 394 L931 420 L973 426 L1016 415 L1058 379 L1100 357 L1142 349 L1184 357 L1227 376 L1269 413 L1311 452 L1353 492 L1396 516 L1438 529 L1480 556 L1480 900 Z",
  "M-40 900 L-40 596 L11 553 L61 488 L112 462 L163 485 L213 516 L264 557 L315 580 L365 590 L416 556 L467 492 L517 422 L568 409 L619 443 L669 514 L720 572 L771 585 L821 548 L872 490 L923 423 L973 375 L1024 374 L1075 424 L1125 481 L1176 533 L1227 561 L1277 526 L1328 482 L1379 452 L1429 472 L1480 536 L1480 900 Z",
  "M-40 900 L-40 715 L18 718 L77 709 L135 698 L194 671 L252 621 L311 582 L369 577 L428 576 L486 609 L545 661 L603 678 L662 687 L720 660 L778 629 L837 596 L895 607 L954 638 L1012 658 L1071 662 L1129 627 L1188 567 L1246 554 L1305 573 L1363 620 L1422 666 L1480 710 L1480 900 Z",
] as const;

/**
 * Animated dawn over the mountains: the summit ASCEND is named after.
 * Layers drift with the pointer for a light parallax; everything stays still
 * when the user asks for reduced motion.
 */
export function AscendScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty("--px", String(event.clientX / window.innerWidth - 0.5));
        el.style.setProperty("--py", String(event.clientY / window.innerHeight - 0.5));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={ref} className="auth-scene" aria-hidden="true">
      <svg className="auth-scene__svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#070a1f" />
            <stop offset="0.22" stopColor="#1a1850" />
            <stop offset="0.38" stopColor="#4a3590" />
            <stop offset="0.5" stopColor="#b25a9e" />
            <stop offset="0.6" stopColor="#f39a7c" />
          </linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.45" r="0.55">
            <stop offset="0" stopColor="#fff1d6" />
            <stop offset="0.45" stopColor="#ffb38a" />
            <stop offset="1" stopColor="#f0679a" />
          </radialGradient>
          <radialGradient id="sunGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffb38a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb38a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ridge0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6c4fb8" />
            <stop offset="1" stopColor="#2b2470" />
          </linearGradient>
          <linearGradient id="ridge1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f2f8c" />
            <stop offset="1" stopColor="#1a1650" />
          </linearGradient>
          <linearGradient id="ridge2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#231c5c" />
            <stop offset="1" stopColor="#0d0b2c" />
          </linearGradient>
          <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a2a78" />
            <stop offset="0.5" stopColor="#1a1548" />
            <stop offset="1" stopColor="#070a1f" />
          </linearGradient>
          <filter id="soft" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>

        <rect width="1440" height="900" fill="url(#sky)" />

        <g className="auth-layer" style={{ ["--depth" as string]: 6 }}>
          {STARS.map(([x, y, r, delay, duration], i) => (
            <circle
              key={i}
              className="auth-star"
              cx={x}
              cy={y}
              r={r}
              style={{ animationDelay: `${delay}s`, animationDuration: `${duration}s` }}
            />
          ))}
          <line className="auth-shooting" x1="0" y1="0" x2="120" y2="0" />
        </g>

        <g className="auth-layer" style={{ ["--depth" as string]: 10 }}>
          <g className="auth-sun">
            <circle cx="640" cy="330" r="280" fill="url(#sunGlow)" className="auth-sun__glow" />
            <circle cx="640" cy="330" r="105" fill="url(#sun)" />
          </g>
        </g>

        <g className="auth-layer" style={{ ["--depth" as string]: 14 }}>
          <path d={RIDGES[0]} fill="url(#ridge0)" />
          <ellipse className="auth-mist auth-mist--a" cx="500" cy="560" rx="420" ry="40" fill="#f6c6e0" opacity="0.18" filter="url(#soft)" />
        </g>
        <g className="auth-layer" style={{ ["--depth" as string]: 22 }}>
          <path d={RIDGES[1]} fill="url(#ridge1)" />
          <ellipse className="auth-mist auth-mist--b" cx="1050" cy="640" rx="460" ry="46" fill="#c7b8ff" opacity="0.16" filter="url(#soft)" />
        </g>
        <g className="auth-layer" style={{ ["--depth" as string]: 30 }}>
          <path d={RIDGES[2]} fill="url(#ridge2)" />
          <rect y="745" width="1440" height="155" fill="url(#lake)" />
          <ellipse cx="640" cy="760" rx="150" ry="10" fill="#ffb38a" opacity="0.5" filter="url(#soft)" />
          <g className="auth-ripples" stroke="#ffd2b0" strokeLinecap="round">
            <line x1="560" y1="772" x2="720" y2="772" strokeWidth="2" opacity="0.5" />
            <line x1="585" y1="790" x2="695" y2="790" strokeWidth="2" opacity="0.4" />
            <line x1="608" y1="810" x2="672" y2="810" strokeWidth="1.5" opacity="0.3" />
            <line x1="626" y1="830" x2="654" y2="830" strokeWidth="1.5" opacity="0.2" />
          </g>
        </g>
      </svg>
      <div className="auth-aurora auth-aurora--a" />
      <div className="auth-aurora auth-aurora--b" />
      <div className="auth-vignette" />
    </div>
  );
}
