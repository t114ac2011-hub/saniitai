/* 商品詳情頁：?id=01 ~ 18 */
(function () {
  const params = new URLSearchParams(location.search);
  const id = PRODUCTS[params.get("id")] ? params.get("id") : "06";
  const p = PRODUCTS[id];
  document.title = `${p.name}｜三位一體♡藥理循環`;

  /* 主圖 */
  const [x, y, w, h, r] = p.img;
  let imgs = "";
  if (p.base) imgs += `<div class="a img" style="--x:271;--y:374;--w:429;--h:398" data-img="images/p${id}.png"></div>`;
  imgs += `<div class="a img contain" style="--x:${x};--y:${y};--w:${w};--h:${h};--r:${r}deg" data-img="${productImg(id)}"></div>`;
  document.getElementById("pd-imgs").innerHTML = imgs;

  /* 右側文字（流式排列，起點對應 Figma 的商品名稱 y） */
  const col = document.getElementById("pd-col");
  col.style.top = `calc(${p.top} * var(--u))`;
  col.innerHTML = `
    <h1 class="pd-name">${p.name}</h1>
    <p class="pd-desc">${p.desc}</p>
    <p class="pd-price">${p.priceText}</p>
    <p class="pd-line">${CHECKOUT}</p>
    <p class="pd-line">${DELIVERY}</p>
    <p class="pd-line">${p.disc}</p>
    <div class="pd-qty">
      <span>數量:</span>
      <div class="qty"><button id="q-dec" aria-label="減少">−</button><span id="q-val">1</span><button id="q-inc" aria-label="增加">+</button></div>
    </div>`;

  /* 盲抽商品的 60x60 縮圖列 */
  if (p.thumbs) {
    let t = "";
    for (let i = 0; i < p.thumbs; i++) {
      t += `<div class="a img contain" style="--x:${793 + i * 60};--y:${p.thumbY || 683};--w:60;--h:60" data-img="images/商品/p${id}-${i + 1}.png"></div>`;
    }
    document.getElementById("pd-thumbs").innerHTML = t;
  }

  /* 數量 */
  let qty = 1;
  const val = document.getElementById("q-val");
  document.getElementById("q-dec").onclick = () => { qty = Math.max(1, qty - 1); val.textContent = qty; };
  document.getElementById("q-inc").onclick = () => { qty += 1; val.textContent = qty; };

  /* 加入購物車（存在 sessionStorage，cart.html 會讀取） */
  function addToCart() {
    let cart = [];
    try { cart = JSON.parse(sessionStorage.getItem("cart") || "[]"); } catch (e) {}
    const hit = cart.find((c) => c.id === id);
    if (hit) hit.qty += qty; else cart.push({ id, qty });
    sessionStorage.setItem("cart", JSON.stringify(cart));
  }
  document.getElementById("btn-add").onclick = () => {
    addToCart();
    const b = document.getElementById("btn-add");
    b.textContent = "已加入 ✓";
    setTimeout(() => (b.textContent = "加入購物車"), 1200);
  };
  document.getElementById("btn-buy").onclick = () => { addToCart(); location.href = "cart.html"; };

  loadSlots(document.getElementById("stage"));
})();
