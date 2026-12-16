/* ============================================================
   背景音樂（所有頁面共用；結帳時會暫停）
   ------------------------------------------------------------
   ・音樂檔放在 audio/bgm.mp3（想換檔名或位置，改下面 BGM.src）。
   ・瀏覽器規定「使用者碰一下頁面才能出聲」，所以第一次點擊（或按鍵、觸碰）之後才開始播；
     之後換頁會接著上一頁的位置繼續播（記在 sessionStorage，關掉網頁就重來）。
   ・結帳加載畫面、開箱畫面期間會淡出暫停，離開結帳後再淡入。
   ・右下角有一顆小喇叭鍵可以靜音 / 取消靜音（記住選擇）。
   ・分頁切到背景會暫停，切回來繼續。
   ★ 要調整的都在下面 BGM。
   ============================================================ */
const BGM = {
  src: "fonts/bgm.mp3",   // 音樂檔路徑
  volume: 0.35,           // 音量 0 ~ 1
  fadeMs: 700,            // 淡入淡出時間（毫秒）
  button: true,           // 是否顯示右下角的靜音鍵
};

(function () {
  const K_T = "bgmTime", K_M = "bgmMuted";
  const get = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

  const au = new Audio(BGM.src);
  BGM.audio = au;   // （除錯用）
  au.loop = true; au.preload = "auto"; au.volume = 0;
  let muted = get(K_M) === "1";
  let started = false;                 // 使用者已經碰過頁面、音樂已經開始
  let inCheckout = false;              // 正在結帳（暫停中）
  let hidden = document.hidden;

  /* 上一頁播到哪，這一頁接著播 */
  let resumeAt = parseFloat(get(K_T)) || 0, resumed = resumeAt <= 0;
  function applyResume() {            // 音檔準備好之後，跳到上一頁播到的位置（只做一次）
    if (resumed || !(au.duration > 0)) return;
    resumed = true;
    try { au.currentTime = resumeAt % au.duration; } catch (e) {}
  }
  ["loadedmetadata", "loadeddata", "canplay"].forEach((ev) => au.addEventListener(ev, applyResume));
  applyResume();                      // 已經快取好、事件先發生的情況
  const saveTime = () => { if (resumed && (!au.paused || started)) set(K_T, String(au.currentTime || 0)); };
  setInterval(saveTime, 500);
  addEventListener("pagehide", saveTime);

  /* 音量淡入淡出 */
  let fadeTimer = null;
  function fadeTo(v, then) {
    clearInterval(fadeTimer);
    const from = au.volume, t0 = performance.now();
    fadeTimer = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / BGM.fadeMs);
      au.volume = Math.max(0, Math.min(1, from + (v - from) * p));
      if (p >= 1) { clearInterval(fadeTimer); if (then) then(); }
    }, 40);
  }

  function shouldPlay() { return started && !muted && !inCheckout && !hidden; }
  function sync() {
    if (shouldPlay()) {
      applyResume();
      const p = au.play();
      if (p && p.catch) p.catch(() => { started = false; arm(); });   // 被擋住：等下一次碰頁面再試
      fadeTo(BGM.volume);
    } else if (!au.paused) {
      fadeTo(0, () => { if (!shouldPlay()) au.pause(); });
    }
    paint();
  }

  /* 第一次碰頁面才開始（瀏覽器的自動播放限制） */
  const EVENTS = ["pointerdown", "keydown", "touchstart", "click"];
  function onFirst(e) {
    if (e && e.target && e.target.closest && e.target.closest(".bgm-btn")) return;   // 按的是靜音鍵：交給按鍵自己處理
    started = true;
    EVENTS.forEach((e) => removeEventListener(e, onFirst, true));
    sync();
  }
  function arm() { EVENTS.forEach((e) => addEventListener(e, onFirst, true)); }
  arm();
  // 有些情況（例如這個網站之前已經互動過）可以直接播，先試一次
  au.volume = 0;
  const tryAuto = au.play();
  if (tryAuto && tryAuto.then) tryAuto.then(() => { started = true; EVENTS.forEach((e) => removeEventListener(e, onFirst, true)); sync(); }).catch(() => {});

  /* 結帳期間暫停：checkout.js 在 <html> 加 ck-lock 的時候就是結帳中 */
  new MutationObserver(() => {
    const now = document.documentElement.classList.contains("ck-lock");
    if (now !== inCheckout) { inCheckout = now; sync(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  document.addEventListener("visibilitychange", () => { hidden = document.hidden; sync(); });

  /* 右下角靜音鍵 */
  let btn = null;
  function paint() { if (btn) { btn.classList.toggle("off", muted); btn.setAttribute("aria-label", muted ? "開啟背景音樂" : "關閉背景音樂"); } }
  function makeButton() {
    if (!BGM.button) return;
    const css = document.createElement("style");
    css.textContent = `
      .bgm-btn { position: fixed; right: clamp(10px, 1.6vw, 24px); bottom: clamp(10px, 1.6vw, 24px); z-index: 40; width: clamp(38px, 3.4vw, 50px); height: clamp(38px, 3.4vw, 50px);
                 border-radius: 50%; border: 1px solid rgba(234,225,204,.7); background: rgba(27,36,44,.78); color: #eae1cc; cursor: pointer; display: grid; place-items: center;
                 padding: 0; backdrop-filter: blur(3px); transition: transform .15s, background .2s; }
      .bgm-btn:hover { transform: scale(1.08); background: rgba(27,36,44,.95); }
      .bgm-btn svg { width: 56%; height: 56%; }
      .bgm-btn .x { display: none; }
      .bgm-btn.off { opacity: .75; } .bgm-btn.off .wave { display: none; } .bgm-btn.off .x { display: block; }
      body.ck-open .bgm-btn { display: none; }
    `;
    document.head.appendChild(css);
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "bgm-btn";
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="wave" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M17 9l5 6M22 9l-5 6"/></svg>';
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      muted = !muted; set(K_M, muted ? "1" : "0");
      if (!started) { started = true; EVENTS.forEach((ev) => removeEventListener(ev, onFirst, true)); }
      sync();
    });
    document.body.appendChild(btn);
    paint();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", makeButton); else makeButton();
  console.log("[背景音樂] 已載入：" + BGM.src);
})();