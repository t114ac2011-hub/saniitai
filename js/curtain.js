/* ============================================================
   首頁：載入動畫 + 開場窗簾動畫（影片版）
   ------------------------------------------------------------
   流程：① 一進網頁，兩片窗簾先蓋在最上面（窗簾下面就是原本的頁面），左下角顯示「載入中 1% → 100%」
         ② 圖片、字型、影片都載入好、數字跑到 100%，窗簾就接著打開（開場動畫），露出主視覺
   ★ 載入文字的位置、大小：改下面的 loader。
   ★ 載入時間：loader.minMs 是「最短顯示時間」，檔案很快載好也至少跑這麼久，讓你看得到 1% → 100%。
   影片：images/動畫/Pre-comp_1.webm（和 json 同一個資料夾，是 Pre-comp_1.mov 轉成的透明 WebM）
   ★ 想調速度：改下面的 speed（1 = 原速；想再慢就改小，例如 0.8）。
   ★ 最後停的位置：窗簾內側邊緣會停在頁面窗簾圖「看得到的」內側邊緣（左 184、右 1284）。
     （窗簾圖本身靠內側有一段透明留白，所以不是圖片框的邊 217 / 1251。）
     如果你換了窗簾圖，或移動了位置，改 endLeft / endRight 兩個數字就好。
   做法：影片分成左右兩片，播放時依進度平移，讓最後一格剛好疊在頁面上的兩片窗簾。
   ★ 影片一定要有透明背景。Safari 沒有透明 WebM，會略過。
   ★ 手機版（寬度 ≤ 1023px）用下面的 CURTAIN_M / CV_M（curtaininphone.webm），流程一樣。
   ============================================================ */
const CURTAIN = {
  sources: [
    { src: "images/動畫3/Pre-comp_1.webm",        type: "video/webm",                     engine: "other"  }, // Chrome / Edge / Firefox
    { src: "images/動畫3/Pre-comp_1_safari.mov",  type: 'video/quicktime; codecs="hvc1"', engine: "webkit" }, // Safari（沒有這個檔案就略過）
  ],
  speed: 1,          // 播放速度：1 = 原速（你匯出的影片本身約 4 秒）；想再慢就改小，例如 0.8
  endLeft: 184,      // 最後停下時，左片窗簾「看得到的內側邊緣」位置（頁面左窗簾圖：-960 + 1144，圖右邊有 33px 透明留白）
  endRight: 1284,    // 最後停下時，右片窗簾「看得到的內側邊緣」位置（頁面右窗簾圖：1251 + 33）
  feather: 70,       // 外側（靠畫面左右邊、不會晃動的那一側）羽化的寬度（設計稿單位）：漸漸變透明，露出後面頁面上的窗簾。0 = 不羽化
  dy: 0,             // 整個窗簾上下微調（設計稿單位，正數往下）
  loader: {
    enabled: true,   // false：不要載入畫面，直接播開場動畫
    label: "載入中",
    minMs: 1400,     // 數字最快跑完的時間（毫秒）
    maxMs: 15000,    // 載入超過這個時間就不等了，直接開場
    left: 64,        // 文字離畫面左邊多遠（設計稿單位）
    bottom: 44,      // 文字離畫面底部多遠（設計稿單位）
    numSize: 68,     // 百分比數字大小
    labelSize: 22,   // 「載入中」大小
    barW: 220,       // 進度條長度
  },
  once: false,       // true：每次開網頁只播一次
  fadeMs: 500,       // 播完淡出的時間
  maxWaitMs: 6000,   // 影片超過這個時間還沒開始播就放棄，不擋頁面
};

/* 影片資料（量過的）：畫布 1920×1350、24fps、97 格；每一格兩片窗簾內側邊緣的位置 */
const CV = { W: 1920, H: 1350, FPS: 24, K: 1177 / 1440, SPLIT: 960,
  EL: [952, 952, 952, 952, 952, 952, 952, 952, 954, 954, 954, 954, 954, 954, 948, 939, 926, 913, 894, 876, 857, 836, 802, 765, 728, 690, 652, 613, 576, 539, 505, 472, 442, 413, 391, 374, 359, 346, 333, 321, 311, 301, 291, 282, 273, 264, 257, 250, 242, 235, 229, 222, 215, 210, 205, 199, 194, 189, 185, 181, 177, 172, 168, 165, 161, 159, 156, 154, 152, 150, 149, 147, 147, 147, 147, 148, 150, 152, 153, 155, 158, 162, 166, 170, 175, 178, 181, 182, 182, 182, 182, 182, 182, 182, 182, 182, 182],
  ER: [970, 970, 970, 970, 970, 970, 970, 970, 970, 969, 968, 967, 965, 965, 968, 975, 986, 996, 1016, 1030, 1048, 1066, 1101, 1139, 1178, 1217, 1256, 1295, 1333, 1370, 1406, 1439, 1470, 1498, 1520, 1539, 1556, 1570, 1582, 1594, 1605, 1616, 1625, 1634, 1643, 1651, 1659, 1666, 1673, 1680, 1685, 1692, 1697, 1704, 1709, 1714, 1718, 1722, 1727, 1730, 1734, 1737, 1740, 1743, 1747, 1750, 1752, 1754, 1757, 1758, 1760, 1761, 1761, 1762, 1762, 1761, 1760, 1759, 1759, 1759, 1759, 1758, 1758, 1758, 1759, 1760, 1760, 1761, 1762, 1762, 1763, 1763, 1764, 1764, 1764, 1765, 1765] };


/* ============================================================
   手機版窗簾（寬度 ≤ 1023px 時用這組；其他邏輯和電腦版共用）
   影片：images/動畫/curtaininphone.webm（curtaininphone.mov 轉成的透明 WebM）
   影片畫布 390×333，剛好等於手機版設計稿的 1 倍，所以位置、大小直接用設計稿單位。
   ============================================================ */
const CURTAIN_M = {
  sources: [
    { src: "images/動畫4/curtaininphone.webm",        type: "video/webm",                     engine: "other"  },
    { src: "images/動畫4/curtaininphone_safari.mov",  type: 'video/quicktime; codecs="hvc1"', engine: "webkit" },
  ],
  hostH: 333,        // 窗簾區高度（設計稿單位）
  endLeft: 9,        // 最後停下時，左片窗簾「看得到的內側邊緣」（手機版左窗簾圖：19.99 - 11 透明留白）
  endRight: 384,     // 右片（手機版右窗簾圖：372.48 + 11.6）
  feather: 20,       // 外側羽化寬度（設計稿單位）
  dy: 4,             // 影片窗簾往下移多少，讓它的頂端和頁面上的靜態窗簾（y=4）一樣高
  // 載入文字：align "left" = 靠左（left 離左邊多少）、"center" = 置中；top = 離頁面最上方多少（設計稿單位），目前放在兩片窗簾中間
   loader: { align: "left", left: 24, top: 190, numSize: 28, labelSize: 11, barW: 100 },
};
// Ky：只縮「高度」（0.8372），讓影片窗簾的長度和頁面上的靜態窗簾一樣長；寬度不縮，不然左右會露出空隙
const CV_M = { W: 390, H: 333, FPS: 24, K: 1, Ky: 0.8465, SPLIT: 195,
  EL: [195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 190.0, 184.0, 178.0, 171.0, 164.0, 156.0, 149.0, 141.0, 133.0, 124.0, 116.0, 107.0, 100.0, 96.0, 91.0, 88.0, 85.0, 82.0, 79.0, 77.0, 75.0, 73.0, 71.0, 69.0, 67.0, 66.0, 64.0, 63.0, 62.0, 60.0, 59.0, 58.0, 57.0, 56.0, 55.0, 55.0, 54.0, 53.0, 52.0, 52.0, 51.0, 51.0, 50.0, 50.0, 50.0, 49.0, 49.0, 49.0, 49.0, 49.0, 49.0, 50.0, 50.0, 51.0, 51.0, 52.0, 53.0, 54.0, 54.0, 55.0, 55.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0, 56.0],
  ER: [195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 195.0, 199.0, 205.0, 212.0, 218.0, 225.0, 233.0, 240.0, 249.0, 257.0, 265.0, 274.0, 282.0, 291.0, 298.0, 303.0, 306.0, 310.0, 312.0, 315.0, 318.0, 320.0, 322.0, 324.0, 326.0, 328.0, 330.0, 331.0, 333.0, 334.0, 335.0, 337.0, 338.0, 339.0, 340.0, 341.0, 342.0, 343.0, 344.0, 345.0, 345.0, 346.0, 347.0, 347.0, 348.0, 348.0, 348.0, 348.0, 349.0, 349.0, 349.0, 349.0, 349.0, 348.0, 348.0, 348.0, 347.0, 347.0, 346.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0, 345.0] };

(function () {
  // 頁面一開始先藏起來（index.html 的 <head> 會加上 cl-pre），等窗簾畫好再一起露出來，避免先看到半成品
  const revealPage = () => document.documentElement.classList.remove("cl-pre");
  const IS_M = document.documentElement.classList.contains("is-m");
  let host = document.getElementById("intro-curtain");
  if (IS_M) {                                   // 手機版：把電腦版的窗簾拿掉，另做一個和手機版版面同寬的
    if (host) host.remove();
    host = document.createElement("div");
    host.id = "intro-curtain";
    host.style.cssText = "position:absolute;left:0;right:0;margin:0 auto;top:0;width:min(100vw,560px);height:calc(" + CURTAIN_M.hostH + " * var(--m));z-index:50;pointer-events:none;transition:opacity .5s";
    document.body.appendChild(host);
  }
  if (!host) { revealPage(); return; }
  const C = IS_M ? Object.assign({}, CURTAIN, CURTAIN_M, { loader: Object.assign({}, CURTAIN.loader, CURTAIN_M.loader) }) : CURTAIN;
  const V = IS_M ? CV_M : CV;
  if (IS_M) {   // 手機版最前面那張底圖（index.html 的 body::before）：位置、長度由這裡統一，和影片第一格完全一樣，避免換手時跳一下
    const st = document.createElement("style");
    st.textContent = "html.is-m.cl-pre body::before{background-size:100% calc(" + (324 * (CV_M.Ky || 1)).toFixed(2) + " * var(--m)) !important;" +
      "background-position:0 calc(" + C.dy + " * var(--m)) !important}";
    document.head.appendChild(st);
  }
  const DW = IS_M ? 390 : 1440;                 // 設計稿寬度
  const U = IS_M ? "--m" : "--u";               // 設計稿 1 單位 = 幾 px 的 CSS 變數
  const unitPx = () => IS_M ? Math.min(innerWidth, 560) / 390 : innerWidth / 1440;

  const remove = () => { revealPage(); host.remove(); };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let played = false;
  try { played = C.once && sessionStorage.getItem("introCurtain") === "1"; } catch (e) {}
  if (reduce || played) { remove(); return; }

  const ua = navigator.userAgent;
  const engine = /AppleWebKit/.test(ua) && !/Chrome\//.test(ua) ? "webkit" : "other";
  const probe = document.createElement("video");
  const list = C.sources.filter((s) => s.engine === engine && (!s.type || probe.canPlayType(s.type) !== ""));
  if (!list.length) {
    console.warn("開場窗簾：這個瀏覽器播不了透明影片，已略過。（Safari 需要 HEVC with alpha 的 mov）");
    remove();
    return;
  }

  // 影片只負責解碼，畫面由 canvas 畫（左右兩片分開平移）
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.autoplay = false; v.preload = "auto";
  v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
  v.style.cssText = "position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
  const cv = document.createElement("canvas");
  cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none";
  host.appendChild(cv);
  host.appendChild(v);
  const ctx = cv.getContext("2d");
  const tmp = document.createElement("canvas"), tctx = tmp.getContext("2d");

  const K = V.K;
  const x0 = (DW - V.W * K) / 2;                    // 影片左緣在頁面上的位置（約 -64.7）
  const DEBUG = /[?&]curtaindebug\b/.test(location.search);        // 網址加 ?curtaindebug：停在最後一格，用鍵盤對位
  const closedL = V.EL[0], closedR = V.ER[0];
  const lastL = V.EL[V.EL.length - 1], lastR = V.ER[V.ER.length - 1];

  // 依目前播放到的位置，插值出兩片窗簾內側邊緣
  function edgesAt(t) {
    const f = Math.max(0, Math.min(V.EL.length - 1, t * V.FPS));
    const i = Math.floor(f), j = Math.min(V.EL.length - 1, i + 1), a = f - i;
    return [V.EL[i] * (1 - a) + V.EL[j] * a, V.ER[i] * (1 - a) + V.ER[j] * a];
  }

  let raf = 0, finished = false, idx = 0, timer = 0, started = false;

  function draw() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w) return;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    const p = cv.width / DW;                           // 設計稿 1 單位 = 幾個畫素
    const t = v.ended ? v.duration : v.currentTime;
    const e = edgesAt(t);
    // 移動量跟著窗簾打開的進度走：關著時 0，最後一格剛好等於 dL / dR
    const dL = C.endLeft  - (x0 + lastL * K);       // 左片最後要多移多少
    const dR = C.endRight - (x0 + lastR * K);       // 右片最後要多移多少
    const sL = (closedL - e[0]) / (closedL - lastL) * dL;
    const sR = (e[1] - closedR) / (lastR - closedR) * dR;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!v.videoWidth) return;
    const S = V.SPLIT, dh = V.H * (V.Ky || K) * p;
    const oy = C.dy * p;
    const ramp = started ? Math.min(1, (v.ended ? v.duration : v.currentTime) / 0.5) : 0; // 載入時 0（窗簾完整蓋住），開始播放後 0.5 秒內漸漸羽化
    const F = Math.max(0, C.feather) * p * ramp;
    if (!F) {
      ctx.drawImage(v, 0, 0, S, V.H,      (x0 + sL) * p,            oy, S * K * p, dh);
      ctx.drawImage(v, S, 0, V.W - S, V.H, (x0 + S * K + sR) * p,  oy, (V.W - S) * K * p, dh);
    } else {
      // 每一片先畫在暫存畫布上，再用漸層把「外側（靠畫面左右邊）」那一段擦成漸變透明；內側（會晃動的那一邊）不動
      if (tmp.width !== cv.width || tmp.height !== cv.height) { tmp.width = cv.width; tmp.height = cv.height; }
      const half = (sx, sw, dx, edge, isLeft) => {   // edge：這一片外側邊緣的位置（頁面座標）
        tctx.globalCompositeOperation = "source-over";
        tctx.clearRect(0, 0, tmp.width, tmp.height);
        tctx.drawImage(v, sx, 0, sw, V.H, dx, oy, sw * K * p, dh);
        const e0 = edge * p;
        // 左片：e0 → e0+F 由透明漸變到不透明；右片：e0 → e0-F
        const g = isLeft ? tctx.createLinearGradient(e0, 0, e0 + F, 0) : tctx.createLinearGradient(e0, 0, e0 - F, 0);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
        tctx.globalCompositeOperation = "destination-in";
        tctx.fillStyle = g;
        tctx.fillRect(0, 0, tmp.width, tmp.height);
        ctx.drawImage(tmp, 0, 0);
      };
      half(0, S,        (x0 + sL) * p,           Math.max(0, x0 + sL),                     true);   // 左片外側 = 畫面左緣（或影片左端）
      half(S, V.W - S, (x0 + S * K + sR) * p,   Math.min(DW, x0 + V.W * K + sR),       false);  // 右片外側 = 畫面右緣（或影片右端）
    }
    if (DEBUG) {                                           // 對位用的紅線：endLeft / endRight
      ctx.fillStyle = "#ff2d55";
      ctx.fillRect(Math.round(C.endLeft * p) - 1, 0, 2, cv.height);
      ctx.fillRect(Math.round(C.endRight * p) - 1, 0, 2, cv.height);
    }
  }
  function loop() { draw(); if (!finished) raf = requestAnimationFrame(loop); }

  /* ---------- 載入畫面 ---------- */
  const LD = C.loader;
  let ldStyle = null, backdrop = null, ldBox = null, ldNum = null, ldBar = null, ldRaf = 0, scrollLocked = false;
  function lockScroll(on) {
    if (on) { try { scrollTo(0, 0); } catch (e) {} document.documentElement.style.overflow = "hidden"; scrollLocked = true; }
    else if (scrollLocked) { document.documentElement.style.overflow = ""; scrollLocked = false; }
  }
  function buildLoader() {
    const VU = "var(" + U + ")";
    ldBox = document.createElement("div");
    const ctr = LD.align === "center";
    ldBox.style.cssText = "position:absolute;" + (ctr ? "left:0;right:0;text-align:center;" : "left:calc(" + LD.left + " * " + VU + ");text-align:left;") + "top:0;color:var(--cream,#eae1cc);" +
      "font-family:var(--f5);text-shadow:0 calc(2 * " + VU + ") calc(14 * " + VU + ") rgba(0,0,0,.55);transition:opacity .3s;pointer-events:none";
    ldBox.innerHTML =
      '<div style="font-size:calc(' + LD.labelSize + ' * ' + VU + ');letter-spacing:.4em;opacity:.9">' + LD.label + '</div>' +
      '<div class="cl-n" style="font-size:calc(' + LD.numSize + ' * ' + VU + ');line-height:1.15;font-variant-numeric:tabular-nums;font-family:var(--f7)">1%</div>' +
      '<div style="margin:calc(8 * ' + VU + ') ' + (ctr ? 'auto' : '0') + ' 0;width:calc(' + LD.barW + ' * ' + VU + ');height:calc(4 * ' + VU + ');background:rgba(234,225,204,.25);border-radius:9px;overflow:hidden">' +
      '<div class="cl-b" style="height:100%;width:1%;background:var(--cream,#eae1cc);border-radius:9px"></div></div>';
    host.appendChild(ldBox);
    ldNum = ldBox.querySelector(".cl-n"); ldBar = ldBox.querySelector(".cl-b");
    placeLoader();
    // 載入中先把「圖片還沒載入時的虛線框」藏起來（載入完成後，真的讀不到的圖才會顯示虛線框）
    ldStyle = document.createElement("style");
    ldStyle.textContent = "html.cl-loading .img:not(.has){outline:0 !important;background-color:transparent !important}" +
      "html.cl-loading .rope:not(.has)::before{display:none !important}";   // 繩子圖還沒載入時的簡易繩子也先藏起來
    document.head.appendChild(ldStyle);
    document.documentElement.classList.add("cl-loading");
    lockScroll(true);
  }
  function placeLoader() {                         // 放在目前畫面的左下角
    if (!ldBox) return;
    const u = unitPx();
    if (LD.top != null) { ldBox.style.top = LD.top * u + "px"; return; }   // 指定離最上方多少（手機版：窗簾下面）
    ldBox.style.top = Math.max(0, innerHeight - ldBox.offsetHeight - LD.bottom * u) + "px";
  }
  function endLoader() {
    cancelAnimationFrame(ldRaf);
    lockScroll(false);
    document.documentElement.classList.remove("cl-loading");
    if (ldStyle) { ldStyle.remove(); ldStyle = null; }
    if (ldBox) { ldBox.style.opacity = "0"; const b = ldBox; setTimeout(() => b.remove(), 350); ldBox = null; }
    if (backdrop) { backdrop.style.opacity = "0"; backdrop.style.pointerEvents = "none"; const b = backdrop; setTimeout(() => b.remove(), 500); backdrop = null; }
  }

  // 要等的東西：頁面上所有 data-img 圖片、字型、窗簾影片、整頁載入完成
  const jobs = [];                 // { w: 權重, done: bool }
  const job = (w) => { const j = { w, done: false }; jobs.push(j); return () => { j.done = true; }; };
  function trackAssets() {
    const urls = new Set();
    document.querySelectorAll(IS_M ? "#mstage [data-img]" : "[data-img]").forEach((el) => { const u = el.getAttribute("data-img"); if (u) urls.add(u); });
    urls.forEach((u) => { const ok = job(1), im = new Image(); im.onload = im.onerror = ok; im.src = u; });
    const fontsOk = job(2);
    const fams = ['32px "DFShiYi W7"', '32px "DFShiYiW5-B5"'];
    Promise.all(fams.map((f) => (document.fonts && document.fonts.load ? document.fonts.load(f).catch(() => {}) : 0)))
      .then(() => (document.fonts && document.fonts.ready) || 0).then(fontsOk, fontsOk);
    const loadOk = job(1);
    if (document.readyState === "complete") loadOk(); else addEventListener("load", loadOk, { once: true });
  }
  const videoOk = job(4);          // 影片第一格出來（trackAssets 之前先登記，權重大一點）
  let videoReady = false;

  let shown = 1, t0 = 0, handedOff = false;
  function ldTick(now) {
    if (handedOff) return;
    if (!t0) t0 = now;
    const el = now - t0;
    const tw = jobs.reduce((a, j) => a + j.w, 0), dw = jobs.reduce((a, j) => a + (j.done ? j.w : 0), 0);
    let target = el > LD.maxMs ? 100 : dw / tw * 100;
    const cap = Math.min(100, el / LD.minMs * 100);        // 最短時間：數字不會跑得比這個快
    const goal = Math.max(1, Math.min(target, cap));
    shown = Math.min(goal, shown + Math.max(0.35, (goal - shown) * 0.12));
    const n = Math.max(1, Math.min(100, Math.round(shown)));
    if (ldNum) ldNum.textContent = n + "%";
    if (ldBar) ldBar.style.width = n + "%";
    if (n >= 100 && videoReady) { handoff(); return; }
    ldRaf = requestAnimationFrame(ldTick);
  }
  function handoff() {                 // 載入完成：窗簾接著打開
    if (handedOff) return;
    handedOff = true;
    setTimeout(() => {                 // 停一下，讓人看到 100%，然後窗簾打開
      endLoader();
      v.currentTime = 0;
      started = true;
      v.playbackRate = C.speed;
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    }, 350);
  }

  function finish() {
    if (finished) return;
    if (DEBUG) { hud(); return; }   // 對位模式：停在最後一格，不淡出、不移除
    draw();                       // 最後一格
    finished = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    try { sessionStorage.setItem("introCurtain", "1"); } catch (e) {}
    host.classList.add("done");   // CSS 負責淡出（#intro-curtain.done）
    setTimeout(remove, C.fadeMs + 100);
  }

  /* 對位模式：A/D 調左邊、J/L 調右邊、↑/↓ 調上下（Shift = 一次 10）。數字會顯示在畫面上，抄回上面的設定就好 */
  let hudEl = null;
  function hud() {
    if (!hudEl) {
      hudEl = document.createElement("div");
      hudEl.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;background:#000c;color:#fff;font:14px/1.5 monospace;padding:8px 12px;border-radius:6px;pointer-events:none;white-space:pre";
      document.body.appendChild(hudEl);
    }
    hudEl.textContent = "endLeft: " + C.endLeft + "\nendRight: " + C.endRight + "\ndy: " + C.dy +
      "\nA/D 左邊 · J/L 右邊 · ↑/↓ 上下（Shift 一次 10）";
    host.style.opacity = "0.7";
  }
  if (DEBUG) {
    addEventListener("keydown", (e) => {
      const n = e.shiftKey ? 10 : 1, k = e.key.toLowerCase();
      if (k === "a") C.endLeft -= n; else if (k === "d") C.endLeft += n;
      else if (k === "j") C.endRight -= n; else if (k === "l") C.endRight += n;
      else if (e.key === "ArrowUp") C.dy -= n; else if (e.key === "ArrowDown") C.dy += n;
      else return;
      e.preventDefault(); hud(); draw();
    });
  }

  function fail(msg) {
    if (finished) return;
    console.warn(msg);
    finished = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    endLoader();
    remove();
  }

  function tryNext() {
    if (finished) return;
    if (idx >= list.length) {
      fail("開場窗簾：影片讀不到，試過這些位置：\n" +
        list.map((s) => new URL(s.src, location.href).href).join("\n"));
      return;
    }
    v.src = list[idx++].src;
    v.load();
    v.playbackRate = C.speed;
  }

  v.addEventListener("loadedmetadata", () => { v.playbackRate = C.speed; });
  v.addEventListener("loadeddata", () => {      // 影片第一格出來：先畫出「窗簾閉合」的畫面
    clearTimeout(timer);
    draw();
    revealPage();                               // 窗簾畫好了，頁面（在窗簾下面）一起露出來
    if (!videoReady) { videoReady = true; videoOk(); }
    if (LD.enabled === false) { handoff(); }
  });
  addEventListener("resize", () => { if (!started) draw(); placeLoader(); });
  v.addEventListener("playing", () => {
    v.playbackRate = C.speed;
    draw();
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    loop();
  });
  v.addEventListener("ended", finish);
  v.addEventListener("error", tryNext);

  timer = setTimeout(() => fail("開場窗簾：影片 " + C.maxWaitMs + "ms 內沒有載入，已略過。"), C.maxWaitMs);
  if (LD.enabled !== false) {
    buildLoader();
    if (IS_M) {   // 手機版的內容是 mobile.js 之後才產生的：等它做好再數圖片（先登記一個「還沒做好」，數字才不會倒退）
      const built = job(3);
      const go = () => setTimeout(() => { trackAssets(); built(); }, 0);
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
    } else trackAssets();
    ldRaf = requestAnimationFrame(ldTick);
  }
  tryNext();
})();