/* ============================================================
   首頁：絲帶上三個角色的 Lottie 動畫
   ------------------------------------------------------------
   動畫行為：
     1. 捲到絲帶區才開始播放（不會在看不到的地方先播完）
     2. 角色從畫面左邊跑進來，停在 Figma 排好的位置、大小
     3. 停下後只循環「原地抖動」的部分（不會再跑回左邊重來）

   ★ 每個角色的 box = Figma 上那張角色圖的 左上角 x、y 和 邊長 size
     （程式會算出角色中心，讓動畫的最終位置剛好落在那裡）
   ★ 如果發現紅髮和魔女對調了，把 ribbon-2 / ribbon-3 的 box 互換即可
   ★ json 路徑指到你放動畫的資料夾
   ★ img = 角色圖片的路徑（填在下面每個角色的 img: "" 裡，例如 img: "images/動畫1/img_0.png"）
       - 有填：就用你填的這張（data1 本來圖片包在 json 裡，填了也會改用你的圖）
       - 沒填：data2、data3 的圖片（img_0.png）會依序找
           1. json 資料夾/images/img_0.png   2. json 資料夾/img_0.png   3. images/img_0.png
     找到哪個就用哪個，Console 會顯示結果；兩個動畫的圖片請各放自己的資料夾
   ============================================================ */
const RIBBON_ANIMS = [
  // 灰髮貓耳（Figma 294:7）
  { id: "ribbon-1", key: "data1", json: "images/動畫/data1.json",  img: "images/鼻嘎/小受.png", box: { x: 573, y: 1682, size: 206 } },
  // 紅髮（Figma 294:5）
  { id: "ribbon-2", key: "data2", json: "images/動畫1/data2.json", img: "images/鼻嘎/小三.png", box: { x: 968, y: 1597, size: 193 } },
  // 魔女（Figma 294:6）
  { id: "ribbon-3", key: "data3", json: "images/動畫2/data3.json", img: "images/鼻嘎/小佑.png", box: { x: 251, y: 1680, size: 177 } },
];

/* 手機版：同樣三個動畫，只是畫面寬 390、角色最後停的位置和大小照 Figma 手機版首頁
   （box 的 x、y 是在「活動優惠」區塊裡的位置，size 是角色圖邊長）
   對應：ribbon-1 灰髮貓耳 = 中間、ribbon-2 紅髮 = 右邊、ribbon-3 魔女 = 左邊 */
const RIBBON_ANIMS_M = [
  { id: "mribbon-1", key: "data1", json: RIBBON_ANIMS[0].json, img: RIBBON_ANIMS[0].img, box: { x: 150, y: 393, size: 76 }, still: "m-char-1" },
  { id: "mribbon-2", key: "data2", json: RIBBON_ANIMS[1].json, img: RIBBON_ANIMS[1].img, box: { x: 248, y: 384, size: 63 }, still: "m-char-2" },
  { id: "mribbon-3", key: "data3", json: RIBBON_ANIMS[2].json, img: RIBBON_ANIMS[2].img, box: { x: 36,  y: 384, size: 72 }, still: "m-char-3" },
];

const IS_M = document.documentElement.classList.contains("is-m");
const STAGE_W = IS_M ? 390 : 1440; // 設計稿寬度（手機版 390、電腦版 1440）

/* ---- 角色「飄來飄去」的抖動路徑 ----
   data1 的 After Effects wiggle 已經轉成一格一格的位置（很順）；
   data2、data3 還是 wiggle 運算式，lottie 在網頁上每格亂算，看起來就像抽搐。
   下面把 data2、data3 也換成和 data1 一樣的一格一格路徑（每個角色錯開一段時間，不會三個一起動）。 */
const WANDER_SHIFT = { "ribbon-2": 60, "ribbon-3": 120 };   // 錯開幾格；想讓動作更不一樣就改這兩個數字
let WANDER_REF = null;                                      // 從 data1 取得的參考路徑

function transformPosition(data) {                          // 圖層的 Transform 效果裡的 Position
  const eff = (data.layers[0].ef || []).find((e) => e.ty === 35);
  return eff && (eff.ef || []).find((p) => p.nm === "Position");
}

function bakeWiggle(data, id, idleFrom) {
  const pos = transformPosition(data);
  if (!pos) return;
  if (pos.v.a === 1) {                                      // 已經是一格一格的（data1）：記下當參考
    if (!WANDER_REF) WANDER_REF = pos.v.k.map((k) => k.s);
    return;
  }
  if (!pos.v.x) return;                                     // 沒有運算式就不用處理
  const ref = WANDER_REF || Array.from({ length: 240 }, (_, t) => [   // 找不到 data1 時的備用路徑
    90 * Math.sin(t * 0.05) + 40 * Math.sin(t * 0.13 + 1),
    60 * Math.sin(t * 0.07 + 2) + 25 * Math.sin(t * 0.17),
  ]);
  const N = ref.length, total = data.op, L = Math.max(24, total - idleFrom);
  const g = (x) => {                                        // 參考路徑插值
    const i = Math.min(N - 2, Math.floor(x)), f = x - i;
    return [0, 1].map((c) => ref[i][c] * (1 - f) + ref[i + 1][c] * f);
  };
  const g0 = g(0), g1 = g(N - 1);
  const W = (u) => {                                        // 一圈 L 格、頭尾剛好接起來
    const r = g(u / L * (N - 1));
    return [0, 1].map((c) => r[c] - (u / L) * (g1[c] - g0[c]));
  };
  const shift = WANDER_SHIFT[id] || 0, k = [];
  for (let t = 0; t <= total; t++) {
    const u = (((t - idleFrom + shift) % L) + L) % L;
    k.push({ s: W(u), t, i: { x: 1, y: 1 }, o: { x: 0, y: 0 } });
  }
  pos.v.a = 1; pos.v.k = k; delete pos.v.x;
}

function tryImage(url) {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(true);
    i.onerror = () => ok(false);
    i.src = url;
  });
}

/* 動畫裡寫的圖片路徑常和實際擺放的位置差一層，所以依序試下面幾個位置，
   第一個讀得到的就採用，並在 Console 告訴你用了哪個。 */
async function resolveAssets(data, dir, label, forced) {
  for (const a of data.assets || []) {
    if (a.e && !forced) continue; // 內嵌 base64（例如 data1），沒指定圖片就不用處理
    const name = a.p.split("/").pop();
    const tries = [...new Set([
      forced,                    // 你填的 img（最優先）
      dir + (a.u || "") + a.p,   // json 資料夾/images/img_0.png
      dir + name,                // json 資料夾/img_0.png
      (a.u || "") + a.p,         // images/img_0.png（動畫檔原本寫的路徑）
    ].filter(Boolean))];
    let hit = null;
    for (const t of tries) { if (await tryImage(t)) { hit = t; break; } }
    if (hit) {
      a.u = ""; a.p = hit; a.e = 0;
      console.info(`[${label}] 動畫圖片使用：`, hit);
    } else {
      console.warn(`[${label}] 動畫圖片讀不到，試過這些位置：\n` +
        tries.map((t) => new URL(t, location.href).href).join("\n"));
    }
  }
}

/* 把動畫改成「最終位置 = Figma 位置、大小 = Figma 大小」
   回傳 { top, height }：這個動畫的容器要放在頁面哪裡（設計稿 px） */
function fitToFigma(data, box) {
  const layer = data.layers[0];
  const imgW = data.assets[0].w;                         // 角色圖邊長（3500）
  const sc = Array.isArray(layer.ks.s.k[0]) || typeof layer.ks.s.k[0] === "object"
    ? layer.ks.s.k[0].s[0] / 100 : layer.ks.s.k[0] / 100; // 動畫裡角色的縮放（15%）
  const s = box.size / (imgW * sc);                      // 「動畫畫布 1px」= 頁面幾 px

  const H = Math.round(box.size * 2.2);                  // 容器高度（留空間給抖動，不被切掉）
  const cx = box.x + box.size / 2;                       // Figma 角色中心
  const cy = box.y + box.size / 2;

  data.w = Math.round(STAGE_W / s);                      // 畫布改成剛好等於頁面寬度
  data.h = Math.round(H / s);

  const kf = layer.ks.p.k;                               // 位置關鍵影格：第一格=起點、最後一格=終點
  const last = kf[kf.length - 1].s;
  const midY = H / 2 / s;                                // 容器垂直中心（動畫座標）
  kf.forEach((k) => {
    k.s[1] = midY + (k.s[1] - last[1]);                  // 保留原本的小起伏，只平移到中線
  });
  kf[kf.length - 1].s[0] = cx / s;                       // 終點 x = Figma 角色中心
  return { top: cy - H / 2, height: H, idleFrom: kf[kf.length - 1].t };
}

/* 啟動一個角色的動畫（出錯時只影響這一個，其他角色照常播放） */
async function startRibbon(cfg, reduce) {
  const box = document.getElementById(cfg.id);
  if (!box) { console.warn("找不到容器：#" + cfg.id + "（index.html 裡要有這個 id 的 div）"); return; }

  // 1) 優先讀真的 json（有開網頁伺服器時）；2) 雙擊開啟 file:// 時讀內嵌資料
  let data = null;
  try {
    const r = await fetch(cfg.json);
    if (r.ok) data = await r.json();
  } catch (e) { /* file:// 會失敗，改用內嵌資料 */ }
  if (!data && window.RIBBON_DATA) data = JSON.parse(JSON.stringify(window.RIBBON_DATA[cfg.key]));
  if (!data) { console.warn("找不到動畫資料：", cfg.json); return; }

  // 外部圖片：先用你填的 img，沒填就自動試幾個常見位置，找到哪個能讀就用哪個
  const dir = cfg.json.slice(0, cfg.json.lastIndexOf("/") + 1);
  await resolveAssets(data, dir, cfg.id, cfg.img);

  // 套用 Figma 的位置與大小（容器位置由這裡設定，不用再改 index.html）
  const fit = fitToFigma(data, cfg.box);
  try { bakeWiggle(data, cfg.id, fit.idleFrom); }            // 失敗的話就維持原樣，不影響動畫出現
  catch (e) { console.warn("[" + cfg.id + "] 抖動路徑轉換失敗（已略過）：", e); }
  box.style.setProperty("--x", 0);
  box.style.setProperty("--y", fit.top);
  box.style.setProperty("--w", STAGE_W);
  box.style.setProperty("--h", fit.height);

  const anim = lottie.loadAnimation({
    container: box,
    renderer: "svg",
    loop: false,
    autoplay: false,
    animationData: data,
  });
  if (cfg.still) { const st = document.getElementById(cfg.still); if (st) st.style.display = "none"; }   // 手機版：動畫載好了，就把備用的靜態圖藏起來

  if (reduce) { anim.goToAndStop(anim.totalFrames - 1, true); return; } // 系統設定「減少動態效果」

  // 跑進來之後，只循環「原地抖動」那一段
  anim.addEventListener("complete", () => {
    anim.loop = true;
    anim.playSegments([fit.idleFrom, anim.totalFrames], true);
  });

  // 捲到絲帶才開始播
  anim.goToAndStop(0, true);
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      anim.goToAndPlay(0, true);
      io.disconnect();
    }
  }, { threshold: 0.2 });
  io.observe(box);
}

(async function () {
  if (!window.lottie) {
    console.warn("lottie-web 沒有載入（可能沒有網路）：絲帶角色動畫無法播放。");
    return;
  }
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 手機版的內容是 mobile.js 在 DOMContentLoaded 才產生的：等它做好再找容器
  if (IS_M && document.readyState === "loading") await new Promise((ok) => document.addEventListener("DOMContentLoaded", ok));
  for (const cfg of (IS_M ? RIBBON_ANIMS_M : RIBBON_ANIMS)) {
    try { await startRibbon(cfg, reduce); }
    catch (e) { console.error("[" + cfg.id + "] 動畫載入失敗：", e); }
  }
})();