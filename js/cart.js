/* 購物車
   - 資料存在 sessionStorage("cart")（只在這個分頁有效，關掉網頁就清空），格式 [{id:"16", qty:1}, ...]
   - 第一次打開（還沒加過任何商品）會放入 Figma 設計稿上的 5 件範例商品 */
(function () {
  const DEFAULT = [
    { id: "16", qty: 1 }, { id: "08", qty: 1 }, { id: "11", qty: 1 },
    { id: "17", qty: 3 }, { id: "18", qty: 1 },
  ];
  let cart;
  try { cart = JSON.parse(sessionStorage.getItem("cart")); } catch (e) {}
  if (!Array.isArray(cart)) cart = DEFAULT;

  const save = () => sessionStorage.setItem("cart", JSON.stringify(cart));
  const fmt = (n) => n.toLocaleString("en-US");
  const stage = document.getElementById("stage");

  function render() {
    const n = cart.length;
    const paperH = 128 + 236 * Math.max(n, 1) + 218;         // 5 件 => 1526（同 Figma）
    const frameH = paperH + 52;
    const stageH = 243 + frameH + 79 + 480;                    // 5 件 => 2380
    stage.style.setProperty("--H", stageH);

    const frame = document.getElementById("cart-frame");
    frame.style.height = `calc(${frameH} * var(--u))`;
    const paper = document.getElementById("cart-paper");
    paper.style.height = `calc(${paperH} * var(--u))`;

    const list = document.getElementById("cart-list");
    list.style.paddingTop = `calc(128 * var(--u))`;

    let html = "";
    let total = 0;
    cart.forEach((c, i) => {
      const p = PRODUCTS[c.id];
      if (!p) return;
      total += p.price * c.qty;
      html += `
      <div class="ci" style="top:calc(${128 + i * 236} * var(--u))">
        <a class="thumb img" href="product.html?id=${c.id}" data-img="${productImg(c.id)}" style="background-color:#dccfae"></a>
        <a class="nm" href="product.html?id=${c.id}">${p.name}</a>
        <div class="pr">${p.priceText}</div>
        <div class="ql">數量:</div>
        <div class="qty" data-i="${i}">
          <button data-act="dec" aria-label="減少">−</button><span>${c.qty}</span><button data-act="inc" aria-label="增加">+</button>
        </div>
        <a class="rm" href="#" data-act="rm" data-i="${i}">移除</a>
      </div>`;
    });
    if (!cart.length) html += `<div class="cart-empty">購物車是空的</div>`;

    const totalTop = 128 + 236 * Math.max(n, 1) + 45;
    html += `
      <div class="cart-total" style="top:calc(${totalTop + 10} * var(--u))">合計:${fmt(total)}</div>
      <a class="btn green" href="#" id="checkout" style="left:calc(786*var(--u));top:calc(${totalTop} * var(--u));width:calc(307*var(--u));height:calc(74*var(--u));font-size:calc(32*var(--u))">嚴肅結帳</a>`;
    list.innerHTML = html;
    loadSlots(list);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    e.preventDefault();
    const act = t.dataset.act;
    const i = +(t.dataset.i ?? t.closest(".qty")?.dataset.i);
    if (act === "inc") cart[i].qty++;
    if (act === "dec") cart[i].qty = Math.max(1, cart[i].qty - 1);
    if (act === "rm") cart.splice(i, 1);
    save();
    render();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("#checkout")) { e.preventDefault(); alert("嚴肅結帳中…（此處可串接你的結帳流程）"); }
  });

  render();
})();
