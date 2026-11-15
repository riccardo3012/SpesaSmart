# 📱 Installare SpesaSmart sul telefono (senza pubblicarla online)

Questa guida ti fa avere SpesaSmart come **app vera sul telefono**, con l'icona nella schermata home, funzionante anche **offline e a PC spento**.

Niente viene pubblicato su internet: l'app resta solo tua.

---

## Come funziona in breve

1. Il PC "serve" l'app sulla rete Wi-Fi di casa (una volta sola)
2. Dal telefono la apri e la **installi**
3. Da quel momento vive sul telefono: puoi spegnere il PC e uscire di casa

---

## Passo 1 — Prepara l'app

Nella cartella del frontend, da terminale:

```bash
npm install
npm run build
npm run preview
```

Il comando `build` crea la versione ottimizzata dell'app. Il comando `preview` la serve.

Vedrai qualcosa come:

```
➜  Local:   http://localhost:4173/
➜  Network: http://192.168.1.42:4173/
```

**Segnati l'indirizzo "Network"** — quello con i numeri. È l'indirizzo del tuo PC sulla rete di casa.

> Se non compare la riga "Network", assicurati di usare il `vite.config.js` aggiornato (ha `host: true`).

---

## Passo 2 — Apri dal telefono

1. Collega il telefono **allo stesso Wi-Fi** del computer
2. Apri **Chrome** (Android) o **Safari** (iPhone)
3. Digita l'indirizzo Network, per esempio: `http://192.168.1.42:4173`

Dovresti vedere SpesaSmart.

---

## Passo 3 — Installa l'app

### Android (Chrome)

1. Tocca i **tre puntini** in alto a destra
2. Scegli **"Aggiungi a schermata Home"** oppure **"Installa app"**
3. Conferma

### iPhone (Safari)

1. Tocca il pulsante **Condividi** (il quadrato con la freccia in alto)
2. Scorri e scegli **"Aggiungi a Home"**
3. Conferma

Ora hai l'icona di SpesaSmart nella schermata home, come qualsiasi altra app.

---

## Passo 4 — Prova che funzioni offline

1. **Apri l'app installata** dall'icona (non dal browser) almeno una volta, mentre il PC è ancora acceso
2. Naviga un po': home, categorie, lista, frigo
3. **Spegni il PC** (o disattiva il Wi-Fi)
4. Riapri l'app dall'icona

Deve funzionare. Se funziona, hai finito.

---

## Cosa funziona offline e cosa no

### ✅ Funziona sempre, anche col PC spento

- Categorie e guide d'acquisto (tutti i 48 prodotti)
- Dettaglio prodotto e consigli
- Lista della spesa e modalità "spesa in corso"
- Il frigo con scadenze e notifiche
- Preferiti
- Storia delle spese
- Piano Spesa (previsioni e confronti)
- Cambio lingua e personalizzazione colore
- Ricerca

Tutto questo vive nel telefono e non ha bisogno di nessun server.

### ❌ Richiede il PC acceso col backend

- Login e registrazione
- Carte fedeltà (sono salvate nel database)
- Gruppi di spesa condivisa
- Prezzi condivisi

Se le apri offline vedrai un messaggio che spiega che serve la connessione. Non è un errore: è previsto.

---

## Domande frequenti

**Devo rifare tutto ogni volta?**
No. Installi una volta sola. Poi l'app resta sul telefono.

**Se cambio il codice, l'app sul telefono si aggiorna?**
Non da sola. Devi rifare `npm run build` e riaprire l'app dal telefono mentre il PC serve la nuova versione. A volte serve chiudere e riaprire l'app due volte perché prenda l'aggiornamento.

**Qualcuno può vedere la mia app?**
Solo chi è collegato al tuo Wi-Fi **mentre** il PC sta servendo l'app. Appena spegni, non è raggiungibile da nessuno. Non è su internet.

**Posso usarla fuori casa?**
Sì, una volta installata. Le funzioni offline continuano a funzionare ovunque.

**L'app occupa spazio sul telefono?**
Pochissimo, circa un paio di megabyte.

**Come la disinstallo?**
Come una normale app: tieni premuta l'icona e scegli Disinstalla/Rimuovi.

---

## Se qualcosa non va

**Dal telefono non si apre l'indirizzo**
- Controlla che telefono e PC siano sullo **stesso** Wi-Fi
- Il firewall di Windows potrebbe bloccare: quando avvii `npm run preview` la prima volta, Windows chiede il permesso — concedilo per le **reti private**

**Non compare l'opzione "Installa"**
- Su Android serve Chrome (non tutti i browser la offrono)
- Prova a ricaricare la pagina e aspettare qualche secondo
- Verifica di aver fatto `npm run build` prima di `npm run preview`

**L'app si apre ma offline dà pagina bianca**
- Apri l'app installata almeno una volta **con il PC acceso**, e naviga un po': serve perché salvi i file
- Poi riprova offline
