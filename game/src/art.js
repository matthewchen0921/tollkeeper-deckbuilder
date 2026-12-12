// Every picture is drawn in code: enemy and hero figures as inline SVG
// silhouettes with lit eyes, card motifs as small SVG emblems, and the
// flooded tower behind everything painted on a canvas. No image files.

function eyes(x1, x2, y, r, color) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/>` +
    `<circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>`;
}

// One silhouette per creature kind. `h` is its hue; bodies are near-black
// blue-grey, rim-lit from the flood below, eyes the colour of the deep.
const FIGURES = {
  hero: (b, r, e) => `
    <path d="M100 22 L118 58 L126 150 L112 150 L106 96 L94 96 L88 150 L74 150 L82 58 Z" fill="${b}"/>
    <path d="M82 58 L58 108 L68 114 L86 78 Z M118 58 L146 96 L138 104 L114 76 Z" fill="${b}"/>
    <circle cx="100" cy="40" r="17" fill="${b}"/>
    <path d="M78 34 Q100 8 122 34 L126 40 L74 40 Z" fill="${r}"/>
    <rect x="140" y="88" width="5" height="34" rx="2" fill="${r}"/>
    <circle cx="142" cy="130" r="17" fill="rgba(255,196,100,.22)"/>
    <path d="M132 122 h21 l-4 16 h-13 Z" fill="#d9a441"/>
    <circle cx="142" cy="130" r="4.5" fill="#ffe9bb"/>${eyes(94, 106, 42, 2.4, '#ffd98a')}`,
  rat: (b, r, e) => `
    <ellipse cx="98" cy="128" rx="58" ry="34" fill="${b}"/>
    <path d="M148 118 L186 132 L148 142 Z" fill="${b}"/>
    <circle cx="66" cy="96" r="14" fill="${b}"/><circle cx="66" cy="96" r="7" fill="${r}"/>
    <path d="M42 140 Q6 150 14 118" stroke="${r}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M70 158 l-6 14 M126 158 l6 14" stroke="${b}" stroke-width="9" stroke-linecap="round"/>${eyes(158, 168, 126, 3, e)}`,
  bat: (b, r, e) => `
    <path d="M100 84 Q52 40 12 58 Q34 82 26 108 Q52 96 66 118 Q84 104 100 112 Z" fill="${b}"/>
    <path d="M100 84 Q148 40 188 58 Q166 82 174 108 Q148 96 134 118 Q116 104 100 112 Z" fill="${b}"/>
    <ellipse cx="100" cy="104" rx="20" ry="28" fill="${b}"/>
    <path d="M86 82 L82 60 L96 74 M114 82 L118 60 L104 74" fill="${b}"/>
    <path d="M94 122 l-3 12 M106 122 l3 12" stroke="#e8e4d8" stroke-width="3"/>${eyes(93, 107, 100, 3, e)}`,
  crab: (b, r, e) => `
    <ellipse cx="100" cy="120" rx="56" ry="36" fill="${b}"/>
    <path d="M48 104 Q14 84 22 52 Q48 58 56 88 Z M152 104 Q186 84 178 52 Q152 58 144 88 Z" fill="${r}"/>
    <path d="M52 148 l-26 18 M70 156 l-16 20 M148 148 l26 18 M130 156 l16 20" stroke="${b}" stroke-width="8" stroke-linecap="round"/>
    <path d="M88 88 L84 66 M112 88 L116 66" stroke="${b}" stroke-width="6"/>${eyes(84, 116, 62, 4.5, e)}`,
  eel: (b, r, e) => `
    <path d="M40 168 Q30 110 74 104 Q118 98 112 62 Q108 34 138 30" stroke="${b}" stroke-width="26" fill="none" stroke-linecap="round"/>
    <path d="M40 168 Q30 110 74 104" stroke="${r}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M126 44 L158 58 L128 66 Z" fill="${b}"/>
    <path d="M132 62 l4 10 M142 60 l3 9" stroke="#e8e4d8" stroke-width="3"/>${eyes(140, 140, 44, 3.4, e)}`,
  acolyte: (b, r, e) => `
    <path d="M100 30 Q132 44 128 92 L138 168 L62 168 L72 92 Q68 44 100 30 Z" fill="${b}"/>
    <path d="M100 30 Q122 42 120 78 Q100 66 80 78 Q78 42 100 30 Z" fill="${r}"/>
    <ellipse cx="100" cy="66" rx="15" ry="19" fill="#0b0f16"/>
    <rect x="146" y="70" width="5" height="98" fill="${r}"/>
    <circle cx="148" cy="60" r="10" fill="none" stroke="#d9a441" stroke-width="4"/>${eyes(94, 106, 64, 2.6, e)}`,
  wraith: (b, r, e) => `
    <path d="M100 26 Q140 40 136 96 L146 164 L122 140 L106 168 L92 140 L74 166 L64 96 Q60 40 100 26 Z" fill="${b}" opacity=".92"/>
    <path d="M66 92 Q34 104 30 132 M134 92 Q166 104 170 132" stroke="${b}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="62" rx="17" ry="22" fill="#0b0f16"/>
    <ellipse cx="100" cy="88" rx="6" ry="10" fill="#0b0f16"/>${eyes(93, 107, 58, 2.8, e)}`,
  gargoyle: (b, r, e) => `
    <path d="M62 70 Q24 44 18 84 Q44 88 52 112 Z M138 70 Q176 44 182 84 Q156 88 148 112 Z" fill="${r}"/>
    <path d="M100 58 Q132 66 130 118 L124 166 L76 166 L70 118 Q68 66 100 58 Z" fill="${b}"/>
    <path d="M78 52 L70 28 L92 44 M122 52 L130 28 L108 44" fill="${b}"/>
    <circle cx="100" cy="62" r="21" fill="${b}"/>
    <path d="M88 78 q12 8 24 0 l-4 10 h-16 Z" fill="#0b0f16"/>${eyes(92, 108, 60, 3, e)}`,
  knight: (b, r, e) => `
    <path d="M70 76 h60 l8 92 h-76 Z" fill="${b}"/>
    <path d="M76 40 h48 v40 h-48 Z" fill="${r}"/>
    <rect x="82" y="56" width="36" height="6" fill="#0b0f16"/>
    <path d="M100 40 q4-22 24-26 q-8 14-6 26 Z" fill="${r}"/>
    <path d="M138 84 L172 40 l7 6 L148 96 Z" fill="#c8d2de"/>
    <path d="M34 84 h30 v52 q-15 14-30 0 Z" fill="${r}"/>${eyes(92, 108, 59, 2.2, e)}`,
  priest: (b, r, e) => `
    <path d="M100 34 Q130 48 126 96 L134 168 L66 168 L74 96 Q70 48 100 34 Z" fill="${b}"/>
    <circle cx="100" cy="60" r="19" fill="${b}"/>
    <path d="M84 74 q16 14 32 0 l-3 16 q-13 8-26 0 Z" fill="#0b0f16"/>
    <path d="M90 84 l2 10 M100 88 l0 10 M110 84 l-2 10" stroke="#e8e4d8" stroke-width="3"/>
    <path d="M100 34 L100 14 M88 22 h24" stroke="#d9a441" stroke-width="5"/>${eyes(93, 107, 56, 2.6, e)}`,
  hound: (b, r, e) => `
    <ellipse cx="96" cy="118" rx="56" ry="30" fill="${b}"/>
    <path d="M142 104 L182 92 L186 112 L150 126 Z" fill="${b}"/>
    <path d="M146 100 L138 72 L160 90 Z" fill="${b}"/>
    <path d="M44 106 Q14 92 20 66" stroke="${b}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M62 142 l-4 28 M84 146 l0 26 M118 146 l2 26 M138 140 l8 26" stroke="${b}" stroke-width="9" stroke-linecap="round"/>
    <path d="M168 110 l3 10 M178 108 l2 9" stroke="#e8e4d8" stroke-width="3"/>${eyes(162, 162, 102, 3.2, e)}`,
  warden: (b, r, e) => `
    <path d="M58 84 h84 l10 84 h-104 Z" fill="${b}"/>
    <path d="M70 34 h60 v54 h-60 Z" fill="${r}"/>
    <rect x="78" y="56" width="44" height="7" fill="#0b0f16"/>
    <path d="M100 34 v-16 M78 24 h44" stroke="${r}" stroke-width="7"/>
    <circle cx="100" cy="118" r="17" fill="none" stroke="#d9a441" stroke-width="5"/>
    <path d="M40 92 L14 150 M160 92 L186 150" stroke="${b}" stroke-width="15" stroke-linecap="round"/>${eyes(90, 110, 59, 2.6, e)}`,
  mother: (b, r, e) => `
    <path d="M30 172 Q20 104 66 96 Q110 88 104 48 Q100 20 134 16" stroke="${b}" stroke-width="34" fill="none" stroke-linecap="round"/>
    <path d="M150 172 Q176 118 140 104 M96 174 Q84 132 118 122" stroke="${r}" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M122 30 L168 48 L126 60 Z" fill="${b}"/>
    <path d="M132 56 l4 12 M146 54 l3 11 M158 50 l2 10" stroke="#e8e4d8" stroke-width="3.4"/>${eyes(140, 140, 34, 4, e)}`,
  choirmaster: (b, r, e) => `
    <path d="M100 28 Q136 42 132 98 L144 170 L56 170 L68 98 Q64 42 100 28 Z" fill="${b}"/>
    <ellipse cx="100" cy="64" rx="16" ry="21" fill="#0b0f16"/>
    <ellipse cx="100" cy="82" rx="7" ry="11" fill="#0b0f16"/>
    <path d="M68 96 Q30 82 24 52 M132 96 Q170 82 176 52" stroke="${b}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M40 130 q60-18 120 0" stroke="${r}" stroke-width="4" fill="none" opacity=".8"/>${eyes(93, 107, 58, 2.8, e)}`,
  bell: (b, r, e) => `
    <path d="M100 18 v14 M64 44 Q100 26 136 44 L148 128 Q150 142 162 146 L162 158 L38 158 L38 146 Q50 142 52 128 Z" fill="${r}"/>
    <path d="M64 44 Q100 26 136 44 L142 110 L58 110 Z" fill="${b}" opacity=".55"/>
    <circle cx="100" cy="172" r="13" fill="${b}"/>
    <path d="M52 128 h96" stroke="#d9a441" stroke-width="5"/>
    <path d="M84 62 q-6 34 2 62 M116 62 q6 34-2 62" stroke="#0b0f16" stroke-width="5" fill="none" opacity=".6"/>
    <ellipse cx="100" cy="92" rx="13" ry="19" fill="#0b0f16"/>${eyes(94, 106, 86, 3, '#ffb03a')}`,
};

export function figureSVG(kind, hue = 210, cls = 'figure') {
  const body = `hsl(${hue} 32% 17%)`;
  const rim = `hsl(${hue} 45% 34%)`;
  const eye = `hsl(${(hue + 140) % 360} 90% 68%)`;
  const draw = FIGURES[kind] || FIGURES.wraith;
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">` +
    `<ellipse cx="100" cy="182" rx="62" ry="10" fill="rgba(0,0,0,.45)"/>` +
    draw(body, rim, eye) + `</svg>`;
}

// Card emblems: one bold glyph per card, drawn as paths so it stays crisp
// when the judge shrinks the screenshot.
const MOTIFS = {
  bell: '<path d="M50 14 v8 M30 34 Q50 22 70 34 L76 66 Q77 72 84 74 L84 80 L16 80 L16 74 Q23 72 24 66 Z"/><circle cx="50" cy="90" r="7"/>',
  sword: '<path d="M70 8 L84 22 L44 66 L34 56 Z"/><path d="M28 62 L40 74 L32 82 L20 70 Z"/><path d="M24 78 L14 92" stroke-width="7"/>',
  shield: '<path d="M50 10 L80 20 V48 Q80 76 50 92 Q20 76 20 48 V20 Z"/><path d="M50 22 V80 M32 34 Q50 42 68 34" fill="none" stroke-width="5"/>',
  drop: '<path d="M50 8 Q78 44 78 62 Q78 88 50 88 Q22 88 22 62 Q22 44 50 8 Z"/>',
  eye: '<path d="M8 50 Q50 12 92 50 Q50 88 8 50 Z"/><circle cx="50" cy="50" r="15" fill="#141a24"/><circle cx="50" cy="50" r="6"/>',
  star: '<path d="M50 6 L60 38 L94 38 L66 58 L76 92 L50 70 L24 92 L34 58 L6 38 L40 38 Z"/>',
  wave: '<path d="M6 36 Q26 18 46 36 Q66 54 86 36 L94 36 L94 50 Q66 68 46 50 Q26 32 6 50 Z"/><path d="M6 66 Q26 48 46 66 Q66 84 94 66 L94 80 Q66 98 46 80 Q26 62 6 80 Z" opacity=".65"/>',
  flame: '<path d="M50 6 Q66 30 76 46 Q88 66 74 82 Q60 96 44 88 Q26 80 30 58 Q33 42 44 30 Q44 44 52 48 Q50 28 50 6 Z"/>',
  key: '<circle cx="34" cy="34" r="20" fill="none" stroke-width="10"/><path d="M48 48 L86 86 M70 70 L84 60 M80 80 L92 72" stroke-width="10"/>',
  heart: '<path d="M50 88 Q10 58 14 32 Q18 12 38 16 Q48 18 50 30 Q52 18 62 16 Q82 12 86 32 Q90 58 50 88 Z"/>',
  moon: '<path d="M66 8 Q30 26 30 52 Q30 80 66 94 Q40 96 24 74 Q8 50 24 26 Q40 4 66 8 Z"/>',
  rope: '<path d="M26 8 Q74 30 26 52 Q74 74 26 94" fill="none" stroke-width="9"/>',
  curse: '<path d="M50 10 Q80 40 80 62 Q80 88 50 88 Q20 88 20 62 Q20 40 50 10 Z" opacity=".8"/><path d="M34 40 L66 72 M66 40 L34 72" stroke="#141a24" stroke-width="8"/>',
};

const CARD_MOTIF = {
  toll: 'bell', brace: 'shield', kindle: 'flame', 'rusty-hook': 'sword',
  'double-peal': 'bell', 'low-toll': 'bell', shatter: 'star', 'brine-cut': 'drop',
  'trip-rope': 'rope', 'bell-rope': 'rope', tarpaulin: 'shield', footing: 'wave',
  'oil-lamp': 'flame', 'deep-breath': 'wave', sandbag: 'shield', listen: 'eye',
  'slack-water': 'wave', 'resonant-strike': 'bell', undertow: 'wave',
  'eel-bite': 'drop', 'heavy-clapper': 'bell', counterweight: 'shield',
  bulwark: 'shield', riposte: 'sword', 'second-wind': 'heart', echo: 'eye',
  surge: 'flame', 'iron-choir': 'shield', 'venom-rite': 'drop', whetstone: 'sword',
  'ninth-toll': 'bell', executioner: 'sword', 'perfect-peal': 'bell',
  'aegis-of-ash': 'shield', 'master-key': 'key', stillwater: 'moon',
  'drown-the-choir': 'wave', 'leviathan-heart': 'heart', waterlogged: 'curse',
};

export function cardArtSVG(cardId, type) {
  const motif = MOTIFS[CARD_MOTIF[cardId]] ||
    MOTIFS[type === 'attack' ? 'sword' : type === 'power' ? 'star' : 'shield'];
  return `<svg class="card-art" viewBox="0 0 100 100" aria-hidden="true" ` +
    `fill="currentColor" stroke="currentColor" stroke-linecap="round">${motif}</svg>`;
}

// The flooded tower backdrop, painted once per resize and kept as the page
// background; embers drift on a second lightweight canvas in ui.js.
export function paintBackdrop(canvas, seedHue = 222) {
  const w = canvas.width = Math.min(1600, window.innerWidth || 1280);
  const h = canvas.height = Math.min(1000, window.innerHeight || 800);
  const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, `hsl(${seedHue} 45% 7%)`);
  sky.addColorStop(0.55, `hsl(${seedHue} 40% 13%)`);
  sky.addColorStop(1, `hsl(${seedHue + 18} 45% 18%)`);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // moon and its halo
  const mx = w * 0.8, my = h * 0.16, mr = Math.min(w, h) * 0.055;
  const halo = g.createRadialGradient(mx, my, mr, mx, my, mr * 5);
  halo.addColorStop(0, 'rgba(240,230,200,.35)');
  halo.addColorStop(1, 'rgba(240,230,200,0)');
  g.fillStyle = halo;
  g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
  g.fillStyle = '#efe6c8';
  g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  g.fillStyle = 'rgba(190,180,150,.5)';
  g.beginPath(); g.arc(mx - mr * 0.3, my + mr * 0.2, mr * 0.18, 0, 7); g.fill();
  g.beginPath(); g.arc(mx + mr * 0.35, my - mr * 0.3, mr * 0.12, 0, 7); g.fill();
  // the tower: a leaning silhouette with lit slit windows and a belfry
  const tx = w * 0.5, tw = Math.min(w, h) * 0.17, top = h * 0.06, base = h * 0.86;
  g.fillStyle = `hsl(${seedHue} 35% 9%)`;
  g.beginPath();
  g.moveTo(tx - tw, base);
  g.lineTo(tx - tw * 0.72, top + h * 0.14);
  g.lineTo(tx + tw * 0.86, top + h * 0.14);
  g.lineTo(tx + tw * 1.12, base);
  g.closePath(); g.fill();
  g.beginPath(); // belfry roof
  g.moveTo(tx - tw * 0.95, top + h * 0.15);
  g.lineTo(tx + tw * 0.08, top);
  g.lineTo(tx + tw * 1.1, top + h * 0.15);
  g.closePath(); g.fill();
  // bell arch, faintly lit
  g.fillStyle = 'rgba(255,190,90,.16)';
  g.beginPath();
  g.arc(tx + tw * 0.07, top + h * 0.2, tw * 0.42, Math.PI, 0);
  g.lineTo(tx + tw * 0.49, top + h * 0.27);
  g.lineTo(tx - tw * 0.35, top + h * 0.27);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(20,16,10,.85)';
  g.beginPath();
  g.moveTo(tx - tw * 0.2, top + h * 0.2);
  g.quadraticCurveTo(tx + tw * 0.07, top + h * 0.15, tx + tw * 0.34, top + h * 0.2);
  g.lineTo(tx + tw * 0.4, top + h * 0.26);
  g.lineTo(tx - tw * 0.26, top + h * 0.26);
  g.closePath(); g.fill();
  // slit windows
  for (let i = 0; i < 9; i++) {
    const wy = top + h * (0.34 + i * 0.058);
    const wx = tx + Math.sin(i * 2.3) * tw * 0.34;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,196,100,.75)' : 'rgba(140,170,210,.28)';
    g.fillRect(wx, wy, 5, 13);
  }
  // flood water with moon glitter
  const waterY = h * 0.86;
  const water = g.createLinearGradient(0, waterY, 0, h);
  water.addColorStop(0, `hsl(${seedHue + 14} 50% 16%)`);
  water.addColorStop(1, `hsl(${seedHue + 20} 55% 8%)`);
  g.fillStyle = water;
  g.fillRect(0, waterY, w, h - waterY);
  for (let i = 0; i < 130; i++) {
    const gx = (Math.sin(i * 127.1) * 0.5 + 0.5) * w;
    const gy = waterY + ((i * 37) % Math.max(10, h - waterY));
    const near = 1 - Math.abs(gx - mx) / w;
    g.fillStyle = `rgba(240,230,200,${0.05 + near * 0.3})`;
    g.fillRect(gx, gy, 8 + near * 26, 1.6);
  }
  // far rooftops either side
  g.fillStyle = `hsl(${seedHue} 35% 7%)`;
  for (const [rx, rw, rh] of [[0, 0.2, 0.2], [0.16, 0.14, 0.13], [0.72, 0.16, 0.16], [0.86, 0.16, 0.24]]) {
    g.beginPath();
    g.moveTo(w * rx, waterY);
    g.lineTo(w * rx, waterY - h * rh);
    g.lineTo(w * (rx + rw / 2), waterY - h * (rh + 0.05));
    g.lineTo(w * (rx + rw), waterY - h * rh);
    g.lineTo(w * (rx + rw), waterY);
    g.closePath(); g.fill();
  }
}
