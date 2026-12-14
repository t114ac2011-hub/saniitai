/* ============================================================
   共用功能：圖片載入、導覽列、拉繩選單、頁尾
   ============================================================ */

/* ---- 1. 圖片位置：data-img="images/xxx.png" -> 背景圖 ----
   檔案存在就顯示，不存在就保留灰色虛線框（方便你之後自行替換） */
function loadSlots(root) {
  (root || document).querySelectorAll("[data-img]").forEach((el) => {
    const src = el.getAttribute("data-img");
    if (!src) return;
    const probe = new Image();
    probe.onload = () => {
      el.style.backgroundImage = `url("${src}")`;
      el.classList.add("has");
    };
    probe.onerror = () =>
  console.warn("圖片讀不到：", new URL(src, location.href).href, "（請確認這個位置真的有這個檔案）");
    probe.src = src;
  });
}

/* ---- 2. 導覽列（內頁共用）---- */
function renderNav() {
  const host = document.getElementById("site-nav");
  if (!host) return;
  host.innerHTML = `
    <div class="nav-bg img nofx" data-img="images/nav-bg.png"></div>
    <a class="a brand img nofx" href="index.html" style="--x:51;--y:14;--w:296;--h:51" data-img="images/封面/三位一體♡藥理環.png">三位一體♡藥理循環</a>
    <a class="t nav-link" href="#" id="nav-search" style="--x:1153;--y:33">搜尋</a>
    <a class="t nav-link" href="login.html" style="--x:1248;--y:33">登入</a>
    <button class="rope img nofx" id="rope" aria-label="開啟選單" style="left:calc(1318 * var(--u))" data-img="images/按鈕/繩子.png"></button>`;
}

/* ---- 3. 選單覆蓋層 ---- */
function renderMenu() {
  const m = document.createElement("div");
  m.innerHTML = `
    <div class="menu-mask" id="menu-mask"></div>
    <nav class="menu img nofx" id="menu" data-img="images/按鈕/窗簾(壓暗).png">
      <a href="index.html#new"      style="top:calc(90 * var(--u))">新品</a>
      <a href="pharmacist.html?id=cheng3" style="top:calc(207 * var(--u))">關於我們</a>
      <a href="index.html#all"      style="top:calc(324 * var(--u))">所有商品</a>
      <a href="cart.html"           style="top:calc(441 * var(--u))">購物車</a>
      <a href="login.html"          style="top:calc(558 * var(--u))">登入</a>
    </nav>`;
  document.body.append(...m.children);
}

function toggleMenu(force) {
  document.body.classList.toggle("menu-open", force);
}

/* ---- 4. 頁尾 ---- */
function renderFooter() {
  const host = document.getElementById("site-footer");
  if (!host) return;
  const home = host.dataset.variant === "home"; // 首頁的頁尾位置與內頁差一點點（依 Figma）
  const dx = home ? -17 : 0;
  const dy = home ? 14 : 0;
  const col = (x, title, links, ty = 207) =>
    `<h4 style="left:calc(${x + dx} * var(--u));top:calc(${ty + dy} * var(--u))">${title}</h4>` +
    links
      .map(
        ([t, href, dxx = 0], i) =>
          `<a class="fl" href="${href}" style="left:calc(${x + dxx + dx} * var(--u));top:calc(${ty + 40 + i * 29 + dy} * var(--u))">${t}</a>`
      )
      .join("");
  host.innerHTML = `
    <div class="footer">
      ${home ? "" : '<div class="deco img nofx" data-img="images/按鈕/footer.png"></div>'}
      ${col(272, "客戶服務", [
        ["訂單/配送進度查詢", "#"],
        ["取消訂單/退貨", "#"],
        ["更改配送地址", "#"],
        ["折價券說明", "#"],
        ["FAQ常見問題", "#"],
      ])}
      ${col(540, "客戶權益", [
        ["客戶隱私政策", "#", 4],
        ["客戶權利義務", "#", 4],
        ["防詐騙宣導", "#", 4],
      ])}
      ${col(808, "藥師介紹", [
        ["陳俐三 藥師", "pharmacist.html?id=li3", 1],
        ["陳婕yo 藥師", "pharmacist.html?id=jie", 0],
        ["陳受思 藥師", "pharmacist.html?id=si", 0],
      ])}
      ${col(1076, "聯絡我們", [
        ["地址 : 台北市大安區新生南路一段1號", "#"],
        ["電話 : (02)2321-9068", "tel:0223219068"],
        ["官方社群", "#"],
      ])}
    </div>`;
}

document.addEventListener("DOMContentLoaded", () => {
  renderNav();
  renderFooter();
  renderMenu();

  // 繩子（首頁的繩子寫在 index.html，id 同樣是 rope）
  document.addEventListener("click", (e) => {
    if (e.target.closest("#rope")) toggleMenu();
    else if (e.target.closest("#menu-mask") || e.target.closest("#menu a")) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && toggleMenu(false));

  loadSlots();
});
