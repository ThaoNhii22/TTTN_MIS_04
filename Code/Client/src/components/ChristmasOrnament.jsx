import { useState } from 'react';

const artwork = {
  tree: (
    <>
      <rect x="14" y="23" width="4" height="6" rx="1" fill="#8e5c3d" />
      <path d="M16 5 7.6 15h4L5.5 22.5c-.6.8 0 1.8.9 1.8h19.2c1 0 1.5-1 .9-1.8L20.4 15h4Z" fill="#296a50" />
      <path d="M16 9.5 8.2 19.1h15.6Z" fill="#3e8a64" />
      <path d="m16 2 1 2.1 2.3.4-1.6 1.6.4 2.3L16 7.3l-2.1 1.1.4-2.3-1.6-1.6 2.3-.4Z" fill="#edbd63" />
      <circle cx="13" cy="15" r="1.5" fill="#ffe1a0" />
      <circle cx="19" cy="18" r="1.5" fill="#d24d63" />
      <circle cx="12" cy="21" r="1.4" fill="#d24d63" />
      <circle cx="21.7" cy="22" r="1.2" fill="#ffe1a0" />
    </>
  ),
  candy: (
    <>
      <path d="M12 27V10a6 6 0 0 1 12 0v2" fill="none" stroke="#eed1b1" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M12 27V10a6 6 0 0 1 12 0v2" fill="none" stroke="#fff8ea" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 27V10a6 6 0 0 1 12 0v2" fill="none" stroke="#b7324e" strokeWidth="5" strokeDasharray="2.2 4.4" />
      <path d="m5 13 .8 2.1L8 16l-2.2.9L5 19l-.8-2.1L2 16l2.2-.9Z" fill="#edbd63" />
    </>
  ),
  stocking: (
    <>
      <path d="M12 8h12l-.9 13.1c-.3 3-2 4.4-5 5.2l-6.3 1.9c-3.1.8-5.4-.4-6.3-3.1-.6-2.1.8-4.1 3.2-4.9l4-1.3Z" fill="#b7324e" />
      <path d="m7.6 20.8 3.4-1.2c-.4 2.5.5 5.5 2.2 7.9l-1.4.4c-3 .9-5.2-.3-6-2.6-.7-2 .2-3.7 1.8-4.5ZM23.2 18l-.2 3.1c-.2 2.5-1.3 3.8-3.2 4.6-1.3-3.5.1-6.3 3.4-7.7Z" fill="#f0c36a" />
      <path d="M23 6V4a1.75 1.75 0 1 1 3.5 0v2" fill="none" stroke="#dbad58" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="10" y="5" width="15.5" height="5.2" rx="2.1" fill="#fff8e9" />
      <path d="M18 12.7v5.1m-2.2-3.9 4.4 2.6m0-2.6-4.4 2.6" stroke="#ffe7c3" strokeWidth="0.85" strokeLinecap="round" />
    </>
  ),
  scan: (
    <>
      <path d="M4 12V5h7m10 0h7v7m0 9v7h-7m-10 0H4v-7" fill="none" stroke="#f8d69b" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11h5v5h-5zm8 0h5v5h-5zm-8 8h5v5h-5zm8 0h2v2h-2zm3 3h2v2h-2z" fill="#fff5dc" />
      <path d="M8 17.5h16" stroke="#ef7890" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  hourglass: (
    <>
      <path d="M9 5h14v3c0 5-4 6-6 8 2 2 6 3 6 8v3H9v-3c0-5 4-6 6-8-2-2-6-3-6-8Z" fill="#fff1cb" stroke="#efc776" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M11 11h10c-1 3-4 4-5 6-1-2-4-3-5-6Zm0 14c0-3 3-5 5-5s5 2 5 5Z" fill="#c94b66" />
      <path d="M7 5h18M7 27h18" stroke="#f5ca7b" strokeWidth="2.7" strokeLinecap="round" />
    </>
  ),
  gift: (
    <>
      <path d="M16 11c-3-1-8-2-8-5 0-4 6-3 8 5Zm0 0c3-1 8-2 8-5 0-4-6-3-8 5Z" fill="none" stroke="#f6d280" strokeWidth="2.3" />
      <rect x="6" y="12" width="20" height="16" rx="3" fill="#c73755" />
      <rect x="4" y="11" width="24" height="6" rx="2" fill="#ed728b" />
      <path d="M16 11v17" stroke="#f8d992" strokeWidth="4" />
    </>
  ),
  star: (
    <>
      <path d="m16 3 4 8 9 1.4-6.5 6.4L24 28l-8-4.3L8 28l1.5-9.2L3 12.4l9-1.4Z" fill="#f5c875" stroke="#ffe8b4" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M16 9v8m-4-4h8" stroke="#fff8e9" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  hat: (
    <>
      <path d="M5 22C5 13 10 5 17 5c5 0 10 4 12 9l-4 4c-3-4-5-5-8-5 3 3 4 6 4 9Z" fill="#d54763" stroke="#ff9aa7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M5 22q9-3 17 0c3 1 3 5 0 6H5c-3-1-3-5 0-6Z" fill="#fff8e9" />
      <circle cx="27" cy="16" r="4" fill="#fff8e9" />
    </>
  ),
  snowflake: (
    <path d="M16 3v26M5 9l22 14M5 23 27 9M12 5l4 4 4-4m-8 22 4-4 4 4M5 14l5-2-1-5m14 18-1-5 5-2M5 18l5 2-1 5M23 7l-1 5 5 2" fill="none" stroke="#fff0ca" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  ),
};

function ChristmasOrnament({ name, label }) {
  const [taps, setTaps] = useState(0);

  return (
    <button
      type="button"
      className={`christmas-ornament christmas-ornament--${name}`}
      aria-label={label}
      onClick={() => setTaps((count) => count + 1)}
    >
      <span key={taps} className={taps ? 'christmas-ornament__art is-tapped' : 'christmas-ornament__art'} aria-hidden="true">
        <svg viewBox="0 0 32 32" focusable="false">{artwork[name]}</svg>
      </span>
      {taps > 0 && <span key={`spark-${taps}`} className="christmas-ornament__spark" aria-hidden="true">✦</span>}
    </button>
  );
}

export default ChristmasOrnament;
