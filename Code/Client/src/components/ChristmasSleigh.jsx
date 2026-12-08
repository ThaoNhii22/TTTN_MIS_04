import { useState } from 'react';

function Reindeer({ transform }) {
  return (
    <g transform={transform}>
      <path d="M11 22Q4 13 1 17Q4 23 11 23" fill="#d89b6c" />
      <path d="M31 16 29 9l2-7m-2 7-5-3-1-4m12 14 3-8 5-4m-5 4 1-7" fill="none" stroke="#f4ce96" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 31q6-1 9 2L9 44l-7-1m25-12q6-1 7 2l7 7 6-2" fill="none" stroke="#d89b6c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 23c3-6 12-7 22-2l3-8q6-5 13 4l5 3-1 5q-4 3-12-1l-4 9q-5 8-19 3-9-2-7-13Z" fill="#e6ae7c" />
      <path d="m29 22 8 4" stroke="#a02c48" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="21" r="3.1" fill="#fa6f77" />
      <circle cx="40" cy="17" r="1.2" fill="#481929" />
      <circle cx="33" cy="27" r="1.9" fill="#ffe2a2" />
    </g>
  );
}

function SleighBody() {
  return (
    <>
      <path d="M71 96q29 11 62 1l10-10q4-4 8 0 3 3 0 7l-14 15q-8 10-22 10H96q-19 0-25-17Z" fill="#a92c4d" stroke="#ffd693" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M96 118v9m29-11 3 9m-52 3h68q13 0 16-10" fill="none" stroke="#ffe3a9" strokeWidth="3.3" strokeLinecap="round" />
      <path d="M83 106q14 7 31 4" fill="none" stroke="#ee7891" strokeWidth="1.5" strokeLinecap="round" />
    </>
  );
}

function SleighTeam() {
  return (
    <>
      <path d="M142 99q38 0 59-12m27-6 25-9" fill="none" stroke="#ffe4a8" strokeWidth="1.6" />
      <Reindeer transform="translate(243 45)" />
      <Reindeer transform="translate(187 57)" />
    </>
  );
}

export function ChristmasGiftSleigh({ className = 'navbar__sleigh' }) {
  return (
    <svg className={className} viewBox="64 41 237 93" aria-hidden="true" focusable="false">
      <SleighTeam />
      <g transform="rotate(-9 92 92)">
        <rect x="77" y="76" width="30" height="26" rx="3" fill="#f6bc66" />
        <path d="M92 76v22m-15-13h30m-15-9c-3-10-15-10-12-4 1 3 7 4 12 4 2-10 14-11 12-5-1 3-6 5-12 5" fill="none" stroke="#a42d4d" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 118 91)">
        <rect x="105" y="70" width="26" height="32" rx="3" fill="#e9647d" />
        <path d="M118 70v28m-13-18h26m-13-10c-3-8-12-10-11-4 1 2 7 4 11 4 2-8 11-10 11-5 0 3-6 5-11 5" fill="none" stroke="#ffe7af" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <SleighBody />
    </svg>
  );
}

function ChristmasSleigh() {
  const [flights, setFlights] = useState(0);

  return (
    <button
      type="button"
      className="christmas-sleigh"
      aria-label="Cho ông già Noel bay cùng tuần lộc"
      onClick={() => setFlights((count) => count + 1)}
    >
      <svg viewBox="0 0 380 174" aria-hidden="true" focusable="false">
        <circle className="christmas-sleigh__halo" cx="270" cy="72" r="52" fill="#f4c98a" opacity=".12" />
        <circle cx="270" cy="72" r="42" fill="#fee4aa" opacity=".94" />
        <circle cx="256" cy="55" r="5" fill="#eac890" opacity=".62" />
        <circle cx="287" cy="88" r="8" fill="#eac890" opacity=".52" />
        <g stroke="#ffe4ac" strokeWidth="1.5" strokeLinecap="round">
          <path className="christmas-sleigh__spark" d="M95 29v14m-7-7h14" />
          <path className="christmas-sleigh__spark" d="M179 43v10m-5-5h10" />
          <path className="christmas-sleigh__stars" d="M339 51v16m-8-8h16M55 103v10m-5-5h10m130 23v12m-6-6h12m116-20v10m-5-5h10" />
        </g>
        <path d="M32 143c24 9 46 6 65-2m-75-7c18 5 35 4 48-2" fill="none" stroke="#f6d398" strokeOpacity=".46" strokeWidth="1.4" strokeLinecap="round" />
        <g key={flights} className="christmas-sleigh__flight">
          <SleighTeam />
          <path d="M81 103q-17-19-8-25 9-5 19 2l7 17Z" fill="#c39864" />
          <path d="M100 97q-1-15 14-20l11 5 7 10 9-3" fill="#df4b67" stroke="#df4b67" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="117" cy="72" r="8" fill="#f5b992" />
          <path d="M111 73q7 6 14 0l1 3q-1 10-9 12-9-5-6-15Z" fill="#fff5df" />
          <path d="M104 69q-1-15 12-15 10 0 13 10l-6-2 1 6Z" fill="#df4b67" />
          <path d="M105 69h19" stroke="#fff5df" strokeWidth="4" strokeLinecap="round" />
          <circle cx="130" cy="64" r="3" fill="#fff5df" />
          <circle cx="121" cy="72" r="1" fill="#481929" />
          <circle cx="142" cy="89" r="3.5" fill="#fff5df" />
          <SleighBody />
        </g>
      </svg>
    </button>
  );
}

export default ChristmasSleigh;
