/* ============================================================
   首頁商品特效（只在首頁的「優惠商品」和「所有商品」有效）
   ------------------------------------------------------------
   所有商品：按下去的瞬間會發光（金色光暈）
   指定商品：按下後不跳頁，改成播放整個網站的特效
       05 縮小藥      → 整個網站縮小，畫面一下清楚一下模糊，約 5 秒後恢復
       01 人生重來藥  → 跳出「人生重來中…」的畫面和進度條，然後重新整理（明顯是故意的）
       02 俐三的血    → 一下清楚一下模糊 + 左右微晃動，約 5 秒後恢復
       06 黃金瓦仔    → 慢慢變白（約 1.2 秒），維持全白一下，再退回，共約 4 秒後恢復正常
       03 爆肝藥      → 顯示 404 error
       13 美好的藥    → 整個網頁慢慢變暗、再變亮，然後恢復
   其他商品照常跳到商品頁。
   ★ 結帳開箱畫面（js/checkout.js）會透過 window.FX.run(商品編號) 重複使用這裡的特效，每次點都會觸發。
   ★ 每個商品的特效只會播「一次」：播過之後再按，就照常跳到商品頁。
     （記錄存在這個分頁裡，關掉網頁就重來；想馬上重測：網址後面加 ?fxreset）
   ★ 想改時間 / 想讓某個商品照常跳頁：改下面 EFFECTS。
   ============================================================ */
(function () {
  function init() {
  // 桌面版是 #stage，手機版是 #mstage（依目前螢幕寬度挑一個）
  const pick = () => (document.documentElement.classList.contains("is-m") && document.getElementById("mstage")) || document.getElementById("stage");
  let stage = pick();
  if (!stage) { console.warn("[特效] 找不到 #stage，特效沒有啟動"); return; }
  console.log("[特效] 已載入");

  const EFFECTS = {
    "05": { name: "shrink", hold: 5000 },
    "01": { name: "reload", hold: 1800 },   // 重整前顯示「人生重來中」的時間
    "02": { name: "blur",   hold: 5000 },
    "06": { name: "flash",  hold: 4000 },
    "03": { name: "error404" },
    "13": { name: "dim",    hold: 6000 },
  };

  /* ---------- 樣式（自動加入，不用改 CSS 檔） ---------- */
  const css = document.createElement("style");
  css.textContent = `
    /* 按下發光 */
    .hover-lift:active, .hover-lift.glow {
      filter: drop-shadow(0 0 8px #fff3c4) drop-shadow(0 0 22px #ffd36b) drop-shadow(0 0 40px rgba(255,190,70,.8)) brightness(1.18) !important;
      transition: filter .08s;
    }
    .m-deal.glow { box-shadow: 0 0 18px 6px rgba(255,211,107,.9); }
    .m-a.glow { filter: drop-shadow(0 0 8px #fff3c4) drop-shadow(0 0 22px #ffd36b) brightness(1.18); }
    .deal-bg:active, .deal-bg.glow { box-shadow: 0 0 18px 6px rgba(255,211,107,.9); transition: box-shadow .08s; }
    .deal-name:active, .deal-name.glow { text-shadow: 0 0 10px #ffd36b, 0 0 22px #ffb83d; }
    .img.contain[href]:active { filter: drop-shadow(0 0 8px #fff3c4) drop-shadow(0 0 22px #ffd36b) brightness(1.15); }

    /* 整站特效 */
    .stage, .mstage, .ck-ov { transition: transform .9s ease, filter .9s ease; will-change: transform, filter; }
    body.ck-open #fx-haze { z-index: 70; }
    /* 縮小藥：縮小 + 一下清楚一下模糊（每 1.25 秒一輪，共 4 輪 = 5 秒） */
    .fx-shrink { transform: scale(.72); animation: fx-pulse 1.25s ease-in-out 4; }
    /* 俐三的血：更模糊的清楚/模糊交替 + 左右微晃動（0.625 秒一輪，共 8 輪 = 5 秒） */
    .fx-blur   { animation: fx-pulse-strong 1.25s ease-in-out 4, fx-sway .625s ease-in-out 8; }
    @keyframes fx-pulse        { 0%,100% { filter: none; } 50% { filter: blur(5px) saturate(.7) brightness(1.1); } }
    @keyframes fx-pulse-strong { 0%,100% { filter: none; } 50% { filter: blur(8px) saturate(.6) brightness(1.12); } }
    @keyframes fx-sway {
      0%, 100% { transform: translateX(0) rotate(0); }
      25%      { transform: translateX(-1vw) rotate(-.35deg); }
      75%      { transform: translateX(1vw) rotate(.35deg); }
    }
    /* 黃金瓦仔：慢慢變白（0~1.2 秒漸漸變白 → 維持全白到 2.4 秒 → 慢慢退回正常，共 4 秒） */
    .fx-flash { animation: fx-flash-stage 4s ease-in-out both; transition: none; }
    @keyframes fx-flash-stage {
      0%   { filter: none; }
      30%  { filter: brightness(3) blur(6px); }
      60%  { filter: brightness(3) blur(6px); }
      100% { filter: none; }
    }
    #fx-flash { position: fixed; inset: 0; z-index: 95; background: #fff; opacity: 0; pointer-events: none; }
    #fx-flash.on { animation: fx-flash 4s ease-in-out both; }
    @keyframes fx-flash { 0% { opacity: 0; } 30% { opacity: 1; } 60% { opacity: 1; } 100% { opacity: 0; } }
    .fx-dim    { animation: fx-dim 6s ease-in-out both; transition: none; }
    @keyframes fx-dim {
      0%   { filter: brightness(1); }
      40%  { filter: brightness(.08); }
      70%  { filter: brightness(1.7); }
      100% { filter: brightness(1); }
    }
    #fx-haze { position: fixed; inset: 0; z-index: 45; pointer-events: none; opacity: 0; transition: opacity .9s ease;
               background: radial-gradient(ellipse at center, rgba(255,255,255,.28), rgba(210,220,235,.5)); }
    #fx-haze.pulse { animation: fx-haze-pulse 1.25s ease-in-out 4; }
    @keyframes fx-haze-pulse { 0%,100% { opacity: 0; } 50% { opacity: 1; } }

    /* 人生重來藥：重整前的過場 */
    #fx-reload { position: fixed; inset: 0; z-index: 95; display: none; flex-direction: column; align-items: center; justify-content: center;
                 background: #0b0f12; color: #eae1cc; font-family: var(--f7, serif); opacity: 0; transition: opacity .35s; }
    #fx-reload.on { display: flex; }
    #fx-reload.show { opacity: 1; }
    #fx-reload .t1 { font-size: clamp(26px, 4vw, 60px); letter-spacing: .15em; }
    #fx-reload .bar { width: clamp(180px, 30vw, 460px); height: clamp(6px, .6vw, 10px); margin-top: clamp(16px, 2.5vw, 36px); border: 1px solid #eae1cc; }
    #fx-reload .bar i { display: block; height: 100%; width: 0; background: #ffd36b; }
    #fx-reload.show .bar i { animation: fx-bar 1.5s ease-in-out forwards; }
    @keyframes fx-bar { to { width: 100%; } }

    #fx-404 { position: fixed; inset: 0; z-index: 90; display: none; flex-direction: column; align-items: center; justify-content: center;
              background: #0b0f12; color: #e8eef2; font-family: "Courier New", monospace; text-align: center; }
    #fx-404.on { display: flex; }
    #fx-404 .code { font-size: clamp(72px, 14vw, 200px); line-height: 1; font-weight: 700; letter-spacing: .05em; }
    #fx-404 .msg  { font-size: clamp(13px, 2vw, 30px); margin-top: clamp(10px, 1.5vw, 22px); opacity: .8; padding: 0 6vw; }
    #fx-404 button { margin-top: clamp(20px, 3vw, 44px); padding: clamp(8px, .8vw, 12px) clamp(20px, 2.4vw, 36px); font-size: clamp(14px, 1.6vw, 24px); color: #e8eef2; border: 2px solid #e8eef2; background: none; font-family: inherit; }
    #fx-404 button:hover { background: #e8eef2; color: #0b0f12; }
  `;
  document.head.appendChild(css);

  const haze = document.createElement("div");
  haze.id = "fx-haze";
  document.body.appendChild(haze);

  const flash = document.createElement("div");
  flash.id = "fx-flash";
  document.body.appendChild(flash);

  const rl = document.createElement("div");
  rl.id = "fx-reload";
  rl.innerHTML = '<div class="t1">人生重來中…</div><div class="bar"><i></i></div>';
  document.body.appendChild(rl);
  // 重整完成後：先蓋著畫面，再淡出，讓人看出是「重來」
  try {
    if (sessionStorage.getItem("fxReloaded")) {
      sessionStorage.removeItem("fxReloaded");
      rl.querySelector(".t1").textContent = "重來完成";
      rl.querySelector(".bar").style.display = "none";
      rl.style.transition = "none"; rl.classList.add("on", "show");
      setTimeout(() => { rl.style.transition = "opacity .8s"; rl.classList.remove("show"); }, 500);
      setTimeout(() => rl.classList.remove("on"), 1400);
    }
  } catch (e) {}

  const err = document.createElement("div");
  err.id = "fx-404";
  err.innerHTML = '<div class="code">404</div><div class="msg">ERROR — Page not found（爆肝藥把這一頁肝掉了）</div><button type="button">回到首頁</button>';
  document.body.appendChild(err);
  const closeErr = () => { err.classList.remove("on"); busy = false; };
  err.querySelector("button").addEventListener("click", closeErr);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && err.classList.contains("on")) closeErr(); });

  /* ---------- 特效 ---------- */
  let busy = false;

  // 縮小時以「目前看到的畫面中心」為中心
  function setOrigin(T) {
    if (T !== stage) { T.style.transformOrigin = "50% 50%"; return; }   // 開箱畫面（固定在視窗上）：以畫面中心縮放
    const y = window.scrollY + innerHeight / 2 - stage.offsetTop;
    stage.style.transformOrigin = `50% ${y}px`;
  }

  function hold(T, cls, ms, withHaze) {
    busy = true;
    setOrigin(T);
    T.classList.add(cls);
    if (withHaze) haze.classList.add("pulse");
    setTimeout(() => {
      T.classList.remove(cls);
      haze.classList.remove("pulse");
      setTimeout(() => { busy = false; }, 950); // 等恢復動畫跑完
    }, ms);
  }

  const RUN = {
    // 參數：fx 設定、T 要套用特效的元素（首頁是 #stage / #mstage；開箱畫面是 .ck-ov）、o 選項
    shrink:   (fx, T) => hold(T, "fx-shrink", fx.hold, true),
    blur:     (fx, T) => hold(T, "fx-blur", fx.hold, true),
    dim:      (fx, T) => { busy = true; T.classList.add("fx-dim"); setTimeout(() => { T.classList.remove("fx-dim"); busy = false; }, fx.hold); },
    flash:    (fx, T) => {
      busy = true;
      T.classList.add("fx-flash"); flash.classList.add("on");
      setTimeout(() => { T.classList.remove("fx-flash"); flash.classList.remove("on"); busy = false; }, fx.hold);
    },
    reload:   (fx, T, o) => {
      busy = true;
      const t1 = rl.querySelector(".t1"), bar = rl.querySelector(".bar");
      t1.textContent = "人生重來中…"; bar.style.display = "";
      rl.classList.add("on");
      requestAnimationFrame(() => requestAnimationFrame(() => rl.classList.add("show")));
      setTimeout(() => {
        if (o && o.noReload) {      // 開箱畫面裡：不真的重整（不然會跳出開箱），只播「重來中 → 重來完成」
          t1.textContent = "重來完成"; bar.style.display = "none";
          setTimeout(() => {
            rl.classList.remove("show");
            setTimeout(() => { rl.classList.remove("on"); t1.textContent = "人生重來中…"; bar.style.display = ""; busy = false; }, 450);
          }, 700);
          return;
        }
        try { sessionStorage.setItem("fxReloaded", "1"); } catch (e) {}
        location.reload();
      }, fx.hold);
    },
    error404: ()   => { busy = true; err.classList.add("on"); },
  };

  /* ---------- 只播一次的記錄（存在這個分頁） ---------- */
  if (/[?&]fxreset\b/.test(location.search)) { try { sessionStorage.removeItem("fxDone"); } catch (e) {} }
  const done = new Set();
  try { JSON.parse(sessionStorage.getItem("fxDone") || "[]").forEach((i) => done.add(i)); } catch (e) {}
  const markDone = (id) => { done.add(id); try { sessionStorage.setItem("fxDone", JSON.stringify([...done])); } catch (e) {} };

  /* ---------- 點擊 ---------- */
  const footEl = document.getElementById("site-footer");
  const IS_HOME = !!(footEl && footEl.dataset.variant === "home");   // 只有首頁的商品連結會觸發特效（購物車的連結不會）
  if (IS_HOME) document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('#stage a[href^="product.html?id="], #mstage a[href^="product.html?id="]');
    if (!a) return;
    const id = new URL(a.getAttribute("href"), location.href).searchParams.get("id");
    const fx = EFFECTS[id];
    if (!fx || done.has(id)) return; // 沒有特效、或已經播過：照常跳頁
    e.preventDefault();
    if (busy) return;
    markDone(id);                    // 先記下來，之後不會再觸發
    stage = pick();
    // 發光一下再開始特效
    stage.querySelectorAll(`a[href$="id=${id}"]`).forEach((n) => n.classList.add("glow"));
    setTimeout(() => {
      stage.querySelectorAll(".glow").forEach((n) => n.classList.remove("glow"));
      RUN[fx.name](fx, stage, {});
    }, 220);
  }, true);

  /* ---------- 給開箱畫面用：每次呼叫都觸發（不受「只播一次」限制）---------- */
    window.FX = {
      has: (id) => !!EFFECTS[id],
      get busy() { return busy; },
      run(id, o) {
        const fx = EFFECTS[id]; o = o || {};
        if (!fx || busy) return false;
        RUN[fx.name](fx, o.target || pick(), o);
        return true;
      },
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();