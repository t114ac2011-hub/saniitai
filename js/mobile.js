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
  ribbon:   "images/商品框/小絲帶.png",    // 活動優惠下方的緞帶
  bigRibbon:"images/商品框/大絲帶.png",    // 藥櫃後面的大背景
  cabinet:  "images/商品框/大衣櫃進化.png",
  footer:   "images/按鈕/footer.png",
  si:       "images/鼻嘎/小受.png",
  san:      "images/鼻嘎/小三.png",
  you:      "images/鼻嘎/小佑.png",
};

(function () {
  /* 優惠商品：[id, 大卡片?, 圖片 left, top, w, h, 說明文字（不填就用商品資料的）]（Figma 的 px，在 76 或 96 的方框內） */
  const DEALS = [
    ["05", true, 7.68, 7.5, 80.649, 81],
    ["01", false, 7.5, 7.86, 61, 60.282],
    ["02", false, 10.14, 7.5, 55.728, 61],
    ["06", false, 7.5, 7.8, 61, 60.396, "傳說中的黃金瓦仔。"],   // 最後一項：Figma 上的短版說明
    ["03", false, 10.1, 7.5, 55.809, 61],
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
    const deals = DEALS.map(([id, big, x, y, w, h, desc]) => {
      const p = PRODUCTS[id];
      return `<a class="m-deal ${big ? "big" : ""}" href="product.html?id=${id}">
        <div class="m-deal-in">
          <div class="m-deal-pic"><div class="m-a img contain nofx" style="${st({ x, y, w, h })}" data-img="${pimg(id)}"></div></div>
          <div class="m-deal-txt"><b>${p.name}</b><em>${p.priceText}</em><span>${desc || p.desc}</span></div>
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
      ${title("活動優惠")}
      <div class="m-book">
        <div class="m-a img nofx fit-fill" style="${st({ x: 0, y: 3, w: 354, h: 182.9 })}" data-img="${I.book}"></div>
        <a class="m-a img nofx fit-fill" href="#m-all" style="${st({ x: 22, y: 32, w: 308.699, h: 117.852 })}" data-img="${I.explore}"></a>
      </div>
      <div class="m-limited"><a href="product.html?id=06"><div class="img nofx fit-fill" style="background-size:100% 100%" data-img="${I.limited}"></div></a></div>
      <div class="m-ribbon">
        <div class="m-a img nofx fit-cover" style="${st({ x: 0, y: 0, w: 432, h: 126 })}" data-img="${I.ribbon}"></div>
        <div class="m-a img nofx" style="${st({ x: 58, y: 25, w: 58, h: 58 })}" data-img="${I.you}"></div>
        <div class="m-a img nofx" style="${st({ x: 150, y: 32, w: 62, h: 62 })}" data-img="${I.si}"></div>
        <div class="m-a img nofx" style="${st({ x: 230, y: 25, w: 51, h: 51 })}" data-img="${I.san}"></div>
      </div>
    </section>

    <section class="m-sec-new" id="m-new">
      ${title("優惠商品")}
      <div class="m-deals">${deals}</div>
    </section>

    <section class="m-sec-all" id="m-all">
      ${title("所有商品")}
      <div class="m-cabinet">
        <div class="m-a img nofx fit-cover" style="${st({ x: -353.55, y: -106.68, w: 898.38, h: 1114.074 })}" data-img="${I.bigRibbon}"></div>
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