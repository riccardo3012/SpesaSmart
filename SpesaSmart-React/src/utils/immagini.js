/**
 * Ridimensiona e comprime un'immagine prima di inviarla al server.
 *
 * PERCHÉ SERVE
 * Le foto scattate col telefono pesano diversi megabyte. Trasformate in
 * testo Base64 crescono di circa un terzo, e finiscono sia nel database
 * sia nello spazio di archiviazione del browser, che è limitato a pochi
 * megabyte in tutto. Un solo avatar non ridimensionato può occupare gran
 * parte di quello spazio e impedire il salvataggio di lista e frigo.
 *
 * Un'immagine di profilo viene mostrata in un cerchio di poche decine di
 * pixel: 400 pixel di lato sono più che sufficienti.
 */

/**
 * @param file       il file scelto dall'utente
 * @param latoMax    dimensione massima del lato più lungo, in pixel
 * @param qualita    qualità JPEG da 0 a 1
 * @returns {Promise<string>} l'immagine come data URL, pronta da inviare
 */
export function ridimensionaImmagine(file, latoMax = 400, qualita = 0.82) {
  return new Promise((risolvi, rifiuta) => {
    if (!file.type.startsWith("image/")) {
      rifiuta(new Error("Il file scelto non è un'immagine."));
      return;
    }

    const lettore = new FileReader();

    lettore.onerror = () => rifiuta(new Error("Non riesco a leggere il file."));

    lettore.onload = () => {
      const img = new Image();

      img.onerror = () => rifiuta(new Error("Immagine non valida o danneggiata."));

      img.onload = () => {
        // Calcola le nuove dimensioni mantenendo le proporzioni
        let { width, height } = img;
        if (width > height && width > latoMax) {
          height = Math.round((height * latoMax) / width);
          width = latoMax;
        } else if (height > latoMax) {
          width = Math.round((width * latoMax) / height);
          height = latoMax;
        }

        const tela = document.createElement("canvas");
        tela.width = width;
        tela.height = height;

        const ctx = tela.getContext("2d");
        // Sfondo bianco: le immagini con trasparenza (PNG) altrimenti
        // diventerebbero nere una volta convertite in JPEG
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        try {
          risolvi(tela.toDataURL("image/jpeg", qualita));
        } catch {
          rifiuta(new Error("Non riesco a elaborare questa immagine."));
        }
      };

      img.src = lettore.result;
    };

    lettore.readAsDataURL(file);
  });
}

/** Dimensione approssimativa, in byte, di un data URL Base64. */
export function pesoDataUrl(dataUrl) {
  if (!dataUrl) return 0;
  const base64 = dataUrl.split(",")[1] || "";
  return Math.round((base64.length * 3) / 4);
}
