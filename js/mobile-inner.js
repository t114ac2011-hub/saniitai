/* ============================================================
   手機版內頁：商品下單、購物車、登入、註冊、藥師介紹
   ------------------------------------------------------------
   這幾頁的手機版版面是我依首頁手機版的風格自己排的（深藍灰底、米色字、木框卡片、紅色價格）。
   大字用飾藝體：標題 = W7（--f7），商品名 / 價格 / 按鈕 = W5（--f5），和電腦版的分配一樣。
   樣式在 css/mobile.css（mi- 開頭的），這支負責產生內容。
   ★ 圖片路徑都在下面 IMG，想換檔名改這裡就好
   ★ 寬度 ≤ 1023px（或網址加 ?mobile）顯示手機版；要改斷點：改 BREAKPOINT 和 <head> 那段小 script
   ============================================================ */
const BREAKPOINT = 1023;
const IMG = {
  brand:   "images/封面/三位一體♡藥理環.png",
  rope:    "images/按鈕/繩子.png",
  footer:  "images/按鈕/footer.png",
  pbg:     "images/product-bg.png",      // 商品圖的底圖
  explore: "images/按鈕/長banner.PNG",    // 趣味商品探索
  limited: "images/按鈕/小banner.PNG",    // 黃金瓦仔限時優惠
  btnAdd:  "",                           // 「加入購物車」按鈕圖片（沒有就用 CSS 做的按鈕）
  btnBuy:  "",                           // 「嚴肅結帳」按鈕圖片
};

(function () {
  const host = document.getElementById("mstage");
  if (!host) return;
  const page = host.dataset.page;

  const mq = window.matchMedia(`(max-width:${BREAKPOINT}px)`);
  const forced = /[?&]mobile\b/.test(location.search);
  const isMobile = () => forced || mq.matches;
  const applyMode = () => document.documentElement.classList.toggle("is-m", isMobile());

  const $ = (s, r) => (r || host).querySelector(s);
  const fmt = (n) => n.toLocaleString("en-US");
  const readCart = () => { try { const c = JSON.parse(sessionStorage.getItem("cart")); if (Array.isArray(c)) return c; } catch (e) {} return null; };
  const writeCart = (c) => { try { sessionStorage.setItem("cart", JSON.stringify(c)); } catch (e) {} };

  /* ---------- 共用：導覽列、頁尾（和首頁手機版同款）、麵包屑、標題 ---------- */
  const header = () => `
    <header class="mi-head">
      <div class="bg"></div>
      <a class="mi-brand img nofx" href="index.html" data-img="${IMG.brand}">三位一體♡藥理循環</a>
      <div class="mi-util"><a href="#" id="mi-search">搜尋</a><a href="login.html">登入</a></div>
      <button class="mi-rope img nofx" id="mi-rope" aria-label="開啟選單" data-img="${IMG.rope}"></button>
    </header>`;

  const footer = () => `
    <div class="m-footwrap img nofx" data-img="${IMG.footer}">
    <div class="m-foot-deco"></div>
    <footer class="m-foot">
      <section><h4>客戶服務</h4><div class="items"><a href="#">訂單/配送進度查詢</a><a href="#">取消訂單/退貨</a><a href="#">更改配送地址</a><a href="#">折價券說明</a><a href="#">FAQ常見問題</a></div></section>
      <section><h4>客戶權益</h4><div class="items"><a href="#">客戶隱私政策</a><a href="#">客戶權利義務</a><a href="#">防詐騙宣導</a></div></section>
      <section><h4>藥師介紹</h4><div class="items"><a href="pharmacist.html?id=li3">陳俐三 藥師</a><a href="pharmacist.html?id=jie">陳婕yo 藥師</a><a href="pharmacist.html?id=si">陳受思 藥師</a></div></section>
      <section><h4>聯絡我們</h4><div class="items col"><a href="#">地址 : 台北市大安區新生南路一段1號</a><a href="tel:0223219068">電話 : (02)2321-9068</a><a href="#">官方社群</a></div></section>
    </footer>
    </div>`;

  // 麵包屑：items = [["文字", "連結（沒有就是目前這一頁）"], ...]
  const crumb = (items) => `<nav class="mi-crumb"><a href="index.html">首頁</a>` +
    items.map(([t, h]) => `<span>›</span>` + (h ? `<a href="${h}">${t}</a>` : `<b>${t}</b>`)).join("") + `</nav>`;
  const title = (t, tag) => `<div class="mi-title${tag === "h2" ? " sm" : ""}"><i></i><${tag || "h1"}>${t}</${tag || "h1"}><i></i></div>`;

  /* ---------- 商品下單 ---------- */
  // 電腦版商品圖「底圖」的位置與大小；商品圖的位置都是依它換算成百分比，所以構圖和電腦版一樣
  const BG = [199, 320, 547, 480];
  function place(x, y, w, h, fit) {
    const [bx, by, bw, bh] = BG;
    if (fit) { const s = Math.min(1, bw / w, bh / h), cx = x + w / 2, cy = y + h / 2; w *= s; h *= s; x = cx - w / 2; y = cy - h / 2; } // 太寬的圖縮到框內
    const f = (v) => v.toFixed(2) + "%";
    return `left:${f((x - bx) / bw * 100)};top:${f((y - by) / bh * 100)};width:${f(w / bw * 100)};height:${f(h / bh * 100)}`;
  }
  const chips = (s, k) => s.replace(new RegExp("^" + k + "\\s*[:：]\\s*"), "").split(/\s*\/\s*/).map((t) => `<span class="chip">${t}</span>`).join("");
  const btnImg = (src) => (src ? ` img" data-img="${src}` : "");

  function productPage() {
    const q = new URLSearchParams(location.search).get("id");
    const id = PRODUCTS[q] ? q : "06";
    const p = PRODUCTS[id];
    document.title = `${p.name}｜三位一體♡藥理循環`;
    const [x, y, w, h, r] = p.img;
    const L = p.name.length;
    const cls = L <= 6 ? "s1" : L <= 9 ? "s2" : "s3";
    const disc = p.disc.replace(/^折價優惠\s*[:：]\s*/, "");
    const base = p.base ? `<div class="pimg img contain nofx" style="${place(271, 374, 429, 398)}" data-img="images/p${id}.png"></div>` : "";
    const thumbs = p.thumbs
      ? `<div class="mi-thumbs" style="--n:${p.thumbs}">${Array.from({ length: p.thumbs }, (_, i) => `<div class="img contain nofx" data-img="images/商品/p${id}-${i + 1}.png"></div>`).join("")}</div>` : "";
    return `
      <div class="mi-main">
        ${crumb([["商品下單"]])}
        ${title("商品下單")}
        <article class="m-wood mi-prod"><div class="in">
          <div class="mi-visual">
            <div class="pbg img nofx" data-img="${IMG.pbg}"></div>
            ${base}
            <div class="pimg img contain nofx" style="${place(x, y, w, h, !r)};--r:${r}deg" data-img="${productImg(id)}"></div>
          </div>
          <h2 class="mi-name ${cls}">${p.name}</h2>
          <p class="mi-desc">${p.desc}</p>
          ${thumbs}
          <div class="mi-rule"></div>
          <div class="mi-price">${p.priceText}</div>
          <div class="mi-qtyrow">
            <span>數量</span>
            <div class="mi-qty"><button type="button" id="mi-dec" aria-label="減少">−</button><span id="mi-val">1</span><button type="button" id="mi-inc" aria-label="增加">+</button></div>
          </div>
          <div class="mi-btns">
            <button type="button" class="mi-btn red${btnImg(IMG.btnAdd)}" id="mi-add">加入購物車</button>
            <button type="button" class="mi-btn green${btnImg(IMG.btnBuy)}" id="mi-buy">嚴肅結帳</button>
          </div>
        </div></article>

        <section class="mi-sec">
          ${title("購買資訊", "h2")}
          <div class="m-wood"><div class="in mi-info">
            <div><b>配送方式</b><div class="chips">${chips(DELIVERY, "配送方式")}</div></div>
            <div><b>結帳方式</b><div class="chips">${chips(CHECKOUT, "結帳方式")}</div></div>
            <div><b>折價優惠</b><p>${disc}</p></div>
          </div></div>
        </section>

        <section class="mi-sec">
          ${title("活動優惠", "h2")}
          <a class="mi-banner explore img nofx" href="index.html#m-all" data-img="${IMG.explore}"></a>
          <a class="mi-banner limited img nofx" href="product.html?id=06" data-img="${IMG.limited}"></a>
        </section>
      </div>`;
  }
  function productBind() {
    const q = new URLSearchParams(location.search).get("id");
    const id = PRODUCTS[q] ? q : "06";
    let qty = 1;
    const val = $("#mi-val");
    $("#mi-dec").onclick = () => { qty = Math.max(1, qty - 1); val.textContent = qty; };
    $("#mi-inc").onclick = () => { qty += 1; val.textContent = qty; };
    const add = () => {
      const cart = readCart() || [];
      const hit = cart.find((c) => c.id === id);
      if (hit) hit.qty += qty; else cart.push({ id, qty });
      writeCart(cart);
    };
    $("#mi-add").onclick = () => {
      add();
      const b = $("#mi-add"); const old = b.textContent;
      b.textContent = "已加入 ✓"; setTimeout(() => (b.textContent = old), 1200);
    };
    $("#mi-buy").onclick = () => { add(); location.href = "cart.html"; };
  }

  /* ---------- 購物車（照 Figma「04｜購物車｜手機版」；外框用我做的木框） ---------- */
  const CART_DEFAULT = [];   // 預設是空的（要放範例商品的話，寫成 [{ id: "16", qty: 1 }, ...]）
  let cart = readCart() || CART_DEFAULT.map((c) => ({ ...c }));
  /* 縮圖（76×76 的方框）裡商品圖的位置：[left, top, w, h, 旋轉角度, 填滿方式]（Figma 的 px）
     沒列在這裡的商品，就放在方框中間 */
  const CART_THUMB = {
    "16": [9.44, 6.83, 57.661, 66.203, 29.03, "contain"],    // 陳俐三的醜照盲抽
    "08": [-5, 4, 86, 73, 0, "contain"],                     // 陳受思衣服上的米粒
    "11": [0, 0, 76, 76, 0, "cover"],                        // 婕哥不藥
    "17": [5.02, 8.82, 67.041, 58.39, 22.09, "contain"],     // 陳受思的Q毛盲抽
    "18": [3.66, 12.57, 67.969, 54.651, 21.55, "contain"],   // 三位一體手寫簽名盲抽
  };
  const cartPage = () => `
    <div class="mi-cartpage">
      <div class="mi-ctitle"><i></i><h1>購物車</h1><i></i></div>
      <div class="m-wood mi-cw"><div class="in" id="mi-cartbox"></div></div>
    </div>`;
  function cartRender() {
    const box = $("#mi-cartbox");
    let total = 0, items = "";
    cart.forEach((c, i) => {
      const p = PRODUCTS[c.id]; if (!p) return;
      total += p.price * c.qty;
      const [x, y, w, h, r, fit] = CART_THUMB[c.id] || [6, 6, 64, 64, 0, "contain"];
      items += `
        <div class="mi-cr">
          <a class="th" href="product.html?id=${c.id}"><i class="bg"></i><i class="pi img nofx ${fit === "cover" ? "cov" : "contain"}" style="left:calc(${x} * var(--m));top:calc(${y} * var(--m));width:calc(${w} * var(--m));height:calc(${h} * var(--m));transform:rotate(${r}deg)" data-img="${productImg(c.id)}"></i></a>
          <div class="inf">
            <a class="nm" href="product.html?id=${c.id}">${p.name}</a>
            <div class="pr">${p.priceText}</div>
            <a class="rm" href="#" data-mi="rm" data-i="${i}">移除</a>
            <div class="qrow">
              <span class="ql">數量:</span>
              <div class="mi-cq" data-i="${i}"><button type="button" data-mi="dec" aria-label="減少">−</button><span>${c.qty}</span><button type="button" data-mi="inc" aria-label="增加">+</button></div>
            </div>
          </div>
        </div>`;
    });
    box.innerHTML = items
      ? `<div class="mi-clist">${items}</div>
         <div class="mi-crule"></div>
         <div class="mi-csum">
           <div class="tt">合計:${fmt(total)}</div>
           <button type="button" class="mi-btn green${btnImg(IMG.btnBuy)}" id="mi-checkout">嚴肅結帳</button>
         </div>`
      : `<div class="mi-empty"><p>購物車是空的</p><a class="mi-btn green" href="index.html#m-all">去逛逛</a></div>`;
    loadSlots(box);
  }
  // 注意：這裡用 data-mi，不是 data-act。cart.js 會處理所有 data-act 的點擊，
  // 用 data-act 會和手機版重複處理，造成數量重新整理後倒退。
  function cartBind() {
    cartRender();
    host.addEventListener("click", (e) => {
      const t = e.target.closest("#mi-cartbox [data-mi]");
      if (t) {
        e.preventDefault();
        const i = +(t.dataset.i ?? t.closest("[data-i]").dataset.i), act = t.dataset.mi;
        if (act === "inc") cart[i].qty++;
        if (act === "dec") cart[i].qty = Math.max(1, cart[i].qty - 1);
        if (act === "rm") cart.splice(i, 1);
        writeCart(cart); cartRender();
      }
      if (e.target.closest("#mi-checkout")) { e.preventDefault(); alert("嚴肅結帳中…（此處可串接你的結帳流程）"); }
    });
  }

  /* ---------- 登入 / 註冊 ---------- */
  const formPage = (crumbItems, ttl, fields, extra, submit, link) => `
    <div class="mi-main">
      ${crumb(crumbItems)}
      ${title(ttl)}
      <div class="m-wood"><div class="in">
        <form class="mi-form" id="mi-form" autocomplete="on">
          ${fields.map(([id, label, type]) => `<div class="mi-field"><label for="${id}">${label}</label><input id="${id}" type="${type || "text"}" required></div>`).join("")}
          ${extra || ""}
          <button type="submit" class="mi-btn green">${submit}</button>
          ${link}
        </form>
      </div></div>
    </div>`;
  const loginPage = () => formPage([["登入"]], "登入",
    [["mi-u", "用戶名稱"], ["mi-p", "密碼", "password"]],
    `<label class="mi-check"><input type="checkbox" id="mi-rm">記住我</label>`,
    "登入", `<a class="mi-link" href="register.html">還沒有帳號？註冊新帳號</a>`);
  const registerPage = () => formPage([["登入", "login.html"], ["註冊新帳號"]], "註冊新帳號",
    [["mi-r1", "用戶名稱"], ["mi-r2", "電子信箱", "email"], ["mi-r3", "密碼", "password"], ["mi-r4", "確認密碼", "password"]],
    "", "註冊", `<a class="mi-link" href="login.html">已經有帳號？前往登入</a>`);

  /* ---------- 藥師介紹 ---------- */
  function pharmacistPage() {
    const key = new URLSearchParams(location.search).get("id");
    const p = PHARMACISTS[key] || PHARMACISTS.si;
    const [, , w, h] = p.card;
    document.title = p.title + "｜三位一體♡藥理循環";
    const [role, name] = p.title.includes("—") ? p.title.split("—") : ["藥理循環の特聘藥師", p.title];
    const cur = key === "cheng3" ? "li3" : PHARMACISTS[key] ? key : "si";
    const chip = (k) => `<a class="${k === cur ? "on" : ""}" href="pharmacist.html?id=${k}">${PHARMACISTS[k].title.split("—").pop()}</a>`;
    return `
      <div class="mi-main">
        ${crumb([["藥師介紹"], [name]])}
        <header class="mi-ph-head"><small>${role}</small><h1>${name}</h1></header>
        <div class="m-wood mi-phcard"><div class="in"><div class="mi-pcard img contain nofx" style="aspect-ratio:${w}/${h}" data-img="${p.img}"></div></div></div>
        <nav class="mi-chips"><span class="lb">藥師介紹</span><div class="row">${["li3", "jie", "si"].map(chip).join("")}</div></nav>
      </div>`;
  }

  function pharmacistBind() {       // 藥師證依各自圖片的比例排，不會因為尺寸不同而位置不同
    const el = host.querySelector(".mi-pcard");
    const key = new URLSearchParams(location.search).get("id");
    const p = PHARMACISTS[key] || PHARMACISTS.si;
    const im = new Image();
    im.onload = () => { if (el && im.naturalWidth) el.style.aspectRatio = im.naturalWidth + " / " + im.naturalHeight; };
    im.src = p.img;
  }

  /* ---------- 組裝 ---------- */
  const PAGES = { product: [productPage, productBind], cart: [cartPage, cartBind], login: [loginPage, () => formBind("login")], register: [registerPage, () => formBind("register")], pharmacist: [pharmacistPage, pharmacistBind] };
  function formBind(kind) {
    $("#mi-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (kind === "register" && $("#mi-r3").value !== $("#mi-r4").value) return alert("兩次密碼不一致");
      alert(kind === "login" ? "登入送出（此處可串接你的後端）" : "註冊送出（此處可串接你的後端）");
    });
  }

  let done = false;
  function ensure() {
    applyMode();
    if (done || !isMobile()) return;
    const def = PAGES[page];
    if (!def) { console.warn("[手機版] 不認得的頁面：#mstage 的 data-page 要是 product / cart / login / register / pharmacist"); return; }
    done = true;
    host.innerHTML = header() + def[0]() + footer();
    loadSlots(host);              // 導覽列、頁尾、頁面內容的圖片（購物車的商品圖在 cartRender 裡另外載入）
    if (def[1]) def[1]();
    $("#mi-rope").addEventListener("click", () => toggleMenu());
    console.log("[手機版] 已啟用：" + page + "（目前寬度 " + innerWidth + "px）");
  }
  const start = () => { ensure(); mq.addEventListener("change", ensure); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();