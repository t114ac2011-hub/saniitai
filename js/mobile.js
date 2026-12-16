/* ============================================================
   手機版首頁（依 Figma「01｜首頁｜手機版」）
   樣式在 css/mobile.css；這支只負責產生手機版的內容。
   ★ 圖片路徑都在下面 MOBILE_IMG，想換檔名改這裡就好。
   ★ 商品圖用 products.js 的 productImg(id)（images/商品/pXX.png）。
   ★ 斷點 1023px：寬度 ≤ 1023 顯示手機版（最寬 560px 置中），再寬就是電腦版。
     要改斷點：改下面 BREAKPOINT 和 index.html <head> 裡那段小 script 的數字。
   ★ 想在電腦上直接看手機版：網址後面加 ?mobile（例如 index.html?mobile）。
   ============================================================ */
const BREAKPOINT = 1023;   // 寬度 ≤ 1023 就用手機版版面；網址加 ?mobile 可以在任何寬度強制預覽
const MOBILE_IMG = {
  hero:     "images/封面/主視覺.png",
  sign:     "images/封面/招牌.png",
  curtain:  "images/按鈕/窗簾.png",
  rope:     "images/按鈕/繩子.png",
  book:     "images/商品框/大書書.png",
  explore:  "images/按鈕/長banner.png",   // 趣味商品探索
  limited:  "images/按鈕/小banner.png",   // 黃金瓦仔限時優惠
  ribbon:   "images/商品框/小絲帶.png",    // 活動優惠下方的紫色絲帶（三個角色上面那條），自己一張圖，大小 639×530
  bigRibbon:"images/商品框/大絲帶.png",    // 藥櫃後面的大背景絲帶（和上面那條不共用）
  cabinet:  "images/商品框/大衣櫃進化.png",
  footer:   "images/按鈕/footer.png",
  si:       "images/鼻嘎/小受.png",
  san:      "images/鼻嘎/小三.png",
  you:      "images/鼻嘎/小佑.png",
};

/* 絲帶上下微調（單位：設計稿 px，負數 = 往上、正數 = 往下） */
const RIBBON_DY = -180;      // 活動優惠下方的紫色絲帶
const BIG_RIBBON_DY = -40;  // 藥櫃後面的大絲帶

(function () {
  /* 優惠商品：[id, 名稱字級, 圖片 left, top, w, h, 說明文字（不填就用商品資料的）]
     （Figma 的 px；圖片都放在 96×96 的方框內，五張卡片一樣大） */
  const DEALS = [
    ["05", 16, 8, 8, 80.649, 81],
    ["01", 16, 8, 13, 81, 80.047],
    ["02", 16, 8, 16, 71, 77],
    ["06", 17, 6, 6, 84, 83, "傳說中的黃金瓦仔。"],   // Figma 上的短版說明
    ["03", 17, 11, 12, 74.106, 81],
  ];

  /* 所有商品（藥櫃）：[id, x, y, w, h, 旋轉角度, 水平翻轉?]；旋轉的已換算成「未旋轉時的左上角」 */
  const SHELF = [
    ["04", 275.32, 143.79, 60.444, 60.444],
    ["01", 54.238, 125.578, 70.38, 70.38, -1.97],
    ["12", 164.78, 143.79, 60.444, 60.444],
    ["05", 275.32, 243.57, 60.444, 60.444, 0, true],
    ["13", 65.42, 241.08, 60.444, 60.444],
    ["03", 168.09, 249.36, 60.444, 60.444],
    ["14", 57.652, 330.929, 57.019, 76.026, 20],
    ["17", 166.542, 330.929, 57.019, 76.026, 20],
    ["15", 273.762, 328.439, 57.019, 76.026, 20],
    ["11", 59.21, 450.57, 60.444, 60.444],
    ["09", 164.78, 450.57, 60.444, 60.444],
    ["10", 267.86, 443.11, 74.934, 74.934],
    ["06", 59.21, 556.14, 60.444, 60.444],
    ["02", 159.4, 559.86, 60.444, 60.444],
    ["16", 264.3, 547.19, 75.762, 75.762, 12.3],
    ["08", 118.82, 632.31, 156.492, 156.492],
    ["18", 60.82, 642.436, 58.375, 77.833, 20],
    ["07", 238.06, 645.56, 123.372, 77.004],
  ];

  const nameOf = (id) => (window.PRODUCTS && PRODUCTS[id] ? PRODUCTS[id].name : "");
  const pimg = (id) => (typeof productImg === "function" ? productImg(id) : `images/商品/p${id}.png`);
  const st = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(";");
  const title = (t, id) => `<div class="m-title" ${id ? `id="${id}"` : ""}><i></i><h2>${t}</h2><i></i></div>`;

  function build() {
    const I = MOBILE_IMG;
    const deals = DEALS.map(([id, fs, x, y, w, h, desc]) => {
      const p = PRODUCTS[id];
      return `<a class="m-deal" href="product.html?id=${id}">
        <div class="m-deal-in">
          <div class="m-deal-pic"><div class="m-a img contain nofx" style="${st({ x, y, w, h })}" data-img="${pimg(id)}"></div></div>
          <div class="m-deal-txt"><div class="row"><b style="font-size:calc(${fs} * var(--m))">${p.name}</b><em>${p.priceText}</em></div><span>${desc || p.desc}</span></div>
        </div></a>`;
    }).join("");

    const shelf = SHELF.map(([id, x, y, w, h, r = 0, flip]) =>
      `<a class="m-a img contain nofx" href="product.html?id=${id}" title="${nameOf(id)}" style="${st({ x, y, w, h, r: r + "deg", sx: flip ? -1 : 1 })}" data-img="${pimg(id)}"></a>`
    ).join("");

    return `
    <header class="m-hero">
      <div class="m-a img nofx fit-fill" style="${st({ x: 2.34, y: 4, w: 384.644, h: 273.78 })}" data-img="${I.hero}"></div>
      <div class="m-a img nofx fit-fill" style="${st({ x: -16.25, y: 4, w: 422.5, h: 123.032 })};background-size:100% 230.8%;background-position:0 -0.02%" data-img="${I.sign}"></div>
      <div class="m-a img nofx fit-fill" style="${st({ x: 372.48, y: 4, w: 397.488, h: 276.146, sx: -1 })}" data-img="${I.curtain}"></div>
      <div class="m-a img nofx fit-fill" style="${st({ x: -377.84, y: 4, w: 397.826, h: 276.146 })}" data-img="${I.curtain}"></div>
      <button class="m-rope img nofx" id="m-rope" aria-label="開啟選單" data-img="${I.rope}"></button>
    </header>
    <nav class="m-nav"><a href="#m-act">活動優惠</a><a href="#m-new">優惠商品</a><a href="#m-all">所有商品</a></nav>
    <div class="m-navline"></div>

    <section class="m-sec-act" id="m-act">
      <div class="m-title act"><i></i><h2>活動優惠</h2><i></i></div>
      <div class="m-a img nofx fit-cover" style="${st({ x: -56, y: 94, w: 500, h: 258 })}" data-img="${I.book}"></div>
      <a class="m-a img nofx fit-fill" href="#m-all" style="${st({ x: 7.376, y: 121.627, w: 249.761, h: 95.351, r: "-3.07deg" })}" data-img="${I.explore}"></a>
      <a class="m-a img nofx fit-fill" href="product.html?id=06" style="${st({ x: 217.196, y: 176.387, w: 162.443, h: 110.584, r: "5.63deg" })}" data-img="${I.limited}"></a>
      <!-- 紫色絲帶：放在三個角色「前面」（程式碼順序在前 = 畫面在下），所以角色和動畫會蓋在絲帶上面 -->
      <div class="m-a img nofx m-ribbonimg" style="${st({ x: -146, y: 356 + RIBBON_DY, w: 639, h: 530 })};background-size:100% 100%;background-position:0 0" data-img="${I.ribbon}"></div>
      <!-- 三個角色：靜態圖是備用（動畫載入成功後 js/ribbon.js 會把它藏起來），上面的 #mribbon-N 是 Lottie 動畫容器 -->
      <div class="m-a img nofx" id="m-char-3" style="${st({ x: 36, y: 384, w: 72, h: 71 })}" data-img="${I.you}"></div>
      <div class="m-a img nofx" id="m-char-1" style="${st({ x: 150, y: 393, w: 76, h: 76 })}" data-img="${I.si}"></div>
      <div class="m-a img nofx" id="m-char-2" style="${st({ x: 248, y: 384, w: 63, h: 63 })}" data-img="${I.san}"></div>
      <div class="m-a ribbon-anim" id="mribbon-1" style="${st({ x: 0, y: 0, w: 390, h: 0 })}"></div>
      <div class="m-a ribbon-anim" id="mribbon-2" style="${st({ x: 0, y: 0, w: 390, h: 0 })}"></div>
      <div class="m-a ribbon-anim" id="mribbon-3" style="${st({ x: 0, y: 0, w: 390, h: 0 })}"></div>
    </section>

    <section class="m-sec-new" id="m-new">
      ${title("優惠商品")}
      <div class="m-deals">${deals}</div>
    </section>

    <section class="m-sec-all" id="m-all">
      ${title("所有商品")}
      <div class="m-cabinet">
        <div class="m-a img nofx fit-cover" style="${st({ x: -353.55, y: -106.68 + BIG_RIBBON_DY, w: 898.38, h: 1114.074 })}" data-img="${I.bigRibbon}"></div>
        <div class="m-a img nofx fit-fill" style="${st({ x: 21.12, y: 8, w: 347.76, h: 845.388 })}" data-img="${I.cabinet}"></div>
        <div class="m-a img nofx" style="${st({ x: 130.218, y: 722.778, w: 127.926, h: 127.926, r: "11.89deg" })}" data-img="${I.si}"></div>
        <div class="m-a img nofx" style="${st({ x: 194.17, y: 720.08, w: 151.524, h: 151.524 })}" data-img="${I.san}"></div>
        <div class="m-a img nofx" style="${st({ x: 48.239, y: 722.359, w: 132.935, h: 132.935, r: "-22.54deg" })}" data-img="${I.you}"></div>
        ${shelf}
      </div>
    </section>

    <div class="m-foot-deco"><div class="m-a img nofx fit-fill" style="${st({ x: 0, y: 0, w: 390, h: 129.91 })}" data-img="${I.footer}"></div></div>
    <footer class="m-foot">
      <section><h4>客戶服務</h4><div class="items"><a href="#">訂單/配送進度查詢</a><a href="#">取消訂單/退貨</a><a href="#">更改配送地址</a><a href="#">折價券說明</a><a href="#">FAQ常見問題</a></div></section>
      <section><h4>客戶權益</h4><div class="items"><a href="#">客戶隱私政策</a><a href="#">客戶權利義務</a><a href="#">防詐騙宣導</a></div></section>
      <section><h4>藥師介紹</h4><div class="items"><a href="pharmacist.html?id=li3">陳俐三 藥師</a><a href="pharmacist.html?id=jie">陳婕yo 藥師</a><a href="pharmacist.html?id=si">陳受思 藥師</a></div></section>
      <section><h4>聯絡我們</h4><div class="items col"><a href="#">地址 : 台北市大安區新生南路一段1號</a><a href="tel:0223219068">電話 : (02)2321-9068</a><a href="#">官方社群</a></div></section>
    </footer>`;
  }

  const mq = window.matchMedia(`(max-width:${BREAKPOINT}px)`);
  const forced = /[?&]mobile\b/.test(location.search);
  const isMobile = () => forced || mq.matches;
  function applyMode() { document.documentElement.classList.toggle("is-m", isMobile()); }

  let done = false;
  function ensure() {
    applyMode();
    const host = document.getElementById("mstage");
    if (!host) { console.warn("[手機版] 找不到 #mstage：請在 index.html 的 </main> 後面加 <main class=\"mstage\" id=\"mstage\"></main>"); return; }
    if (done || !isMobile()) return;
    done = true;
    console.log("[手機版] 已啟用（目前寬度 " + innerWidth + "px）");
    host.innerHTML = build();
    if (typeof loadSlots === "function") loadSlots(host);
    // 拉繩 → 開選單（選單本身由 main.js 提供）
    host.querySelector("#m-rope").addEventListener("click", () => toggleMenu());
  }

  function start() {
    ensure();
    mq.addEventListener("change", ensure);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();