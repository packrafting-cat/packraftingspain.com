// Packrafting Spain – todo en el navegador, sin servidor.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = "prs-pedido";
  const EMAIL = () => window.SITE_EMAIL || "hola@packraftingspain.com";
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const euros = (n) => n == null ? "Consultar" :
    new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

  // --- Almacenamiento seguro (localStorage puede fallar) ---
  let memoria = [];
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return memoria; } };
  const guardar = (c) => { memoria = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} pintarContador(); };

  function pintarContador() {
    const n = leer().reduce((a, x) => a + x.cantidad, 0);
    $$("[data-cart-count]").forEach((el) => { el.textContent = n; n ? el.removeAttribute("data-empty") : el.setAttribute("data-empty", ""); });
  }

  function toast(html) {
    $(".toast")?.remove();
    const t = document.createElement("div");
    t.className = "toast"; t.innerHTML = html; t.setAttribute("role", "status");
    document.body.append(t);
    setTimeout(() => t.remove(), 3500);
  }

  // --- Menú móvil ---
  const toggle = $(".navtoggle"), nav = $("#nav");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
  });

  // --- Año en el pie ---
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // --- Galería de producto ---
  $$("[data-thumb]").forEach((b) => b.addEventListener("click", () => { $("[data-main]").src = b.dataset.thumb; }));

  // --- Añadir al pedido ---
  $$("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const p = JSON.parse(b.dataset.add);
    const qty = Math.max(1, parseInt($("[data-qty]")?.value, 10) || 1);
    const c = leer();
    const ex = c.find((x) => x.slug === p.slug);
    ex ? (ex.cantidad += qty) : c.push({ ...p, cantidad: qty });
    guardar(c);
    toast(`Añadido: ${esc(p.nombre)}<a href="/cart/">Ver pedido</a>`);
  }));

  // --- Filtro de la tienda ---
  const grid = $("[data-filter-grid]");
  if (grid) {
    let cat = new URLSearchParams(location.search).get("cat") || "";
    const q = $("[data-filter-q]");
    const aplicar = () => {
      const term = (q.value || "").trim().toLowerCase();
      let vis = 0;
      $$(".card", grid).forEach((c) => {
        const ok = (!cat || c.dataset.cat === cat) && (!term || c.dataset.name.includes(term));
        c.hidden = !ok; if (ok) vis++;
      });
      $("[data-filter-empty]").hidden = vis > 0;
      $$("[data-filter-cat]").forEach((b) => b.classList.toggle("is-on", b.dataset.filterCat === cat));
    };
    $$("[data-filter-cat]").forEach((b) => b.addEventListener("click", () => { cat = b.dataset.filterCat; aplicar(); }));
    q.addEventListener("input", aplicar);
    aplicar();
  }

  // --- Página del pedido ---
  const cartEl = $("[data-cart]");
  const pintarPedido = () => {
    const c = leer(), form = $("[data-order-form]");
    if (!c.length) {
      cartEl.innerHTML = `<p class="lead">Tu pedido está vacío. <a href="/shop/">Ir a la tienda</a></p>`;
      form.hidden = true; return;
    }
    const total = c.reduce((a, x) => a + (x.precio || 0) * x.cantidad, 0);
    const consultar = c.some((x) => x.precio == null);
    cartEl.innerHTML = `<table class="carttable"><thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th></th></tr></thead><tbody>${
      c.map((x, i) => `<tr><td><a href="/producto/${esc(x.slug)}/">${esc(x.nombre)}</a></td><td>${euros(x.precio)}</td>
        <td><input type="number" min="1" value="${x.cantidad}" data-i="${i}" aria-label="Cantidad"></td>
        <td><button data-del="${i}" aria-label="Quitar">×</button></td></tr>`).join("")
    }</tbody></table><p class="carttotal">Total orientativo: ${euros(total)}${consultar ? " + productos a consultar" : ""}</p>`;
    form.hidden = false;
    $$("[data-i]", cartEl).forEach((inp) => inp.addEventListener("change", () => {
      const c2 = leer(); c2[inp.dataset.i].cantidad = Math.max(1, parseInt(inp.value, 10) || 1); guardar(c2); pintarPedido();
    }));
    $$("[data-del]", cartEl).forEach((b) => b.addEventListener("click", () => {
      const c2 = leer(); c2.splice(b.dataset.del, 1); guardar(c2); pintarPedido();
    }));
  };
  if (cartEl) {
    pintarPedido();
    $("[data-order-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target), c = leer();
      const lineas = c.map((x) => `- ${x.cantidad} × ${x.nombre} (${euros(x.precio)})`).join("\n");
      const cuerpo = `Hola, quiero hacer este pedido:\n\n${lineas}\n\nNombre: ${f.get("nombre")}\nEmail: ${f.get("email")}\nTeléfono: ${f.get("tel") || "-"}\n\n${f.get("mensaje") || ""}`;
      location.href = `mailto:${EMAIL()}?subject=${encodeURIComponent("Pedido web – " + f.get("nombre"))}&body=${encodeURIComponent(cuerpo)}`;
    });
  }

  // --- Formulario de contacto ---
  $("[data-mailto-form]")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const cuerpo = `${f.get("mensaje")}\n\n— ${f.get("nombre")} <${f.get("email")}>`;
    location.href = `mailto:${EMAIL()}?subject=${encodeURIComponent(f.get("asunto") + " – " + f.get("nombre"))}&body=${encodeURIComponent(cuerpo)}`;
  });

  pintarContador();
})();
