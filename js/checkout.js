/* ============================================================
   假結帳 + 開箱 / 開盲抽畫面（電腦版、手機版共用）
   ------------------------------------------------------------
   流程：購物車按「嚴肅結帳」
         → 結帳加載畫面（像人生重來藥：黑底、文字、進度條、百分比）
         → 開箱畫面：剛買的商品一件一件置中顯示，背景壓暗，左右箭頭 / 滑動 / 鍵盤 ← → 切換
   ・數量 3 的商品會拆成 3 張，一次一抽。
   ・有特殊效果的商品（縮小藥、人生重來藥、俐三的血、黃金瓦仔、爆肝藥、美好的藥）：
       滑鼠移上去發光，「每次點」都會觸發效果（效果程式在 js/effects.js）。
   ・盲抽商品（歌單 14、罵倒 15、醜照 16、Q毛 17、簽名 18）：
       滑鼠移上去發光，點一下搖一下（越搖越用力、越亮），搖滿 shakesToOpen 下就開，
       隨機出現 images/商品/pXX-N.png 其中一張；隱藏款機率低，效果不一樣。
   ・音效：用瀏覽器即時合成（不需要音檔）；想用自己的音檔，填下面 sfx 的路徑。
   ★ 要調整的都在下面 CHECKOUT_SETTINGS。
   ============================================================ */
const CHECKOUT_SETTINGS = {
  loadMs: 2400,          // 結帳加載畫面的時間（毫秒）
  shakesToOpen: 3,       // 盲抽要點幾下才開
  hiddenRate: 0.08,      // 隱藏款出現機率（0.08 = 8%）；沒有隱藏款的商品不受影響
  whiteBg: ["15", "17", "18"],   // 這些商品「開出來的圖」後面加白色底（卡包不加）：罵倒 = 15、Q毛 = 17、簽名 = 18。不要就設成 []
  clearCart: true,       // 開完後是否清空購物車（false = 保留，方便反覆測試）
  /* 盲抽商品：id → count（共幾張）、hidden（隱藏款的編號；沒有就不要寫） */
  gacha: {
    "14": { count: 10 },               // 陳受思的歌單盲抽
    "15": { count: 6, hidden: 6 },     // 陳婕yo的手寫罵倒盲抽（第 6 張是隱藏款）
    "16": { count: 7, hidden: 7 },     // 陳俐三的醜照盲抽（第 7 張是隱藏款）
    "17": { count: 10, hidden: 10 },   // 陳受思的Q毛盲抽（第 10 張是隱藏款）
    "18": { count: 6 },                // 三位一體手寫簽名盲抽
  },
  upperExt: ["18-4"],     // 副檔名是大寫 .PNG 的盲抽圖（編號寫成「商品-第幾張」）；GitHub 區分大小寫，要和真實檔名一樣
  img: (id, n) => `images/商品/p${id}-${n}.${CHECKOUT_SETTINGS.upperExt.indexOf(id + "-" + n) >= 0 ? "PNG" : "png"}`,      // 盲抽結果圖
  boxImg: (id) => (typeof productImg === "function" ? productImg(id) : `images/商品/p${id}.png`),   // 開之前的圖
  /* 自己的音效檔（留空 "" 就用內建合成音效）：load 加載、next 切換、tick 搖、open 開、hidden 隱藏款、bounce 開完再點 */
  sfx: { load: "", next: "", tick: "", open: "", hidden: "", bounce: "" },
};

(function () {
  /* 購物車還沒被動過時，cart.js 會用這份預設（要和 cart.js 的 DEFAULT 一樣） */
  const CART_DEFAULT = [];
  const CK = CHECKOUT_SETTINGS;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ============ 音效（WebAudio 合成） ============ */
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, muted = false;
  function ensureAudio() {
    if (!AC) return null;
    try {
      if (!ctx) { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume();
    } catch (e) { return null; }
    return ctx;
  }
  function tone(f, t, d, o) {
    o = o || {};
    const a = ensureAudio(); if (!a || muted) return;
    const osc = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + t;
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + d);
    const v = o.vol == null ? 0.25 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + Math.min(0.02, d / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + d + 0.05);
  }
  function noise(t, d, o) {
    o = o || {};
    const a = ensureAudio(); if (!a || muted) return;
    const n = Math.max(1, Math.floor(a.sampleRate * d)), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + t;
    src.buffer = buf; f.type = "bandpass"; f.frequency.value = o.f || 2000; f.Q.value = o.q || 0.8;
    g.gain.value = o.vol == null ? 0.3 : o.vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }
  function file(name) {            // 有填自己的音檔就播音檔
    const p = CK.sfx[name];
    if (!p) return false;
    if (muted) return true;
    try { const au = new Audio(p); au.volume = 0.8; au.play().catch(() => {}); } catch (e) {}
    return true;
  }
  const SND = {
    load()   { if (file("load")) return; tone(180, 0, 0.7, { type: "triangle", to: 900, vol: 0.12 }); },
    next()   { if (file("next")) return; tone(700, 0, 0.07, { type: "triangle", vol: 0.14 }); tone(980, 0.05, 0.07, { type: "triangle", vol: 0.1 }); },
    tick(lv) {                     // 搖盲抽：越搖越用力
      if (file("tick")) return;
      const base = 260 + lv * 120;
      for (let i = 0; i < 2 + lv; i++) noise(i * 0.055, 0.06, { f: 1500 + lv * 500, vol: 0.28 });
      tone(base, 0, 0.12, { type: "square", to: base * 1.6, vol: 0.1 });
    },
    windup(long) {                 // 最後一搖：蓄力
      const d = long ? 1.3 : 0.75;
      tone(120, 0, d, { type: "sawtooth", to: long ? 1100 : 760, vol: 0.12 });
      for (let i = 0; i < (long ? 14 : 8); i++) noise(i * (d / (long ? 14 : 8)), 0.05, { f: 1800 + i * 160, vol: 0.2 });
    },
    open() {
      if (file("open")) return;
      tone(260, 0, 0.14, { to: 70, vol: 0.4 }); noise(0, 0.18, { f: 900, vol: 0.4 });
      [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.35, { type: "triangle", vol: 0.16 }));
    },
    hidden() {
      if (file("hidden")) return;
      tone(60, 0, 0.5, { type: "sawtooth", to: 40, vol: 0.3 }); noise(0, 0.35, { f: 400, vol: 0.45 });
      [[523, 659, 784], [587, 740, 880], [659, 830, 988], [784, 988, 1175, 1568]].forEach((ch, i) =>
        ch.forEach((f) => { tone(f, 0.15 + i * 0.22, 0.45, { type: "triangle", vol: 0.12 }); tone(f / 2, 0.15 + i * 0.22, 0.45, { vol: 0.1 }); }));
      for (let i = 0; i < 9; i++) tone(1568 + i * 220, 1.1 + i * 0.06, 0.3, { type: "sine", vol: 0.09 });
    },
    bounce() { if (file("bounce")) return; tone(520, 0, 0.1, { type: "triangle", vol: 0.15 }); tone(780, 0.06, 0.12, { type: "triangle", vol: 0.12 }); },
  };
  const vib = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

  /* ============ 樣式 ============ */
  const css = document.createElement("style");
  css.textContent = `
    html.ck-lock, html.ck-lock body { overflow: hidden !important; }
    .ck-load { position: fixed; inset: 0; z-index: 65; display: flex; flex-direction: column; align-items: center; justify-content: center;
               background: #0b0f12; color: #eae1cc; font-family: var(--f7, serif); opacity: 0; transition: opacity .35s; }
    .ck-load.show { opacity: 1; }
    .ck-load .t1 { font-size: clamp(26px, 4vw, 56px); letter-spacing: .15em; }
    .ck-load .bar { width: min(60vw, 460px); height: clamp(6px, .7vw, 10px); margin-top: clamp(18px, 2.5vw, 34px); border: 1px solid #eae1cc; }
    .ck-load .bar i { display: block; height: 100%; width: 0; background: #ffd36b; }
    .ck-load .pc { margin-top: 14px; font-family: var(--fs, sans-serif); font-size: clamp(14px, 1.4vw, 20px); letter-spacing: .1em; opacity: .85; }

    .ck-ov { position: fixed; inset: 0; z-index: 60; opacity: 0; transition: opacity .5s; touch-action: none; user-select: none; -webkit-user-select: none; overflow: hidden;
             font-family: var(--fs, sans-serif); color: #eae1cc; }
    .ck-ov.show { opacity: 1; }
    .ck-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(22,28,34,.9), rgba(4,6,8,.96)); }
    .ck-top { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between; padding: clamp(10px,2vmin,22px) clamp(12px,2.4vmin,30px); z-index: 3; }
    .ck-count { font-family: var(--f5, serif); font-size: clamp(16px, 2.4vmin, 26px); letter-spacing: .12em; }
    .ck-ic { width: clamp(34px, 5.4vmin, 52px); height: clamp(34px, 5.4vmin, 52px); border-radius: 50%; border: 1px solid rgba(234,225,204,.6); background: rgba(0,0,0,.3);
             color: #eae1cc; font-size: clamp(16px, 2.6vmin, 24px); display: grid; place-items: center; cursor: pointer; }
    .ck-ic:hover { background: rgba(234,225,204,.18); }
    .ck-ic.off { opacity: .5; text-decoration: line-through; }
    .ck-ic + .ck-ic { margin-left: 10px; }

    .ck-stage { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 2; pointer-events: none; padding: 0 12vw; }
    .ck-stage > * { pointer-events: auto; }
    .ck-card { position: relative; display: grid; place-items: center; }
    .ck-card.slide-l { animation: ckSlideL .32s ease-out; }
    .ck-card.slide-r { animation: ckSlideR .32s ease-out; }
    @keyframes ckSlideL { from { opacity: 0; transform: translateX(14vw); } to { opacity: 1; transform: none; } }
    @keyframes ckSlideR { from { opacity: 0; transform: translateX(-14vw); } to { opacity: 1; transform: none; } }
    .ck-img { width: min(64vw, 46vh, 520px); aspect-ratio: 1; background: center / contain no-repeat; position: relative; z-index: 1; cursor: default; --charge: 0;
              filter: drop-shadow(0 8px 18px rgba(0,0,0,.55)); }
    .ck-img.wbg { box-sizing: border-box; padding: 3%; background-origin: content-box; background-color: #fff; border-radius: 5%; }
    .ck-img.miss { outline: 2px dashed rgba(234,225,204,.45); outline-offset: -2px; }
    .ck-img.glowable { cursor: pointer; }
    .ck-img.charged { filter: drop-shadow(0 0 calc(8px + var(--charge) * 26px) rgba(255,211,107,calc(.45 + var(--charge) * .5))) drop-shadow(0 0 calc(18px + var(--charge) * 46px) rgba(255,176,60,calc(.3 + var(--charge) * .5))) brightness(calc(1 + var(--charge) * .25)); }
    @media (hover: hover) { .ck-img.glowable:hover { animation: ckGlow 1.2s ease-in-out infinite; } }
    .ck-img.glowable:active { animation: ckGlow .5s ease-in-out infinite; }
    @keyframes ckGlow {
      0%,100% { filter: drop-shadow(0 0 10px rgba(255,243,196,.85)) drop-shadow(0 0 26px rgba(255,211,107,.7)) brightness(1.12); }
      50%     { filter: drop-shadow(0 0 18px rgba(255,243,196,1)) drop-shadow(0 0 48px rgba(255,190,70,.95)) brightness(1.28); }
    }
    .ck-name { margin-top: clamp(12px, 2.4vh, 26px); font-family: var(--f7, serif); font-size: clamp(20px, 3.2vmin, 38px); text-align: center; line-height: 1.3; text-shadow: 0 2px 8px rgba(0,0,0,.6); }
    .ck-sub { margin-top: 8px; min-height: 1.6em; font-size: clamp(13px, 1.9vmin, 20px); letter-spacing: .08em; opacity: .9; text-align: center; }
    .ck-sub.rare { font-family: var(--f7, serif); font-size: clamp(18px, 3vmin, 34px); letter-spacing: .2em;
                   background: linear-gradient(90deg,#ff5f6d,#ffc371,#fff17a,#6df0a4,#5ec8ff,#b58bff,#ff5f6d); background-size: 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: ckShimmer 2s linear infinite; }
    @keyframes ckShimmer { to { background-position: 300% 0; } }
    .ck-done { margin-top: 14px; padding: 8px 26px; border: 1px solid #eae1cc; border-radius: 999px; background: rgba(234,225,204,.12); color: #eae1cc; font-family: var(--f5, serif); font-size: clamp(14px, 2vmin, 20px); cursor: pointer; letter-spacing: .12em; display: none; }
    .ck-done.on { display: block; }
    .ck-done:hover { background: #eae1cc; color: #1b242c; }

    .ck-arrow { position: absolute; top: 50%; z-index: 3; width: clamp(46px, 9vmin, 90px); height: clamp(70px, 14vmin, 140px); margin-top: calc(clamp(70px, 14vmin, 140px) / -2); border: 0; background: none; cursor: pointer; padding: 0; transition: transform .15s, opacity .2s; }
    .ck-arrow svg { width: 100%; height: 100%; filter: drop-shadow(0 4px 8px rgba(0,0,0,.5)); }
    .ck-arrow.l { left: clamp(4px, 2vw, 30px); } .ck-arrow.r { right: clamp(4px, 2vw, 30px); }
    .ck-arrow:hover { transform: scale(1.12); }
    .ck-arrow:disabled { opacity: .18; cursor: default; transform: none; }
    .ck-dots { position: absolute; left: 0; right: 0; bottom: clamp(14px, 3vh, 34px); display: flex; justify-content: center; gap: 9px; z-index: 3; flex-wrap: wrap; padding: 0 14vw; }
    .ck-dots i { width: 9px; height: 9px; border-radius: 50%; background: rgba(234,225,204,.3); transition: all .2s; }
    .ck-dots i.on { background: #ffd36b; transform: scale(1.35); }
    .ck-dots i.ok { background: rgba(255,211,107,.7); }

    /* 搖盲抽 */
    .ck-img.sh1 { animation: ckSh1 .4s ease-in-out !important; } .ck-img.sh2 { animation: ckSh2 .45s ease-in-out !important; } .ck-img.sh3 { animation: ckSh3 .5s ease-in-out !important; }
    .ck-img.shF { animation: ckShF .8s ease-in !important; } .ck-img.shH { animation: ckShH 1.3s ease-in !important; }
    @keyframes ckSh1 { 0%,100% { transform: none; } 20% { transform: translateX(-2.5%) rotate(-3deg); } 50% { transform: translateX(2.5%) rotate(3deg); } 80% { transform: translateX(-1.5%) rotate(-2deg); } }
    @keyframes ckSh2 { 0%,100% { transform: none; } 15% { transform: translateX(-4%) rotate(-6deg); } 35% { transform: translateX(4%) rotate(6deg); } 55% { transform: translateX(-4%) rotate(-5deg); } 75% { transform: translateX(3%) rotate(4deg); } }
    @keyframes ckSh3 { 0%,100% { transform: none; } 12% { transform: translate(-6%,-2%) rotate(-9deg); } 28% { transform: translate(6%,2%) rotate(9deg); } 44% { transform: translate(-6%,2%) rotate(-8deg); } 60% { transform: translate(6%,-2%) rotate(8deg); } 80% { transform: translate(-3%,0) rotate(-4deg); } }
    @keyframes ckShF { 0% { transform: none; } 10% { transform: translate(-6%,0) rotate(-10deg) scale(1.02); } 20% { transform: translate(6%,0) rotate(10deg) scale(1.04); } 30% { transform: translate(-7%,2%) rotate(-12deg) scale(1.06); } 40% { transform: translate(7%,-2%) rotate(12deg) scale(1.08); } 55% { transform: translate(-8%,0) rotate(-14deg) scale(1.1); } 70% { transform: translate(8%,0) rotate(14deg) scale(1.14); } 85% { transform: scale(1.2) rotate(0); } 100% { transform: scale(1.3); } }
    @keyframes ckShH { 0% { transform: none; filter: drop-shadow(0 0 10px #ff5f6d); } 12% { transform: translate(-8%,0) rotate(-14deg) scale(1.05); filter: drop-shadow(0 0 30px #ffc371); } 24% { transform: translate(8%,0) rotate(14deg) scale(1.1); filter: drop-shadow(0 0 40px #fff17a); } 36% { transform: translate(-9%,3%) rotate(-18deg) scale(1.14); filter: drop-shadow(0 0 50px #6df0a4); } 48% { transform: translate(9%,-3%) rotate(18deg) scale(1.18); filter: drop-shadow(0 0 60px #5ec8ff); } 62% { transform: translate(-10%,0) rotate(-20deg) scale(1.24); filter: drop-shadow(0 0 70px #b58bff); } 76% { transform: translate(10%,0) rotate(20deg) scale(1.3); filter: drop-shadow(0 0 80px #ff5f6d); } 90% { transform: scale(1.45); filter: brightness(2.5); } 100% { transform: scale(1.5); filter: brightness(4); } }
    .ck-img.pop { animation: ckPop .6s cubic-bezier(.2,1.6,.4,1) !important; }
    .ck-img.bnc { animation: ckBnc .35s ease-out !important; }
    @keyframes ckPop { 0% { transform: scale(.3) rotate(-12deg); opacity: 0; } 60% { transform: scale(1.12) rotate(3deg); opacity: 1; } 100% { transform: none; } }
    @keyframes ckBnc { 0% { transform: none; } 40% { transform: scale(1.06); } 100% { transform: none; } }
    .ck-quake { animation: ckQuake .08s linear 14; }
    @keyframes ckQuake { 0%,100% { transform: translate(0,0); } 25% { transform: translate(-6px,3px); } 50% { transform: translate(5px,-4px); } 75% { transform: translate(-4px,-3px); } }

    .ck-rays { position: absolute; left: 50%; top: 50%; width: 150vmin; height: 150vmin; margin: -75vmin 0 0 -75vmin; z-index: 0; opacity: 0; pointer-events: none; transition: opacity .5s;
               background: repeating-conic-gradient(from 0deg, rgba(255,230,150,.55) 0 7deg, transparent 7deg 20deg);
               -webkit-mask: radial-gradient(circle, #000 0, transparent 68%); mask: radial-gradient(circle, #000 0, transparent 68%); }
    .ck-rays.on { opacity: .9; animation: ckSpin 14s linear infinite; }
    .ck-rays.hid { background: repeating-conic-gradient(from 0deg, #ff5f6d 0 9deg, #ffc371 9deg 18deg, #fff17a 18deg 27deg, #6df0a4 27deg 36deg, #5ec8ff 36deg 45deg, #b58bff 45deg 54deg); opacity: .8; animation: ckSpin 6s linear infinite; }
    @keyframes ckSpin { to { transform: rotate(360deg); } }
    .ck-flash { position: absolute; inset: 0; z-index: 5; pointer-events: none; opacity: 0; background: #fff; }
    .ck-flash.go  { animation: ckFlash .7s ease-out; }
    .ck-flash.goH { background: radial-gradient(circle, #fff, #ffe9a8 40%, #ff9ad5 100%); animation: ckFlashH 1.6s ease-out; }
    @keyframes ckFlash  { 0% { opacity: .95; } 100% { opacity: 0; } }
    @keyframes ckFlashH { 0% { opacity: 1; } 25% { opacity: 1; } 100% { opacity: 0; } }
    .ck-conf { position: absolute; inset: 0; z-index: 4; pointer-events: none; overflow: hidden; }
    .ck-conf i { position: absolute; top: -4vh; width: 10px; height: 16px; opacity: .95; animation: ckFall linear forwards; }
    @keyframes ckFall { to { transform: translateY(112vh) rotate(var(--r)); opacity: 1; } }
    .ck-spark { position: absolute; z-index: 4; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: #fff6c8; box-shadow: 0 0 12px 3px #ffd36b; pointer-events: none; animation: ckSpark .9s ease-out forwards; }
    @keyframes ckSpark { to { transform: translate(var(--dx), var(--dy)) scale(.2); opacity: 0; } }
  `;
  document.head.appendChild(css);

  /* ============ 資料 ============ */
  function readCart() {
    let c = null;
    try { c = JSON.parse(sessionStorage.getItem("cart")); } catch (e) {}
    if (!Array.isArray(c)) c = CART_DEFAULT;
    const items = [];
    c.forEach((l) => { if (PRODUCTS[l.id]) for (let i = 0; i < Math.max(1, l.qty | 0); i++) items.push({ id: l.id, taps: 0, done: false, result: 0, hid: false }); });
    return items;
  }
  const isGacha = (id) => !!CK.gacha[id];
  const isSpecial = (id) => !!(window.FX && FX.has(id));

  function pickResult(id) {
    const g = CK.gacha[id];
    const hidden = g.hidden || 0;
    if (hidden && Math.random() < CK.hiddenRate) return { n: hidden, hid: true };
    const pool = [];
    for (let n = 1; n <= g.count; n++) if (n !== hidden) pool.push(n);
    return { n: pool[Math.floor(Math.random() * pool.length)], hid: false };
  }

  /* ============ 畫面 ============ */
  let ov = null, items = [], idx = 0, busy = false, swallow = false, loading = false;
  const ARROW = (flip) => `<svg viewBox="0 0 100 160" style="${flip ? "transform:scaleX(-1)" : ""}"><path d="M78 12 L18 80 L78 148 C90 152 98 140 90 128 L52 80 L90 32 C98 20 90 8 78 12 Z" fill="#f7b32b" stroke="#c98a12" stroke-width="3" stroke-linejoin="round"/></svg>`;

  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function build() {
    ov = document.createElement("div");
    ov.className = "ck-ov";
    ov.innerHTML = `
      <div class="ck-bg"></div>
      <div class="ck-rays"></div>
      <div class="ck-top"><div class="ck-count"></div><div style="display:flex"><button class="ck-ic ck-snd" aria-label="音效">♪</button><button class="ck-ic ck-x" aria-label="關閉">✕</button></div></div>
      <button class="ck-arrow l" aria-label="上一個">${ARROW(false)}</button>
      <div class="ck-stage"><div class="ck-card"><div class="ck-img"></div></div><div class="ck-name"></div><div class="ck-sub"></div><button class="ck-done">完成</button></div>
      <button class="ck-arrow r" aria-label="下一個">${ARROW(true)}</button>
      <div class="ck-dots"></div><div class="ck-conf"></div><div class="ck-flash"></div>`;
    document.body.appendChild(ov);
    const q = (s) => $(s, ov);
    q(".ck-arrow.l").addEventListener("click", () => go(-1));
    q(".ck-arrow.r").addEventListener("click", () => go(1));
    q(".ck-x").addEventListener("click", close);
    q(".ck-done").addEventListener("click", close);
    q(".ck-snd").addEventListener("click", (e) => { muted = !muted; e.currentTarget.classList.toggle("off", muted); ensureAudio(); });
    q(".ck-img").addEventListener("click", onTap);
    // 滑動切換（手機）
    let sx = 0, sy = 0, st = 0;
    ov.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; st = Date.now(); });
    ov.addEventListener("pointerup", (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dy) < 90 && Date.now() - st < 700) { swallow = true; setTimeout(() => (swallow = false), 80); go(dx < 0 ? 1 : -1); }
    });
    q(".ck-dots").innerHTML = items.map(() => "<i></i>").join("");
  }

  function render(dir) {
    const it = items[idx], id = it.id, p = PRODUCTS[id];
    const img = $(".ck-img", ov), card = $(".ck-card", ov), name = $(".ck-name", ov), sub = $(".ck-sub", ov);
    const src = it.done ? CK.img(id, it.result) : CK.boxImg(id);
    img.style.backgroundImage = `url("${src}")`;
    img.classList.remove("miss", "pop", "bnc", "sh1", "sh2", "sh3", "shF", "shH");
    const probe = new Image(); probe.onerror = () => { if (img.dataset.src === src) img.classList.add("miss"); }; img.dataset.src = src; probe.src = src;
    const g = isGacha(id), sp = isSpecial(id);
    img.classList.toggle("wbg", it.done && CK.whiteBg.indexOf(id) >= 0);   // 只有開出來的結果圖有白底，卡包沒有
    img.classList.toggle("glowable", (g && !it.done) || sp || (g && it.done));
    img.classList.toggle("charged", g && !it.done && it.taps > 0);
    img.style.setProperty("--charge", g ? Math.min(1, it.taps / CK.shakesToOpen) : 0);
    name.textContent = p.name;
    sub.className = "ck-sub";
    if (g && it.done) { sub.textContent = it.hid ? "★ 隱藏款 ★" : `第 ${it.result} 款`; if (it.hid) sub.classList.add("rare"); }
    else if (g) sub.textContent = it.taps ? `再搖 ${CK.shakesToOpen - it.taps} 下！` : "點一下搖搖看！";
    else if (sp) sub.textContent = "點一下試試看（每次都有效果）";
    else sub.textContent = "";
    const rays = $(".ck-rays", ov);
    rays.classList.remove("on", "hid");
    if (it.done) rays.classList.add(it.hid ? "hid" : "on");
    $(".ck-count", ov).textContent = `${idx + 1} / ${items.length}`;
    $(".ck-arrow.l", ov).disabled = idx === 0;
    $(".ck-arrow.r", ov).disabled = idx === items.length - 1;
    $(".ck-done", ov).classList.toggle("on", idx === items.length - 1);
    [...$(".ck-dots", ov).children].forEach((d, i) => { d.className = i === idx ? "on" : items[i].done || (!isGacha(items[i].id) && i < idx) ? "ok" : ""; });
    if (dir) restart(card, dir > 0 ? "slide-l" : "slide-r");
  }

  function go(d) {
    if (busy || (window.FX && FX.busy)) return;
    const n = idx + d;
    if (n < 0 || n >= items.length) return;
    idx = n; SND.next(); render(d);
  }

  function confetti(n) {
    const box = $(".ck-conf", ov), cols = ["#ff5f6d", "#ffc371", "#fff17a", "#6df0a4", "#5ec8ff", "#b58bff"];
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i");
      c.style.left = Math.random() * 100 + "vw"; c.style.background = cols[i % cols.length];
      c.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
      c.style.animationDuration = 1.8 + Math.random() * 2 + "s"; c.style.animationDelay = Math.random() * 0.5 + "s";
      box.appendChild(c); setTimeout(() => c.remove(), 4600);
    }
  }
  function sparks(n) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("div"), a = (i / n) * Math.PI * 2, r = 20 + Math.random() * 22;
      s.className = "ck-spark"; s.style.setProperty("--dx", Math.cos(a) * r + "vmin"); s.style.setProperty("--dy", Math.sin(a) * r + "vmin");
      ov.appendChild(s); setTimeout(() => s.remove(), 1000);
    }
  }

  function onTap() {
    if (swallow || busy) return;
    const it = items[idx], id = it.id, img = $(".ck-img", ov);
    ensureAudio();
    if (isGacha(id)) {
      if (it.done) { restart(img, "bnc"); SND.bounce(); vib(15); return; }
      it.taps++;
      if (it.taps < CK.shakesToOpen) {            // 搖一下
        const lv = it.taps;
        restart(img, "sh" + Math.min(lv, 3)); SND.tick(lv); vib([20 * lv, 30, 20 * lv]);
        img.classList.add("charged"); img.style.setProperty("--charge", lv / CK.shakesToOpen);
        $(".ck-sub", ov).textContent = `再搖 ${CK.shakesToOpen - lv} 下！`;
        return;
      }
      /* 最後一搖：蓄力 → 開 */
      busy = true;
      const r = pickResult(id);
      img.classList.add("charged"); img.style.setProperty("--charge", 1);
      restart(img, r.hid ? "shH" : "shF"); SND.windup(r.hid); vib(r.hid ? [60, 40, 60, 40, 120, 60, 200] : [60, 40, 60, 40, 120]);
      $(".ck-sub", ov).textContent = "……";
      setTimeout(() => {
        it.done = true; it.result = r.n; it.hid = r.hid;
        const flash = $(".ck-flash", ov); flash.classList.remove("go", "goH"); void flash.offsetWidth; flash.classList.add(r.hid ? "goH" : "go");
        render();
        img.classList.remove("charged"); restart(img, "pop");
        if (r.hid) { SND.hidden(); confetti(90); sparks(24); vib([200, 60, 200, 60, 400]); const st = $(".ck-stage", ov); restart(st, "ck-quake"); setTimeout(() => st.classList.remove("ck-quake"), 1200); }
        else { SND.open(); sparks(12); confetti(18); vib(80); }
        busy = false;
      }, r.hid ? 1300 : 800);
      return;
    }
    if (isSpecial(id)) {                         // 特殊效果商品：每次點都觸發
      if (FX.busy) return;
      FX.run(id, { target: ov, noReload: true });
    }
  }

  function onKey(e) {
    if (!ov) return;
    if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1);
    else if (e.key === "Escape" && !(window.FX && FX.busy)) close();
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); onTap(); }
  }

  function close() {
    if (!ov || busy || (window.FX && FX.busy)) return;
    document.removeEventListener("keydown", onKey);
    ov.classList.remove("show");
    document.body.classList.remove("ck-open"); document.documentElement.classList.remove("ck-lock");
    const done = () => { ov.remove(); ov = null; if (CK.clearCart) { try { sessionStorage.setItem("cart", "[]"); } catch (e) {} location.reload(); } };
    setTimeout(done, 450);
  }

  /* ============ 結帳加載畫面 → 開箱 ============ */
  function start() {
    if (loading || ov) return;
    items = readCart();
    if (!items.length) return;
    loading = true; idx = 0; busy = false;
    ensureAudio(); SND.load();
    const L = document.createElement("div");
    L.className = "ck-load";
    L.innerHTML = '<div class="t1">結帳中…</div><div class="bar"><i></i></div><div class="pc">1%</div>';
    document.body.appendChild(L);
    document.documentElement.classList.add("ck-lock");
    requestAnimationFrame(() => requestAnimationFrame(() => L.classList.add("show")));
    const t0 = performance.now(), bar = $(".bar i", L), pc = $(".pc", L);
    (function tick(now) {
      const p = Math.min(1, ((now || performance.now()) - t0) / CK.loadMs);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;      // 先慢後快再慢
      bar.style.width = e * 100 + "%"; pc.textContent = Math.max(1, Math.round(e * 100)) + "%";
      if (p < 1) return requestAnimationFrame(tick);
      setTimeout(reveal, 250);
    })();
    function reveal() {
      build(); render(); document.body.classList.add("ck-open");
      document.addEventListener("keydown", onKey);
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("show")));
      setTimeout(() => { L.classList.remove("show"); setTimeout(() => { L.remove(); loading = false; }, 400); }, 120);
    }
  }
  window.startCheckout = start;

  /* 電腦版 #checkout、手機版 #mi-checkout：搶在購物車原本的 alert 之前處理 */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#checkout, #mi-checkout");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    start();
  }, true);
  console.log("[結帳] 已載入");
})();