// ===== 2. IDIOMA (español / inglés / francés / alemán) =====
// El texto en español está en el HTML y el inglés en el atributo data-en
let idioma = "es";
try {
  idioma = localStorage.getItem("idioma") || "es";
} catch (e) {
  // Algunos entornos (por ejemplo Google Sites) bloquean localStorage: usamos español
}

// Qué propiedad del elemento contiene el texto
function campo(el) {
  if (el.tagName === "IMG") return "alt";
  if (el.tagName === "IFRAME") return "title";
  return "textContent";
}

// Guardar el texto original en español
document.querySelectorAll("[data-en]").forEach(function (el) {
  el.dataset.es = el[campo(el)];
});
document.querySelectorAll("[data-en-placeholder]").forEach(function (el) {
  el.dataset.esPlaceholder = el.getAttribute("placeholder") || "";
});
document.querySelectorAll("[data-en-aria-label]").forEach(function (el) {
  el.dataset.esAriaLabel = el.getAttribute("aria-label") || "";
});

// Devuelve el texto en el idioma actual
function t(es, en, fr, de) {
  if (idioma === "es") return es;
  if (idioma === "fr") return fr || en;
  if (idioma === "de") return de || en;
  return en;
}

function cambiarIdioma(nuevo) {
  idioma = nuevo;
  try {
    localStorage.setItem("idioma", nuevo);
  } catch (e) {}
  document.documentElement.lang = nuevo;
  document.querySelectorAll("[data-en]").forEach(function (el) {
    el[campo(el)] = el.dataset[nuevo] || el.dataset.en;
  });
  document.querySelectorAll("[data-en-placeholder]").forEach(function (el) {
    el.setAttribute("placeholder", nuevo === "es" ? el.dataset.esPlaceholder : (el.dataset[nuevo + "Placeholder"] || el.dataset.enPlaceholder || el.dataset.esPlaceholder));
  });
  document.querySelectorAll("[data-en-aria-label]").forEach(function (el) {
    el.setAttribute("aria-label", nuevo === "es" ? el.dataset.esAriaLabel : (el.dataset[nuevo + "AriaLabel"] || el.dataset.enAriaLabel || el.dataset.esAriaLabel));
  });
  document.getElementById("btn-idioma").value = nuevo;
  document.getElementById("btn-menu").setAttribute("aria-label", t("Menú", "Menu", "Menu", "Menü"));
  subir.setAttribute("aria-label", t("Volver arriba", "Back to top", "Retour en haut", "Nach oben"));
  if (cerrarVisor) cerrarVisor.setAttribute("aria-label", t("Cerrar", "Close", "Fermer", "Schließen"));
  const bAnt = document.getElementById("ant"), bSig = document.getElementById("sig");
  if (bAnt) bAnt.setAttribute("aria-label", t("Anterior", "Previous", "Précédent", "Zurück"));
  if (bSig) bSig.setAttribute("aria-label", t("Siguiente", "Next", "Suivant", "Weiter"));
  document.querySelectorAll(".filtros").forEach(function (g) { g.setAttribute("aria-label", g.previousElementSibling ? g.previousElementSibling.textContent : ""); });
  if (window.recontarGaleria) window.recontarGaleria();
  if (window.etiquetarPines) window.etiquetarPines();
}

document.getElementById("btn-idioma").addEventListener("change", function () {
  cambiarIdioma(this.value);
});

// ===== 3. MENÚ PARA MÓVIL =====
document.getElementById("btn-menu").addEventListener("click", function () {
  const abierto = document.getElementById("menu").classList.toggle("abierto");
  this.setAttribute("aria-expanded", abierto);
});
// Al tocar fuera del menú (o pulsar Escape) se cierra
function cerrarMenu() {
  document.getElementById("menu").classList.remove("abierto");
  document.getElementById("btn-menu").setAttribute("aria-expanded", "false");
}
document.addEventListener("click", function (e) {
  if (!document.getElementById("menu").classList.contains("abierto")) return;
  if (e.target.closest("#menu") || e.target.closest("#btn-menu")) return;
  cerrarMenu();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") cerrarMenu();
});

// ===== 5. BOTÓN VOLVER ARRIBA =====
const subir = document.createElement("button");
subir.id = "subir";
subir.textContent = "↑";
document.body.appendChild(subir);
window.addEventListener("scroll", function () {
  subir.classList.toggle("visible", window.scrollY > 400);
});
subir.addEventListener("click", function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ===== 6. NIEVE en la portada (se desactiva si la persona prefiere menos movimiento) =====
const nieve = document.getElementById("nieve");
if (nieve && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
  for (let i = 0; i < 72; i++) {
    const copo = document.createElement("i");
    const duracion = 4 + Math.random() * 6;
    const tam = 3 + Math.random() * 6;
    copo.style.left = Math.random() * 100 + "%";
    copo.style.width = tam + "px";
    copo.style.height = tam + "px";
    copo.style.animationDuration = duracion + "s";
    copo.style.animationDelay = -Math.random() * duracion + "s";
    nieve.appendChild(copo);
  }
}

// ===== 7. PROGRAMA: se marca el día de hoy =====
const hoy = new Date();
const textoHoy = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0") + "-" + String(hoy.getDate()).padStart(2, "0");
const diaHoy = document.querySelector('.dia[data-fecha="' + textoHoy + '"]');
if (diaHoy) diaHoy.classList.add("hoy");

// ===== 8. VISOR DE IMÁGENES: croquis, mapa y galería a pantalla completa (con flechas en la galería) =====
const visor = document.getElementById("visor");
let cerrarVisor = null;
if (visor) {
  const imgVisor = visor.querySelector("img");
  const pie = visor.querySelector("p");
  const btnAnt = document.getElementById("ant");
  const btnSig = document.getElementById("sig");
  cerrarVisor = document.getElementById("cerrar");
  let abiertaDesde = null; // enlace que abrió el visor (para devolver el foco)
  let grupo = [];          // fotos entre las que se puede avanzar
  let pos = 0;

  function mostrar(enlace) {
    const mini = enlace.querySelector("img");
    imgVisor.src = enlace.getAttribute("href");
    imgVisor.alt = mini.alt;
    pie.textContent = mini.alt + (grupo.length > 1 ? "  (" + (pos + 1) + "/" + grupo.length + ")" : "");
  }

  function abrir(enlace, lista) {
    abiertaDesde = enlace;
    grupo = lista || [enlace];
    pos = grupo.indexOf(enlace);
    mostrar(enlace);
    btnAnt.hidden = btnSig.hidden = grupo.length < 2;
    visor.classList.add("visible");
    document.body.style.overflow = "hidden"; // la página de fondo no se desplaza
    cerrarVisor.focus();
  }

  function mover(d) {
    if (grupo.length < 2) return;
    pos = (pos + d + grupo.length) % grupo.length;
    mostrar(grupo[pos]);
  }

  function cerrar() {
    visor.classList.remove("visible");
    document.body.style.overflow = "";
    imgVisor.removeAttribute("src");
    if (abiertaDesde) abiertaDesde.focus();
  }

  document.querySelectorAll(".ampliar").forEach(function (enlace) {
    enlace.addEventListener("click", function (e) {
      e.preventDefault(); // sin JavaScript el enlace abre la imagen sola
      abrir(enlace);
    });
  });
  // Galería: se puede avanzar solo entre las fotos que el filtro deja visibles
  document.querySelectorAll(".foto").forEach(function (enlace) {
    enlace.addEventListener("click", function (e) {
      e.preventDefault();
      abrir(enlace, Array.from(document.querySelectorAll(".foto:not([hidden])")));
    });
  });
  cerrarVisor.addEventListener("click", cerrar);
  btnAnt.addEventListener("click", function () { mover(-1); });
  btnSig.addEventListener("click", function () { mover(1); });
  visor.addEventListener("click", function (e) {
    if (e.target === visor) cerrar(); // clic en el fondo oscuro
  });
  document.addEventListener("keydown", function (e) {
    if (!visor.classList.contains("visible")) return;
    if (e.key === "Escape") cerrar();
    if (e.key === "ArrowLeft") mover(-1);
    if (e.key === "ArrowRight") mover(1);
  });
  // Deslizar con el dedo en el móvil
  let inicioX = null;
  visor.addEventListener("touchstart", function (e) { inicioX = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", function (e) {
    if (inicioX === null) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
    inicioX = null;
  }, { passive: true });
}

// ===== 9. GALERÍA: filtros por sección y por año =====
const botonesFiltro = document.querySelectorAll("[data-filtro]");
if (botonesFiltro.length) {
  const fotosGaleria = Array.from(document.querySelectorAll(".foto"));
  const contador = document.getElementById("contador");
  const elegido = { seccion: "todas", anio: "todos" };

  function aplicarFiltros() {
    let n = 0;
    fotosGaleria.forEach(function (f) {
      const ok = (elegido.seccion === "todas" || f.dataset.seccion === elegido.seccion) &&
                 (elegido.anio === "todos" || f.dataset.anio === elegido.anio);
      f.hidden = !ok;
      if (ok) n++;
    });
    contador.textContent = n + " " + (n === 1 ? t("foto", "photo", "photo", "Foto") : t("fotos", "photos", "photos", "Fotos"));
  }
  window.recontarGaleria = aplicarFiltros; // se vuelve a llamar al cambiar de idioma

  botonesFiltro.forEach(function (b) {
    b.addEventListener("click", function () {
      const grupoFiltro = b.dataset.grupo;
      elegido[grupoFiltro] = b.dataset.filtro;
      botonesFiltro.forEach(function (o) {
        if (o.dataset.grupo === grupoFiltro) o.setAttribute("aria-pressed", o === b ? "true" : "false");
      });
      aplicarFiltros();
    });
  });
  aplicarFiltros();
}

// ===== 10. PLANO DEL RECINTO: números del mapa enlazados con la leyenda =====
const pinesPlano = document.querySelectorAll(".pin");
if (pinesPlano.length) {
  const globo = document.getElementById("pin-tip");
  const elementosLeyenda = {};
  document.querySelectorAll("li[data-pin]").forEach(function (li) { elementosLeyenda[li.dataset.pin] = li; });
  let abierto = null;

  function nombrePin(n) { return elementosLeyenda[n] ? elementosLeyenda[n].textContent : ""; }

  function resaltar(n, si) {
    pinesPlano.forEach(function (p) { p.classList.toggle("activo", si && p.dataset.n === n); });
    Object.keys(elementosLeyenda).forEach(function (k) { elementosLeyenda[k].classList.toggle("activo", si && k === n); });
  }

  function etiquetarPines() {
    pinesPlano.forEach(function (p) {
      const txt = p.dataset.n + ". " + nombrePin(p.dataset.n);
      p.setAttribute("aria-label", txt);
      p.title = txt;
    });
    if (abierto) globo.textContent = abierto.dataset.n + ". " + nombrePin(abierto.dataset.n);
  }
  window.etiquetarPines = etiquetarPines;

  function mostrarGlobo(p) {
    if (abierto === p) { globo.hidden = true; abierto = null; return; }
    abierto = p;
    globo.textContent = p.dataset.n + ". " + nombrePin(p.dataset.n);
    globo.style.left = p.style.left;
    globo.style.top = p.style.top;
    globo.hidden = false;
  }

  pinesPlano.forEach(function (p) {
    p.addEventListener("mouseenter", function () { resaltar(p.dataset.n, true); });
    p.addEventListener("mouseleave", function () { resaltar(p.dataset.n, false); });
    p.addEventListener("focus", function () { resaltar(p.dataset.n, true); });
    p.addEventListener("blur", function () { resaltar(p.dataset.n, false); });
    p.addEventListener("click", function () { mostrarGlobo(p); resaltar(p.dataset.n, true); });
  });
  Object.keys(elementosLeyenda).forEach(function (k) {
    const li = elementosLeyenda[k];
    li.addEventListener("mouseenter", function () { resaltar(k, true); });
    li.addEventListener("mouseleave", function () { resaltar(k, false); });
    li.addEventListener("click", function () {
      const p = document.querySelector('.pin[data-n="' + k + '"]');
      if (p) { abierto = null; mostrarGlobo(p); resaltar(k, true); p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    });
  });
  etiquetarPines();
}

// Al cargar la página
cambiarIdioma(idioma);
