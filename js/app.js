/* ==========================================================
   WISPER COLLECTIONS - APP
   Hash-routed single page site. No build step, no dependencies.
   Routes: #/  #/glass  #/watches  #/product/<id>  #/search/<q>
           #/about  #/contact  #/checkout  #/order-placed
   ========================================================== */
(function () {
  "use strict";
  const PRODUCTS = [...GLASS_PRODUCTS, ...WATCH_PRODUCTS];

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => CONFIG.currency + Number(n).toLocaleString(CONFIG.locale);
  const currentPrice = (p) => Number(p.afterPrice ?? p.price);
  const priceMarkup = (p, className) => `<span class="${className} price-pair"><del>${money(p.beforePrice)}</del><strong>${money(currentPrice(p))}</strong></span>`;
  const linePriceMarkup = (p, qty, className) => `<span class="${className} price-pair"><del>${money(p.beforePrice * qty)}</del><strong>${money(currentPrice(p) * qty)}</strong></span>`;
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const catLabel = (c) => (c === "glass" ? "Glass" : "Wristwatch");
  const catRoute = (c) => (c === "glass" ? "#/glass" : "#/watches");
  const isDark = (p) => p.category === "watch";
  const img = (src, alt, extra = "") => `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" ${extra}>`;
  const genderLabel = (p) => {
    if (p.category !== "watch") return "";
    const labels = { all: "All genders", male: "Male", female: "Female", couples: "Couples" };
    const label = labels[p.gender] || "All genders";
    return p.gender === "couples" && p.couplesRatio ? `${label} · ${esc(p.couplesRatio)}` : label;
  };

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable: cart lives in memory only */ } }
  };

  /* ---------- cart ---------- */
  let cart = store.get("wisper_cart", []).filter((l) => byId(l.id)).reduce((items, savedLine) => {
    const line = items.find((item) => item.id === savedLine.id);
    if (line) line.qty += savedLine.qty;
    else items.push({ id: savedLine.id, qty: savedLine.qty });
    return items;
  }, []);
  const saveCart = () => { store.set("wisper_cart", cart); renderCart(); };
  const cartCount = () => cart.reduce((n, l) => n + l.qty, 0);
  const cartTotal = () => cart.reduce((n, l) => n + l.qty * currentPrice(byId(l.id)), 0);

  function addToCart(id, qty) {
    const p = byId(id);
    const line = cart.find((l) => l.id === id);
    if (line) line.qty += qty; else cart.push({ id, qty });
    saveCart();
    toast(`${p.name} added to your bag`);
  }
  function changeQty(i, d) {
    if (!cart[i]) return;
    cart[i].qty += d;
    if (cart[i].qty < 1) cart.splice(i, 1);
    saveCart();
  }

  function renderCart() {
    const n = cartCount();
    const badge = $("#cartCount");
    badge.textContent = n; badge.hidden = n === 0;
    $("#cartBtn").setAttribute("aria-label", `Open shopping bag, ${n} item${n === 1 ? "" : "s"}`);

    const body = $("#cartBody"), foot = $("#cartFoot");
    if (!cart.length) {
      body.innerHTML = `<div class="cart-empty"><p>Your bag is empty.</p>
        <a class="btn btn-ghost" href="#/glass" data-close-cart>Shop glass</a>
        <a class="btn btn-ghost" href="#/watches" data-close-cart>Shop wristwatches</a></div>`;
      foot.innerHTML = "";
      return;
    }
    body.innerHTML = cart.map((l, i) => {
      const p = byId(l.id);
      return `<div class="line">
        <a href="#/product/${p.id}" data-close-cart>${img(p.image, p.name)}</a>
        <div>
          <div class="top"><div><h3>${esc(p.name)}</h3></div>
            ${linePriceMarkup(p, l.qty, "amt")}</div>
          <div class="bottom">
            <div class="qty" role="group" aria-label="Quantity">
              <button type="button" data-cart-dec="${i}" aria-label="Decrease quantity">−</button>
              <output>${l.qty}</output>
              <button type="button" data-cart-inc="${i}" aria-label="Increase quantity">+</button>
            </div>
            <button class="rm" type="button" data-cart-rm="${i}">Remove</button>
          </div>
        </div></div>`;
    }).join("");
    foot.innerHTML = `<div class="subtotal"><span>Subtotal</span><span>${money(cartTotal())}</span></div>
      <p class="drawer-note">Delivery is arranged after you place your order.</p>
      <a class="btn btn-block" href="#/checkout" data-close-cart>Checkout</a>
      <button class="btn btn-ghost btn-block" type="button" data-close-cart>Continue shopping</button>`;
  }

  /* ---------- drawer / scrim ---------- */
  const drawer = $("#cartDrawer"), scrim = $("#scrim");
  let lastFocus = null;
  function openCart() {
    closeSearch(); closeMenu();
    lastFocus = document.activeElement;
    scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add("show"));
    drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $("#cartClose").focus();
  }
  function closeCart() {
    if (!drawer.classList.contains("open")) return;
    drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true");
    scrim.classList.remove("show"); setTimeout(() => { scrim.hidden = true; }, 300);
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- mobile menu ---------- */
  const menuBtn = $("#menuBtn"), nav = $("#primaryNav");
  function closeMenu() { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) closeSearch();
  });

  /* ---------- search ---------- */
  const searchPanel = $("#searchPanel"), searchInput = $("#searchInput"), searchBtn = $("#searchBtn");
  function openSearch() {
    closeMenu();
    searchPanel.hidden = false; searchBtn.setAttribute("aria-expanded", "true");
    searchInput.focus();
  }
  function closeSearch() {
    if (searchPanel.hidden) return;
    searchPanel.hidden = true; searchBtn.setAttribute("aria-expanded", "false");
    searchInput.value = ""; $("#searchResults").innerHTML = "";
  }
  function findProducts(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return PRODUCTS.filter((p) => {
      const hay = [p.name, p.short, p.description, catLabel(p.category), p.category === "watch" ? "watch watches wristwatch" : "glasses eyewear frame"]
        .concat(p.gender || "", p.couplesRatio || "").join(" ").toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }
  searchBtn.addEventListener("click", () => (searchPanel.hidden ? openSearch() : closeSearch()));
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim(), box = $("#searchResults");
    if (!q) { box.innerHTML = ""; return; }
    const hits = findProducts(q);
    if (!hits.length) { box.innerHTML = `<p class="search-empty">No products match “${esc(q)}”. Try “round”, “leather” or “gold”.</p>`; return; }
    box.innerHTML = hits.slice(0, 5).map((p) => `<a class="search-hit" href="#/product/${p.id}" data-close-search>
        ${img(p.image, "")}<div><div class="sh-name">${esc(p.name)}</div><div class="sh-cat">${catLabel(p.category)}</div></div>
        ${priceMarkup(p, "sh-price")}</a>`).join("") +
      (hits.length > 5 ? `<p class="search-all"><a href="#/search/${encodeURIComponent(q)}" data-close-search>See all ${hits.length} results</a></p>` : "");
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (q) { location.hash = "#/search/" + encodeURIComponent(q); closeSearch(); }
  });

  /* ---------- view fragments ---------- */
  function giftRevealStage(p) {
    return `<div class="gift-reveal-stage" data-gift-reveal style="--gift-reveal:50%">
      <img class="gift-underlay" src="${esc(p.giftImage)}" alt="Gift included with ${esc(p.name)}" loading="eager">
      <img class="gift-cover" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">
      <span class="product-gift-badge">Gift included</span>
      <button class="gift-reveal-handle" type="button" role="slider" aria-label="Drag to reveal the gift for ${esc(p.name)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50% of gift revealed" tabindex="0">
        <span class="gift-handle-grip" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m8 7-4 5 4 5M16 7l4 5-4 5M4 12h16"/></svg>
        </span>
      </button>
    </div>`;
  }

  function productMedia(p, mediaClass) {
    if (p.gift && p.giftImage) {
      return `<div class="${mediaClass} gift-media">
        ${giftRevealStage(p)}
        <a class="gift-media-link" href="#/product/${p.id}" aria-label="View ${esc(p.name)}"></a>
      </div>`;
    }
    return `<a class="${mediaClass}" href="#/product/${p.id}" aria-label="${esc(p.name)}">
      ${img(p.image, p.name)}
      ${p.gift ? `<span class="product-gift-badge">Gift included</span>` : ""}
    </a>`;
  }

  function card(p) {
    return `<article class="card ${isDark(p) ? "dark" : ""}">
      ${productMedia(p, "ph")}
      <h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
      <div class="row"><p class="short">${esc(p.short)}</p>${priceMarkup(p, "price")}</div>
      ${p.category === "watch" ? `<p class="card-gender">${genderLabel(p)}</p>` : ""}
      <div class="actions">
        <a class="btn btn-ghost btn-sm" href="#/product/${p.id}">View product</a>
        <button class="btn btn-sm" type="button" data-add="${p.id}">Add to cart</button>
      </div></article>`;
  }

  /* ---------- views ---------- */
  function viewHome() {
    const glasses = PRODUCTS.filter((p) => p.category === "glass").slice(0, 3);
    const watches = PRODUCTS.filter((p) => p.category === "watch").slice(0, 3);
    return `
    <section class="hero-watch" aria-label="Wisper Watches">
      <div class="hw-copy">
        <h1>Wisper Watches</h1>
        <p>More than time.</p>
        <a class="btn" href="#/watches">Explore Watches</a>
      </div>
      <div class="hw-img"><img src="${IMAGES.heroWatch}" alt="A man wearing a Wisper wristwatch" fetchpriority="high"></div>
    </section>

    <section class="hero-glass" aria-label="Wisper Glass">
      <img src="${IMAGES.heroGlasses}" alt="A person wearing Wisper glasses" fetchpriority="high">
      <div class="hero-copy">
        <h1>Wisper Glass</h1>
        <p>See the world in style.</p>
        <a class="btn btn-light" href="#/glass">Explore Glasses</a>
      </div>
    </section>

    <section class="plinth-section" aria-labelledby="plinthTitle">
      <div class="wrap">
        <div class="plinth-head">
          <div><h2 id="plinthTitle">From the watch collection</h2><p>Explore the collection and open any watch to see its details.</p></div>
          <a class="link" href="#/watches">View all watches</a>
        </div>
        <div class="plinths">
          ${watches.map((p) => `<article class="plinth">
            ${productMedia(p, "stage")}
            <div class="info"><div><h3>${esc(p.name)}</h3><p class="short">${esc(p.short)}</p></div>${priceMarkup(p, "price")}</div>
            <p class="card-gender">${genderLabel(p)}</p>
            <div class="actions"><a class="btn btn-ghost btn-sm" href="#/product/${p.id}">View product</a><button class="btn btn-sm" type="button" data-add="${p.id}">Add to cart</button></div>
          </article>`).join("")}
        </div>
      </div>
    </section>

    <section class="case-section" aria-labelledby="caseTitle">
      <div class="wrap">
        <div class="case-head">
          <div><h2 id="caseTitle">From the glass collection</h2><p>Frames in the display case. Open any frame for its details.</p></div>
          <a class="link" href="#/glass">View all glasses</a>
        </div>
        <div class="case"><div class="case-inner">
          ${glasses.map((p) => `<article class="case-slot">
            ${productMedia(p, "ph")}
            <div><h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3><div class="meta">${priceMarkup(p, "price")}</div></div></article>`).join("")}
        </div></div>
      </div>
    </section>`;
  }

  const CAT_COPY = {
    glass: { title: "Glass", text: "Frames for every face, from fine metal to heavy acetate." },
    watch: { title: "Wristwatch", text: "Watches for daily wear and for the occasions in between." }
  };
  let sortMode = "featured";
  function sorted(list) {
    const l = list.slice();
    if (sortMode === "low") l.sort((a, b) => currentPrice(a) - currentPrice(b));
    else if (sortMode === "high") l.sort((a, b) => currentPrice(b) - currentPrice(a));
    else if (sortMode === "name") l.sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }
  function viewCatalogue(cat) {
    const c = CAT_COPY[cat];
    const genderFilters = cat === "watch" ? `<div class="gender-filters" role="group" aria-label="Filter watches by gender">
      <button type="button" data-gender-filter="all" aria-pressed="true">All</button>
      <button type="button" data-gender-filter="male" aria-pressed="false">Male</button>
      <button type="button" data-gender-filter="female" aria-pressed="false">Female</button>
      <button type="button" data-gender-filter="couples" aria-pressed="false">Couples</button>
    </div>` : "";
    return `
    <div class="page-head"><div class="wrap">
      <div class="page-head-main"><div><h1>${c.title}</h1><p>${c.text}</p></div>${genderFilters}</div>
      <div class="sort"><label for="sortSel">Sort by</label>
        <select id="sortSel">
          <option value="featured">Featured</option><option value="low">Price, low to high</option>
          <option value="high">Price, high to low</option><option value="name">Name</option>
        </select></div>
    </div></div>
    <div class="wrap"><p class="notice">${esc(CONFIG.sampleNotice)}</p>
      <div class="grid" id="catGrid" data-cat="${cat}">${sorted(PRODUCTS.filter((p) => p.category === cat)).map(card).join("")}</div></div>`;
  }

  function productGallery(p) {
    const dark = isDark(p) ? "dark" : "";
    if (p.gift && p.giftImage) return `<div class="gallery gift-gallery ${dark}">${giftRevealStage(p)}</div>`;
    return `<div class="gallery ${dark}">${img(p.image, p.name, 'loading="eager"').replace('loading="lazy" loading="eager"', 'loading="eager"')}</div>`;
  }

  function viewProduct(id) {
    const p = byId(id);
    if (!p) return viewNotFound();
    const related = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
    return `
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><a href="${catRoute(p.category)}">${catLabel(p.category)}</a><span>/</span>${esc(p.name)}</nav>
      <div class="product" data-product="${p.id}">
        ${productGallery(p)}
        <div class="detail">
          <h1>${esc(p.name)}</h1>
          ${priceMarkup(p, "p-price")}
          <p class="p-desc">${esc(p.description)}</p>
          ${p.category === "watch" ? `<p class="product-gender">${genderLabel(p)}</p>` : ""}
          <div class="field"><div class="field-label">Quantity</div>
            <div class="qty" role="group" aria-label="Quantity">
              <button type="button" id="qDec" aria-label="Decrease quantity">−</button><output id="qVal">1</output><button type="button" id="qInc" aria-label="Increase quantity">+</button>
            </div></div>
          <div class="buy"><button class="btn btn-block" type="button" id="addDetail">Add to cart</button>
            <p class="form-note">${esc(CONFIG.sampleNotice)}</p></div>
        </div>
      </div>
    </div>
    <section class="related"><div class="wrap"><h2>More from ${p.category === "glass" ? "glass" : "wristwatch"}</h2>
      <div class="grid">${related.map(card).join("")}</div></div></section>`;
  }

  function viewSearch(q) {
    const hits = findProducts(q);
    return `<div class="page-head"><div class="wrap"><div><h1>Search</h1>
      <p>${hits.length} result${hits.length === 1 ? "" : "s"} for “${esc(q)}”</p></div></div></div>
      <div class="wrap">${hits.length ? `<div class="grid">${hits.map(card).join("")}</div>` :
      `<div class="empty"><h2>No matches</h2><p>Check the spelling, or browse a category instead.</p>
        <a class="btn" href="#/glass">Shop glass</a> <a class="btn btn-ghost" href="#/watches">Shop wristwatches</a></div>`}</div>`;
  }

  function viewAbout() {
    return `<div class="wrap prose-page"><div class="about-grid">
      <div><h1>About Wisper Collections</h1>
        <div class="about-cats">
          <a href="#/glass"><h3>Glass</h3><p>Eyewear frames</p></a>
          <a href="#/watches"><h3>Wristwatch</h3><p>Watches for every day</p></a>
        </div></div>
      <div class="about-body">
        <p>Wisper Collections brings together eyewear and wristwatches selected for personal style and everyday wear. Explore frames in a range of shapes and finishes, alongside watches chosen to make a statement or complement your daily look.</p>
        <p>Browse each collection to see product details and pricing. Selected pieces include a complimentary gift, with a preview available on the product image. Orders are placed directly with our team through WhatsApp, so we can follow up about your order and delivery.</p>
        <div class="about-glow">
          <h2>Discover Wisper's Glow</h2>
          <p>Wisper is also home to a cream collection. Explore Wisper's Glow for more.</p>
          <a class="btn" href="https://wispersglow.onrender.com/" target="_blank" rel="noopener noreferrer">Explore Wisper's Glow</a>
        </div>
        <a class="link about-contact" href="#/contact">Get in touch with Wisper Collections</a>
      </div></div></div>`;
  }

  function viewContact() {
    return `<div class="wrap prose-page"><div class="contact-grid">
      <div><h1>Contact</h1>
        <dl class="contact-list">
          <div><dt>Email</dt><dd><a class="link" href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a></dd></div>
          <div><dt>Phone</dt><dd><a href="tel:${esc(CONFIG.phone.replace(/\s/g, ""))}">${esc(CONFIG.phone)}</a></dd></div>
          <div><dt>Location</dt><dd>${esc(CONFIG.address)}</dd></div>
          <div><dt>Hours</dt><dd>${esc(CONFIG.hours)}</dd></div>
        </dl></div>
      <form class="stack" id="contactForm">
        <div class="two">
          <div class="f"><label for="cName">Name</label><input id="cName" required autocomplete="name"></div>
          <div class="f"><label for="cEmail">Email</label><input id="cEmail" type="email" required autocomplete="email"></div>
        </div>
        <div class="f"><label for="cSubject">Subject</label>
          <select id="cSubject"><option>Product question</option><option>Order enquiry</option><option>Other</option></select></div>
        <div class="f"><label for="cMsg">Message</label><textarea id="cMsg" required></textarea></div>
        <button class="btn" type="submit">Send message</button>
        <p class="form-note">This opens your email app with the message ready to send.</p>
      </form></div></div>`;
  }

  function viewCheckout() {
    if (!cart.length) return `<div class="wrap"><div class="empty"><h2>Your bag is empty</h2><p>Add something to your bag before checking out.</p>
      <a class="btn" href="#/glass">Shop glass</a> <a class="btn btn-ghost" href="#/watches">Shop wristwatches</a></div></div>`;
    return `<div class="wrap prose-page"><div class="checkout">
      <div><h1>Checkout</h1>
        <form class="stack" id="checkoutForm">
          <div class="two">
            <div class="f"><label for="oName">Full name</label><input id="oName" required autocomplete="name"></div>
            <div class="f"><label for="oPhone">Phone</label><input id="oPhone" type="tel" required autocomplete="tel"></div>
          </div>
          <div class="f"><label for="oEmail">Email</label><input id="oEmail" type="email" required autocomplete="email"></div>
          <div class="f"><label for="oAddr">Delivery address</label><textarea id="oAddr" required autocomplete="street-address" style="min-height:96px"></textarea></div>
          <div class="f"><label for="oNote">Order note (optional)</label><input id="oNote"></div>
          <button class="btn" type="submit">Place order via WhatsApp</button>
          <p class="form-note">Your order details will be prepared in WhatsApp. Review the message and send it to confirm your order.</p>
        </form></div>
      <aside class="summary"><h2>Order summary</h2>
        ${cart.map((l) => { const p = byId(l.id); return `<div class="sum-line">${img(p.image, "")}<div>${esc(p.name)}<small>Qty ${l.qty}</small></div>${linePriceMarkup(p, l.qty, "sum-price")}</div>`; }).join("")}
        <div class="sum-total"><span>Subtotal</span><span>${money(cartTotal())}</span></div>
      </aside></div></div>`;
  }

  function viewDone(ref) {
    return `<div class="wrap"><div class="done"><h1>Order placed</h1>
      <p>Thank you. Your order has been recorded and the team will contact you to confirm delivery and payment.</p>
      <div class="ref">Order ${esc(ref || "")}</div>
      <p>Keep this reference for any questions about your order.</p>
      <a class="btn" href="#/">Back to home</a></div></div>`;
  }

  function viewNotFound() {
    return `<div class="wrap"><div class="empty"><h2>Page not found</h2><p>The page you asked for does not exist.</p>
      <a class="btn" href="#/">Go to home</a></div></div>`;
  }

  let recommendationPopup;
  let recommendationReturnFocus;
  let recommendationTimer;
  const RECOMMENDATION_INTERVAL = 3 * 60 * 1000;
  const RECOMMENDATION_LAST_SHOWN_KEY = "wisper_for_you_last_shown_at";

  function rememberRecommendationTime() {
    try {
      sessionStorage.setItem(RECOMMENDATION_LAST_SHOWN_KEY, String(Date.now()));
    } catch (error) {
      // The recommendation schedule remains active for this page load.
    }
  }

  function scheduleRecommendationPopup(delay) {
    clearTimeout(recommendationTimer);
    recommendationTimer = setTimeout(() => {
      rememberRecommendationTime();
      recommendationReturnFocus = document.activeElement;
      recommendationPopup.hidden = false;
      document.body.classList.add("recommendation-open");
      $(".recommendation-close", recommendationPopup).focus();
    }, delay);
  }

  function closeRecommendationPopup() {
    if (!recommendationPopup || recommendationPopup.hidden) return;
    recommendationPopup.hidden = true;
    document.body.classList.remove("recommendation-open");
    if (recommendationReturnFocus && recommendationReturnFocus.isConnected) recommendationReturnFocus.focus();
    rememberRecommendationTime();
    scheduleRecommendationPopup(RECOMMENDATION_INTERVAL);
  }

  function initRecommendationPopup() {
    const glass = PRODUCTS.filter((p) => p.category === "glass");
    const watches = PRODUCTS.filter((p) => p.category === "watch");
    const featured = Math.random() < 0.5 && glass.length && watches.length
      ? [
          glass[Math.floor(Math.random() * glass.length)],
          watches[Math.floor(Math.random() * watches.length)]
        ]
      : [PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)]];
    const popup = document.createElement("div");
    popup.className = "recommendation-backdrop";
    popup.id = "recommendationPopup";
    popup.hidden = true;
    popup.innerHTML = `<section class="recommendation-modal" role="dialog" aria-modal="true" aria-labelledby="recommendationTitle" tabindex="-1">
      <button class="recommendation-close" type="button" aria-label="Close recommendations">&times;</button>
      <p class="recommendation-eyebrow">Picked for you</p>
      <h2 id="recommendationTitle">For You</h2>
      <div class="recommendation-products">
        ${featured.map((p) => `<a class="recommendation-product" href="#/product/${p.id}" data-recommendation-link>
          <div class="recommendation-image">
            ${img(p.image, p.name).replace('loading="lazy"', 'loading="eager"')}
            <span>For You</span>
          </div>
          <h3>${esc(p.name)}</h3>
          ${priceMarkup(p, "recommendation-price")}
          <span class="recommendation-view">Discover this piece</span>
        </a>`).join("")}
      </div>
    </section>`;
    document.body.appendChild(popup);
    recommendationPopup = popup;
    popup.addEventListener("click", (event) => {
      if (event.target === popup) closeRecommendationPopup();
    });
    $(".recommendation-close", popup).addEventListener("click", closeRecommendationPopup);

    let delay = 10000;
    try {
      const lastShown = Number(sessionStorage.getItem(RECOMMENDATION_LAST_SHOWN_KEY));
      if (lastShown > 0) delay = Math.max(0, RECOMMENDATION_INTERVAL - (Date.now() - lastShown));
    } catch (error) {
      // Use the initial delay when browser privacy settings block session storage.
    }
    scheduleRecommendationPopup(delay);
  }

  /* ---------- router ---------- */
  const main = $("#main");
  function route() {
    const hash = location.hash || "#/";
    const parts = hash.replace(/^#\/?/, "").split("/");
    const name = parts[0] || "home", arg = decodeURIComponent(parts.slice(1).join("/"));
    let html, title = CONFIG.brand, active = name;

    switch (name) {
      case "home": html = viewHome(); break;
      case "glass": html = viewCatalogue("glass"); title = "Glass | " + CONFIG.brand; break;
      case "watches": html = viewCatalogue("watch"); title = "Wristwatch | " + CONFIG.brand; break;
      case "product": { const p = byId(arg); html = viewProduct(arg); if (p) { title = p.name + " | " + CONFIG.brand; active = p.category === "glass" ? "glass" : "watches"; } break; }
      case "search": html = viewSearch(arg); title = "Search | " + CONFIG.brand; active = ""; break;
      case "about": html = viewAbout(); title = "About | " + CONFIG.brand; break;
      case "contact": html = viewContact(); title = "Contact | " + CONFIG.brand; break;
      case "checkout": html = viewCheckout(); title = "Checkout | " + CONFIG.brand; active = ""; break;
      case "order-placed": html = viewDone(arg); title = "Order placed | " + CONFIG.brand; active = ""; break;
      default: html = viewNotFound(); active = "";
    }
    main.innerHTML = html;
    document.title = title;
    $$("#primaryNav a").forEach((a) => a.classList.toggle("active", a.dataset.route === active));
    closeMenu(); closeCart();
    window.scrollTo(0, 0);
    bindView(name, arg);
  }

  function bindGiftRevealStages(root) {
    $$("[data-gift-reveal]", root).forEach((stage, index) => {
      if (stage.dataset.giftBound) return;
      stage.dataset.giftBound = "true";
      const handle = $(".gift-reveal-handle", stage);
      let value = 50;
      let pointerId = null;
      let interacted = false;
      let autoRevealTimer;

      const setValue = (next) => {
        value = Math.max(0, Math.min(100, next));
        stage.style.setProperty("--gift-reveal", `${value}%`);
        handle.setAttribute("aria-valuenow", String(value));
        handle.setAttribute("aria-valuetext", value === 0 ? "Gift fully revealed" : value === 100 ? "Gift hidden" : `${100 - value}% of gift revealed`);
      };
      const stopAutoReveal = () => {
        interacted = true;
        clearTimeout(autoRevealTimer);
      };
      const moveHandle = (event) => {
        const bounds = stage.getBoundingClientRect();
        setValue(((event.clientX - bounds.left) / bounds.width) * 100);
      };

      handle.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        stopAutoReveal();
        pointerId = event.pointerId;
        stage.classList.add("is-dragging");
        handle.setPointerCapture(pointerId);
        moveHandle(event);
      });
      handle.addEventListener("pointermove", (event) => {
        if (event.pointerId === pointerId) moveHandle(event);
      });
      const endDrag = (event) => {
        if (event.pointerId !== pointerId) return;
        pointerId = null;
        stage.classList.remove("is-dragging");
        if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      };
      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);
      handle.addEventListener("keydown", (event) => {
        const steps = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10, Home: -100, End: 100 };
        if (!(event.key in steps)) return;
        event.preventDefault();
        stopAutoReveal();
        setValue(event.key === "Home" ? 0 : event.key === "End" ? 100 : value + steps[event.key]);
      });

      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        autoRevealTimer = setTimeout(() => {
          if (interacted || !stage.isConnected) return;
          setValue(0);
          setTimeout(() => {
            if (!interacted && stage.isConnected) setValue(50);
          }, 2800);
        }, 5000 + index * 300);
      }
    });
  }

  function bindView(name, arg) {
    bindGiftRevealStages(main);
    if (name === "glass" || name === "watches") {
      const sel = $("#sortSel"); sel.value = sortMode;
      const grid = $("#catGrid");
      let genderMode = "all";
      const renderGrid = () => {
        const products = PRODUCTS.filter((p) => p.category === grid.dataset.cat &&
          (name !== "watches" || genderMode === "all" || p.gender === genderMode));
        grid.innerHTML = products.length
          ? sorted(products).map(card).join("")
          : `<div class="empty"><p>No watches in this group yet.</p></div>`;
        bindGiftRevealStages(grid);
      };
      sel.addEventListener("change", () => {
        sortMode = sel.value;
        renderGrid();
      });
      $$("[data-gender-filter]").forEach((button) => {
        button.addEventListener("click", () => {
          genderMode = button.dataset.genderFilter;
          $$("[data-gender-filter]").forEach((filter) => {
            filter.setAttribute("aria-pressed", String(filter === button));
          });
          renderGrid();
        });
      });
    }
    if (name === "product" && byId(arg)) {
      let qty = 1;
      const out = $("#qVal");
      $("#qDec").addEventListener("click", () => { qty = Math.max(1, qty - 1); out.textContent = qty; });
      $("#qInc").addEventListener("click", () => { qty = Math.min(99, qty + 1); out.textContent = qty; });
      $("#addDetail").addEventListener("click", () => {
        addToCart(arg, qty);
        openCart();
      });
    }
    if (name === "contact") {
      $("#contactForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const subj = $("#cSubject").value, n = $("#cName").value.trim(), em = $("#cEmail").value.trim(), m = $("#cMsg").value.trim();
        const body = `${m}\n\nFrom: ${n} (${em})`;
        location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subj + " - " + CONFIG.brand)}&body=${encodeURIComponent(body)}`;
        toast("Opening your email app");
      });
    }
    if (name === "checkout" && cart.length) {
      $("#checkoutForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const orderLines = cart.map((l) => `- ${byId(l.id).name} x${l.qty} - ${money(currentPrice(byId(l.id)) * l.qty)}`).join("\n");
        const message = [
          `Hello ${CONFIG.brand}, I would like to place an order:`,
          "",
          orderLines,
          "",
          `Subtotal: ${money(cartTotal())}`,
          `Gift: ${cart.some((l) => byId(l.id).gift) ? "Included (one per order)" : "None"}`,
          "",
          `Name: ${$("#oName").value.trim()}`,
          `Phone: ${$("#oPhone").value.trim()}`,
          `Email: ${$("#oEmail").value.trim()}`,
          `Delivery address: ${$("#oAddr").value.trim()}`,
          `Order note: ${$("#oNote").value.trim() || "None"}`
        ].join("\n");
        const whatsappNumber = CONFIG.phone.replace(/\D/g, "");
        location.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
      });
    }
  }

  /* ---------- global events ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-recommendation-link]")) closeRecommendationPopup();
    const add = t.closest("[data-add]");
    if (add) { addToCart(add.dataset.add, 1); openCart(); return; }
    if (t.closest("#cartBtn")) { openCart(); return; }
    if (t.closest("#cartClose") || t.closest("#scrim") || t.closest("[data-close-cart]")) { closeCart(); return; }
    if (t.closest("[data-close-search]")) { closeSearch(); return; }
    const inc = t.closest("[data-cart-inc]"), dec = t.closest("[data-cart-dec]"), rm = t.closest("[data-cart-rm]");
    if (inc) changeQty(+inc.dataset.cartInc, 1);
    else if (dec) changeQty(+dec.dataset.cartDec, -1);
    else if (rm) { const i = +rm.dataset.cartRm; if (cart[i]) { cart.splice(i, 1); saveCart(); } }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeCart(); closeSearch(); closeMenu(); closeRecommendationPopup(); }
  });
  // Close the search panel and menu when clicking outside the header
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#siteHeader")) { closeSearch(); closeMenu(); }
  });
  // Missing images: hide the broken icon and let the neutral background show
  document.addEventListener("error", (e) => {
    if (e.target.tagName === "IMG") e.target.classList.add("img-missing");
  }, true);
  window.addEventListener("hashchange", route);
  // Keep cart in sync across tabs
  window.addEventListener("storage", (e) => { if (e.key === "wisper_cart") { cart = store.get("wisper_cart", []).filter((l) => byId(l.id)); renderCart(); } });

  /* ---------- footer + boot ---------- */
  $("#year").textContent = "© " + new Date().getFullYear() + " " + CONFIG.brand;
  $("#footerContact").innerHTML = `<h4>Contact</h4><a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a><p>${esc(CONFIG.address)}</p><p>${esc(CONFIG.hours)}</p>`;
  renderCart();
  route();
  initRecommendationPopup();
})();
