'use strict';
/* ======================= رسم المباني (SVG) ======================= */
const ART = {
  furnace: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="fxStone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7f97"/><stop offset="1" stop-color="#26404f"/></linearGradient>
      <radialGradient id="fxFire" cx="50%" cy="60%" r="60%"><stop offset="0" stop-color="#fff3b0"/><stop offset="45%" stop-color="#ffb347"/><stop offset="100%" stop-color="#ff5e1a"/></radialGradient>
      <linearGradient id="fxSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2fbff"/><stop offset="1" stop-color="#a8cfe6"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="24" ry="5" fill="#0b1a26" opacity=".55"/>
    <path d="M14 56 L18 30 L46 30 L50 56 Z" fill="url(#fxStone)"/>
    <path d="M18 30 L46 30 L44 25 L20 25 Z" fill="#6f93a9"/>
    <path d="M20 25 L44 25 L42 21 L22 21 Z" fill="url(#fxSnow)"/>
    <rect x="27" y="8" width="10" height="14" rx="2" fill="#3d5c70"/>
    <rect x="26" y="6" width="12" height="4" rx="2" fill="url(#fxSnow)"/>
    <circle cx="32" cy="4" r="4" fill="#cfe9ff" opacity=".35"/>
    <circle cx="37" cy="1" r="3" fill="#cfe9ff" opacity=".2"/>
    <path d="M23 56 L23 42 Q32 30 41 42 L41 56 Z" fill="#132430"/>
    <path d="M26 56 L26 44 Q32 36 38 44 L38 56 Z" fill="url(#fxFire)"/>
    <path d="M29 56 L29 48 Q32 43 35 48 L35 56 Z" fill="#fff6c9" opacity=".85"/>
    <rect x="10" y="52" width="6" height="4" rx="1" fill="#4a6f88"/>
    <rect x="48" y="52" width="6" height="4" rx="1" fill="#4a6f88"/>
  </svg>`,

  shelter: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="shWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5433"/><stop offset="1" stop-color="#42291a"/></linearGradient>
      <linearGradient id="shSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fc9e0"/></linearGradient>
      <linearGradient id="shWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffab3d"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="55" rx="23" ry="5" fill="#0b1a26" opacity=".5"/>
    <rect x="16" y="32" width="32" height="22" rx="3" fill="url(#shWall)"/>
    <path d="M10 33 L32 14 L54 33 Z" fill="#5b3d26"/>
    <path d="M10 33 L32 14 L54 33 Z" fill="url(#shSnow)" opacity=".9" transform="translate(0,-3) scale(.98)"/>
    <rect x="22" y="39" width="9" height="9" rx="1.5" fill="url(#shWin)"/>
    <rect x="35" y="39" width="9" height="9" rx="1.5" fill="url(#shWin)" opacity=".8"/>
    <rect x="30" y="46" width="4" height="8" rx="1" fill="#2c1a10"/>
    <circle cx="45" cy="12" r="4" fill="#cfe9ff" opacity=".25"/>
    <circle cx="50" cy="8" r="3" fill="#cfe9ff" opacity=".18"/>
  </svg>`,

  hunter: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="hnWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d4a2e"/><stop offset="1" stop-color="#3a2416"/></linearGradient>
      <linearGradient id="hnMeat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e05c4a"/><stop offset="1" stop-color="#8f2b22"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="55" rx="22" ry="5" fill="#0b1a26" opacity=".5"/>
    <rect x="14" y="36" width="26" height="18" rx="2" fill="url(#hnWall)"/>
    <path d="M9 37 L27 22 L45 37 Z" fill="#5b3d26"/>
    <path d="M9 37 L27 22 L45 37 Z" fill="#dff2ff" opacity=".85" transform="translate(0,-2) scale(.97)"/>
    <rect x="24" y="42" width="7" height="12" rx="1" fill="#2c1a10"/>
    <rect x="45" y="30" width="3" height="25" rx="1" fill="#6b4a2f"/>
    <rect x="40" y="30" width="13" height="3" rx="1" fill="#6b4a2f"/>
    <path d="M43 33 q-2 5 0 8 q3 2 5 0 q2 -4 0 -8 z" fill="url(#hnMeat)"/>
    <path d="M49 33 q-2 4 0 7 q3 2 4 0 q2 -3 0 -7 z" fill="url(#hnMeat)" opacity=".9"/>
    <path d="M52 20 L58 12" stroke="#8a6a4a" stroke-width="2" stroke-linecap="round"/>
    <path d="M52 20 L60 20" stroke="#8a6a4a" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  sawmill: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="swWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5433"/><stop offset="1" stop-color="#3f2717"/></linearGradient>
      <linearGradient id="swLog" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c08a52"/><stop offset="1" stop-color="#7d5326"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="23" ry="5" fill="#0b1a26" opacity=".5"/>
    <rect x="18" y="32" width="28" height="20" rx="2" fill="url(#swWall)"/>
    <path d="M13 33 L32 18 L51 33 Z" fill="#5b3d26"/>
    <path d="M13 33 L32 18 L51 33 Z" fill="#dff2ff" opacity=".85" transform="translate(0,-2) scale(.96)"/>
    <circle cx="32" cy="42" r="7" fill="#9fb6c4"/>
    <circle cx="32" cy="42" r="7" fill="none" stroke="#dff2ff" stroke-width="1.4" stroke-dasharray="2 2"/>
    <circle cx="32" cy="42" r="2" fill="#5b7285"/>
    <rect x="8" y="50" width="16" height="6" rx="3" fill="url(#swLog)"/>
    <rect x="40" y="50" width="16" height="6" rx="3" fill="url(#swLog)"/>
    <ellipse cx="8" cy="53" rx="2.4" ry="3" fill="#e8c79a"/>
    <ellipse cx="56" cy="53" rx="2.4" ry="3" fill="#e8c79a"/>
  </svg>`,

  coalmine: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="cmRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8598"/><stop offset="1" stop-color="#2a3f4e"/></linearGradient>
      <radialGradient id="cmDark" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#0a141c"/><stop offset="100%" stop-color="#152734"/></radialGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="24" ry="5" fill="#0b1a26" opacity=".5"/>
    <path d="M6 56 L10 26 L20 18 L44 18 L54 26 L58 56 Z" fill="url(#cmRock)"/>
    <path d="M10 26 L20 18 L44 18 L54 26 Z" fill="#dff2ff" opacity=".8"/>
    <path d="M22 56 L22 38 Q32 28 42 38 L42 56 Z" fill="url(#cmDark)"/>
    <rect x="20" y="34" width="3" height="22" rx="1" fill="#7a5433"/>
    <rect x="41" y="34" width="3" height="22" rx="1" fill="#7a5433"/>
    <rect x="19" y="33" width="26" height="3" rx="1.5" fill="#8a6440"/>
    <circle cx="27" cy="47" r="1.6" fill="#ffd166" opacity=".9"/>
    <circle cx="34" cy="49" r="1.2" fill="#ffd166" opacity=".7"/>
    <rect x="44" y="48" width="12" height="7" rx="2" fill="#4a6070"/>
    <circle cx="47" cy="50" r="1.6" fill="#121a20"/><circle cx="52" cy="50" r="1.6" fill="#121a20"/>
    <path d="M46 47 q4 -3 8 0" stroke="#121a20" stroke-width="2.4" fill="none"/>
  </svg>`,

  smelter: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="smStone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b8d99"/><stop offset="1" stop-color="#33454f"/></linearGradient>
      <linearGradient id="smGlow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a1a"/><stop offset="1" stop-color="#ffd166"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="23" ry="5" fill="#0b1a26" opacity=".5"/>
    <path d="M16 56 L18 34 L46 34 L48 56 Z" fill="url(#smStone)"/>
    <path d="M18 34 L46 34 L44 29 L20 29 Z" fill="#93a9b6"/>
    <path d="M20 29 L44 29 L42 25 L22 25 Z" fill="#dff2ff" opacity=".85"/>
    <rect x="28" y="10" width="9" height="16" rx="2" fill="#4a5c66"/>
    <rect x="27" y="8" width="11" height="4" rx="2" fill="#dff2ff" opacity=".8"/>
    <rect x="24" y="42" width="16" height="14" rx="2" fill="#101a20"/>
    <rect x="26" y="45" width="12" height="11" rx="2" fill="url(#smGlow)" opacity=".95"/>
    <rect x="8" y="50" width="14" height="5" rx="2" fill="#5c7383"/>
    <rect x="42" y="50" width="14" height="5" rx="2" fill="#5c7383"/>
    <rect x="44" y="44" width="12" height="4" rx="1" fill="#8fa7b5"/>
    <rect x="44" y="39" width="12" height="4" rx="1" fill="#a9c0cd"/>
    <circle cx="32" cy="6" r="4" fill="#ffd166" opacity=".25"/>
  </svg>`,

  barracks: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="bkTent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f6b63"/><stop offset="1" stop-color="#1d3a36"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="23" ry="5" fill="#0b1a26" opacity=".5"/>
    <path d="M8 56 L32 16 L56 56 Z" fill="url(#bkTent)"/>
    <path d="M32 16 L56 56 L40 56 Z" fill="#2b4f49" opacity=".8"/>
    <path d="M8 56 L32 16 L32 56 Z" fill="#dff2ff" opacity=".12"/>
    <path d="M28 56 L32 40 L36 56 Z" fill="#0d1a18"/>
    <path d="M32 16 L32 6" stroke="#8a6440" stroke-width="2"/>
    <path d="M32 6 L46 10 L32 14 Z" fill="#ff8a3d"/>
    <path d="M12 44 L22 34" stroke="#cfe9ff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M52 44 L42 34" stroke="#cfe9ff" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="22" cy="34" r="2" fill="#ffd166"/><circle cx="42" cy="34" r="2" fill="#ffd166"/>
  </svg>`,

  infirmary: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="ifTent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f4fb"/><stop offset="1" stop-color="#a9c8da"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="56" rx="22" ry="5" fill="#0b1a26" opacity=".5"/>
    <path d="M10 56 L32 18 L54 56 Z" fill="url(#ifTent)"/>
    <path d="M32 18 L54 56 L42 56 Z" fill="#c3dbe8" opacity=".7"/>
    <path d="M29 40 h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5 z" fill="#e0574f"/>
    <path d="M32 18 L32 10" stroke="#8a6440" stroke-width="2"/>
    <path d="M32 10 L44 13 L32 16 Z" fill="#5be08a"/>
  </svg>`,

  tower: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient id="twWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6440"/><stop offset="1" stop-color="#4a2f1c"/></linearGradient>
    </defs>
    <ellipse cx="32" cy="57" rx="18" ry="4" fill="#0b1a26" opacity=".5"/>
    <path d="M22 56 L26 30 L38 30 L42 56 Z" fill="url(#twWood)"/>
    <path d="M24 50 L40 38 M40 50 L24 38" stroke="#2c1a10" stroke-width="1.6" opacity=".7"/>
    <rect x="20" y="24" width="24" height="8" rx="2" fill="#6b4a2f"/>
    <path d="M16 24 L32 10 L48 24 Z" fill="#dff2ff"/>
    <path d="M16 24 L32 10 L48 24 Z" fill="#a8cfe6" opacity=".5" transform="translate(0,2) scale(.95)"/>
    <circle cx="32" cy="30" r="3" fill="#ffe9a8"/>
    <path d="M32 30 L52 20 L52 40 Z" fill="#ffe9a8" opacity=".13"/>
  </svg>`,

  soldier: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="20" r="9" fill="#cfe0ea"/>
    <path d="M18 56 q0 -18 14 -18 q14 0 14 18 z" fill="#3f6b63"/>
    <path d="M32 14 a10 10 0 0 1 10 8 h-20 a10 10 0 0 1 10 -8z" fill="#8fa7b5"/>
    <path d="M42 38 L56 22" stroke="#cfe9ff" stroke-width="3" stroke-linecap="round"/>
    <path d="M52 18 l6 6 l-6 2 z" fill="#ffd166"/>
  </svg>`,

  people: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="24" cy="22" r="7" fill="#cfe0ea"/><circle cx="42" cy="24" r="6" fill="#b9cfdd"/>
    <path d="M12 56 q0 -16 12 -16 q12 0 12 16 z" fill="#3f6b63"/>
    <path d="M32 56 q0 -14 10 -14 q10 0 10 14 z" fill="#2b4f49"/>
  </svg>`,

  wall: () => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="8" y="34" width="14" height="20" rx="2" fill="#cfe9ff" opacity=".9"/>
    <rect x="25" y="28" width="14" height="26" rx="2" fill="#b6d9ee"/>
    <rect x="42" y="34" width="14" height="20" rx="2" fill="#cfe9ff" opacity=".9"/>
    <rect x="6" y="30" width="18" height="5" rx="2" fill="#eaf7ff"/>
    <rect x="23" y="24" width="18" height="5" rx="2" fill="#eaf7ff"/>
    <rect x="40" y="30" width="18" height="5" rx="2" fill="#eaf7ff"/>
  </svg>`
};

function iconOf(id) { return (ART[id] || ART.shelter)(); }

/* ======================= أيقونات صغيرة ======================= */
const IC = {
  meat: '<svg class="ic" viewBox="0 0 24 24"><path d="M14.5 3.5c2.6-1.6 5.4-.6 6.2 1.6.8 2.2-.6 4.6-3 5.6l-1 .4-6.6 6.6a3.4 3.4 0 1 1-4.6-4.6L12.1 6.5l.4-1c.5-1 .9-1.5 2-2z" opacity=".95"/><circle cx="6.4" cy="17.6" r="2.2" fill="#0b1a26" opacity=".45"/></svg>',
  wood: '<svg class="ic" viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="6" rx="3"/><ellipse cx="21" cy="10" rx="1.6" ry="3" fill="#0b1a26" opacity=".35"/><rect x="4.5" y="14" width="15" height="5.4" rx="2.7" opacity=".85"/><ellipse cx="19.6" cy="16.7" rx="1.3" ry="2.6" fill="#0b1a26" opacity=".3"/></svg>',
  coal: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 15.5l4.6-6.2 4.2 2.3 3-3.6 4.2 4.4-2.4 6.2H6.6z"/><path d="M8 9.6l3.2-3.4 3 2.1-2.6 3.2z" opacity=".6"/></svg>',
  iron: '<svg class="ic" viewBox="0 0 24 24"><path d="M7 5h10l2 4.6H5z"/><path d="M4.4 11h15.2l1.8 4.4H2.6z" opacity=".8"/><path d="M2.6 16.8h18.8l-1 3.2H3.6z" opacity=".6"/></svg>',
  fire: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2.5c3.6 4 6.4 6.3 6.4 10.2A6.4 6.4 0 0 1 12 19.1a6.4 6.4 0 0 1-6.4-6.4c0-2.2 1-3.7 2.5-5.5.6 1.5 1.3 2.3 2.2 2.7C10 6.6 10.6 4.6 12 2.5z"/><path d="M12 21.5c1.6 0 2.8-1.1 2.8-2.6 0-1.5-1.2-2.6-2.8-4.3-1.6 1.7-2.8 2.8-2.8 4.3 0 1.5 1.2 2.6 2.8 2.6z" opacity=".55"/></svg>',
  sword: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 3l6.2 1.2 9.6 9.6-2.2 2.2-9.6-9.6L3 3z"/><path d="M3 21l4.2-4.2 1.6 1.6L4.6 22z"/><path d="M14.6 18.4l1.4-1.4 3.4 3.4-1.4 1.4z" opacity=".7"/></svg>',
  people: '<svg class="ic" viewBox="0 0 24 24"><circle cx="8.5" cy="8" r="3.2"/><circle cx="16.5" cy="9.2" r="2.6" opacity=".8"/><path d="M2.6 20c0-3.6 2.6-6.2 5.9-6.2s5.9 2.6 5.9 6.2z"/><path d="M14.6 20c0-2.8 1.7-4.9 4-4.9 1.9 0 3.4 1.5 3.4 3.6V20z" opacity=".8"/></svg>',
  snow: '<svg class="ic" viewBox="0 0 24 24"><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8"/><path d="M12 6l2.4 2.2M12 6L9.6 8.2M12 18l2.4-2.2M12 18l-2.4-2.2"/></g></svg>',
  wall: '<svg class="ic" viewBox="0 0 24 24"><path d="M2.5 6h6v4.5h-6zM9.5 6h5v4.5h-5zM15.5 6h6v4.5h-6z" opacity=".95"/><path d="M2.5 11.5h4.5v4.5H2.5zM8 11.5h5v4.5H8zM14 11.5h7.5v4.5H14z" opacity=".75"/><path d="M2.5 17h6v4.5h-6zM9.5 17h5v4.5h-5zM15.5 17h6v4.5h-6z" opacity=".55"/></svg>',
  lock: '<svg class="ic" viewBox="0 0 24 24"><rect x="4.5" y="10" width="15" height="11" rx="3"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5.4l3.4 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  up: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 4l7 8h-4.6v8H9.6v-8H5z"/></svg>',
  shield: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2.6l8 3v6.2c0 5-3.4 8.4-8 9.6-4.6-1.2-8-4.6-8-9.6V5.6z"/><path d="M12 6.4l4.6 1.7v3.9c0 3-2 5-4.6 5.9-2.6-.9-4.6-2.9-4.6-5.9V8.1z" fill="#0b1a26" opacity=".35"/></svg>'
};

RES.meat.ico = IC.meat; RES.wood.ico = IC.wood; RES.coal.ico = IC.coal; RES.iron.ico = IC.iron;
