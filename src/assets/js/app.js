// Packrafting Spain – todo en el navegador, sin servidor.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // --- Año del pie ---
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // --- Menú hamburguesa ---
  // En escritorio el menú se ve abierto (como en la web original) y el botón lo oculta;
  // en móvil empieza cerrado y el botón lo despliega.
  const btn = $(".hamburger"), nav = $("#menu-principal");
  const movil = window.matchMedia("(max-width: 860px)");
  const abierto = () => (movil.matches ? nav.classList.contains("is-open") : !nav.classList.contains("is-closed"));
  const sync = () => {
    if (!btn) return;
    btn.setAttribute("aria-expanded", String(abierto()));
    btn.classList.toggle("is-x", movil.matches && abierto());
  };
  btn?.addEventListener("click", () => {
    movil.matches ? nav.classList.toggle("is-open") : nav.classList.toggle("is-closed");
    sync();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && movil.matches && nav.classList.contains("is-open")) {
      nav.classList.remove("is-open"); sync(); btn.focus();
    }
  });
  movil.addEventListener?.("change", sync);
  sync();

  // --- Búsqueda del blog (filtra las tarjetas en el navegador) ---
  const grid = $("[data-post-grid]");
  if (grid) {
    const q = (new URLSearchParams(location.search).get("q") || "").trim();
    $$("[data-q]").forEach((i) => (i.value = q));
    if (q) {
      const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const term = norm(q);
      let n = 0;
      $$(".post-card", grid).forEach((c) => {
        const ok = norm(c.dataset.buscar || "").includes(term);
        c.hidden = !ok; if (ok) n++;
      });
      const st = $("[data-search-status]");
      st.textContent = `${(window.I18N_BUSCAR || {}).resultados || "Resultados para"} «${q}» (${n})`;
      st.hidden = false;
      $("[data-search-empty]").hidden = n > 0;
    }
  }

  // --- Formulario de contacto (Web3Forms) ---
  const form = $("[data-web3forms]");
  if (form) {
    const T = window.CONTACTO || {};
    const status = $("[data-status]", form);
    const boton = $("[data-enviar]", form);
    const pon = (msg, tipo, conEmail) => {
      status.className = "cform__status " + (tipo ? "is-" + tipo : "");
      status.textContent = msg + (conEmail ? " " : "");
      if (conEmail) {
        const a = document.createElement("a");
        a.href = "mailto:" + T.email; a.textContent = T.email;
        status.append(a, ".");
      }
    };
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      // Validación accesible: marca y enfoca el primer campo incorrecto
      let primero = null;
      $$("input[required], textarea[required]", form).forEach((el) => {
        const ok = el.type === "checkbox" ? el.checked : el.checkValidity() && el.value.trim() !== "";
        el.setAttribute("aria-invalid", String(!ok));
        if (!ok && !primero) primero = el;
      });
      if (primero) { primero.focus(); primero.reportValidity?.(); return; }

      const key = form.elements.access_key.value;
      if (!key || key.startsWith("PON-AQUI")) { pon(T.sin_clave, "error", true); return; }

      const datos = new FormData(form);
      datos.set("subject", `${datos.get("subject")}: ${datos.get("asunto")}`);
      boton.disabled = true; boton.textContent = T.enviando;
      try {
        const r = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: datos });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.success !== false) { form.reset(); pon(T.ok, "ok"); }
        else pon(T.error, "error", true);
      } catch {
        pon(T.error, "error", true);
      } finally {
        boton.disabled = false; boton.textContent = T.enviar;
      }
    });
  }
})();
