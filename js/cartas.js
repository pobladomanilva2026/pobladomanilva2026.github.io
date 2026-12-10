// ===== Carta navideña: confirmación simbólica y descarga de la carta escrita =====
(function () {
  "use strict";

  const details = Array.from(document.querySelectorAll(".carta-opcion"));
  details.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      details.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  const configuracion = {
    santa: {
      mensajeEs: "¡Tu carta va camino al Polo Norte! ❄️",
      mensajeEn: "Your letter is on its way to the North Pole! ❄️",
      mensajeFr: "Votre lettre est en route vers le pôle Nord ! ❄️",
      mensajeDe: "Ihr Brief ist auf dem Weg zum Nordpol! ❄️",
      nombreArchivo: "carta-a-papa-noel.png"
    },
    magi: {
      mensajeEs: "¡Tu carta ya casi ha llegado a manos de los Reyes Magos! ⭐",
      mensajeEn: "Your letter is almost in the hands of the Three Wise Men! ⭐",
      mensajeFr: "Votre lettre est presque arrivée entre les mains des Rois mages ! ⭐",
      mensajeDe: "Ihr Brief ist fast in den Händen der Heiligen Drei Könige angekommen! ⭐",
      nombreArchivo: "carta-a-los-reyes-magos.png"
    }
  };

  function textoUI(es, en, fr, de) {
    const lang = document.documentElement.lang;
    if (lang === "es") return es;
    if (lang === "fr") return fr || en;
    if (lang === "de") return de || en;
    return en;
  }

  function obtenerTexto(tipo) {
    return document.querySelector('[data-text-entry="' + tipo + '"]');
  }
  function obtenerFirma(tipo) {
    return document.querySelector('[data-signature="' + tipo + '"]');
  }
  function mostrarEstado(tipo, mensaje, error) {
    const estado = document.querySelector('[data-status="' + tipo + '"]');
    estado.textContent = mensaje;
    estado.classList.toggle("error", Boolean(error));
    estado.hidden = false;
  }
  function actualizarContador(tipo) {
    const texto = obtenerTexto(tipo);
    const contador = document.querySelector('[data-counter="' + tipo + '"]');
    contador.value = String(texto.value.length);
    contador.textContent = String(texto.value.length);
  }

  Object.keys(configuracion).forEach(function (tipo) {
    const texto = obtenerTexto(tipo);
    texto.addEventListener("input", function () {
      actualizarContador(tipo);
      const estado = document.querySelector('[data-status="' + tipo + '"]');
      estado.hidden = true;
    });
    obtenerFirma(tipo).addEventListener("input", function () {
      const estado = document.querySelector('[data-status="' + tipo + '"]');
      estado.hidden = true;
    });
    actualizarContador(tipo);
  });

  document.querySelectorAll("[data-send]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      const tipo = boton.dataset.send;
      if (!obtenerTexto(tipo).value.trim()) {
        mostrarEstado(tipo, textoUI("Antes de enviar la carta, escribe tu mensaje.", "Write your message before sending the letter.", "Écrivez votre message avant d’envoyer la lettre.", "Schreiben Sie Ihre Nachricht, bevor Sie den Brief senden."), true);
        obtenerTexto(tipo).focus();
        return;
      }
      mostrarEstado(tipo, textoUI(configuracion[tipo].mensajeEs + " Esta confirmación es simbólica: recuerda descargar la carta para guardarla o entregarla en mano.", configuracion[tipo].mensajeEn + " This is a festive confirmation only; download the letter to keep it or hand it in person.", configuracion[tipo].mensajeFr + " Cette confirmation est symbolique : téléchargez la lettre pour la conserver ou la remettre en main propre.", configuracion[tipo].mensajeDe + " Diese Bestätigung ist nur symbolisch: Laden Sie den Brief herunter, um ihn aufzubewahren oder persönlich zu übergeben."), false);
    });
  });

  function esperarImagen(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", function () { reject(new Error(textoUI("No se ha podido cargar la plantilla de la carta.", "The letter template could not be loaded.", "Le modèle de lettre n’a pas pu être chargé.", "Die Briefvorlage konnte nicht geladen werden."))); }, { once: true });
    });
  }

  function dividirEnLineas(ctx, texto, anchoMaximo) {
    const resultado = [];
    const parrafos = texto.replace(/\r/g, "").split("\n");
    parrafos.forEach(function (parrafo) {
      if (!parrafo) {
        resultado.push("");
        return;
      }
      const palabras = parrafo.split(/\s+/);
      let linea = "";
      palabras.forEach(function (palabra) {
        const prueba = linea ? linea + " " + palabra : palabra;
        if (linea && ctx.measureText(prueba).width > anchoMaximo) {
          resultado.push(linea);
          linea = palabra;
        } else {
          linea = prueba;
        }
      });
      resultado.push(linea);
    });
    return resultado;
  }

  function dibujarEntrada(ctx, entrada, lienzo, escala) {
    const rect = entrada.getBoundingClientRect();
    const base = lienzo.getBoundingClientRect();
    const estilos = window.getComputedStyle(entrada);
    const x = (rect.left - base.left) * escala;
    const y = (rect.top - base.top) * escala;
    const ancho = rect.width * escala;
    const alto = rect.height * escala;
    const tamFuente = parseFloat(estilos.fontSize) * escala;
    const lineHeightCSS = parseFloat(estilos.lineHeight);
    const interlineado = (Number.isFinite(lineHeightCSS) ? lineHeightCSS : tamFuente / escala * 1.1) * escala;
    const familia = estilos.fontFamily || "cursive";
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, ancho, alto);
    ctx.clip();
    ctx.fillStyle = estilos.color || "#28252a";
    ctx.font = (estilos.fontStyle || "normal") + " " + (estilos.fontWeight || "500") + " " + tamFuente + "px " + familia;
    ctx.textBaseline = "alphabetic";
    const lineas = dividirEnLineas(ctx, entrada.value, ancho);
    const inicio = y + (interlineado - tamFuente) / 2 + tamFuente * 0.82;
    lineas.forEach(function (linea, i) {
      const baseline = inicio + i * interlineado;
      if (baseline <= y + alto + tamFuente) ctx.fillText(linea, x, baseline);
    });
    ctx.restore();
  }

  async function descargarCarta(tipo) {
    const texto = obtenerTexto(tipo);
    const firma = obtenerFirma(tipo);
    if (!texto.value.trim()) {
      mostrarEstado(tipo, textoUI("Escribe primero tu carta para poder descargarla.", "Write your letter before downloading it.", "Écrivez d’abord votre lettre pour pouvoir la télécharger.", "Schreiben Sie zuerst Ihren Brief, um ihn herunterladen zu können."), true);
      texto.focus();
      return;
    }

    const lienzo = document.querySelector('[data-letter-preview="' + tipo + '"]');
    const imagen = lienzo.querySelector(".carta-plantilla");
    try {
      await esperarImagen(imagen);
      const canvas = document.createElement("canvas");
      canvas.width = imagen.naturalWidth;
      canvas.height = imagen.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Tu navegador no permite crear la imagen de la carta.");
      ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height);
      const escala = canvas.width / lienzo.getBoundingClientRect().width;
      dibujarEntrada(ctx, texto, lienzo, escala);
      if (firma.value.trim()) dibujarEntrada(ctx, firma, lienzo, escala);

      const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
      if (!blob) throw new Error("No se ha podido preparar el archivo PNG.");
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = configuracion[tipo].nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      mostrarEstado(tipo, textoUI("La carta se ha descargado. Ya puedes guardarla o imprimirla para entregarla en mano.", "Your letter has been downloaded. You can save it or print it to hand in personally.", "Votre lettre a été téléchargée. Vous pouvez la conserver ou l’imprimer pour la remettre en main propre.", "Ihr Brief wurde heruntergeladen. Sie können ihn speichern oder ausdrucken, um ihn persönlich zu übergeben."), false);
    } catch (error) {
      mostrarEstado(tipo, error && error.message ? error.message : textoUI("No se ha podido descargar la carta. Prueba de nuevo.", "The letter could not be downloaded. Please try again.", "La lettre n’a pas pu être téléchargée. Veuillez réessayer.", "Der Brief konnte nicht heruntergeladen werden. Bitte versuchen Sie es erneut."), true);
    }
  }

  document.querySelectorAll("[data-download]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      descargarCarta(boton.dataset.download);
    });
  });
})();
