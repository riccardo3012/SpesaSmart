# Mettere SpesaSmart online

Guida per pubblicare l'app e usarla ovunque, senza dipendere dal computer di casa.

**Tempo necessario:** circa un'ora la prima volta.

---

## Prima di cominciare: due prove sul computer

Servono a scoprire eventuali errori adesso, invece che a metà pubblicazione.

**Backend:**

```bash
cd backend
mvnw.cmd clean package -DskipTests
```

**Frontend:**

```bash
cd SpesaSmart-React
npm install
npm run build
```

Entrambe devono terminare senza errori. Il primo comando genera anche `package-lock.json`, che va aggiunto al repository: senza, il servizio di pubblicazione potrebbe installare versioni diverse delle dipendenze e ottenere un risultato differente da quello che vedi tu.

---

## L'ordine conta

Database → Backend → Frontend → e infine si torna sul backend a completare una variabile.

Il motivo: il backend ha bisogno dell'indirizzo del database, il frontend di quello del backend, e il backend deve sapere l'indirizzo del frontend per autorizzarlo. È un giro che si chiude alla fine.

---

## 1. Database e backend su Render

Il file `render.yaml`, nella **radice del repository** (non in `backend/`), descrive già tutto. Su Render:

1. **New → Blueprint**
2. Collega il repository. Se è privato, nella finestra di GitHub dai a Render l'accesso proprio a quel repository.
3. Render legge `render.yaml` e propone database e servizio: conferma

Non serve impostare una *Root Directory*: `render.yaml` indica già `backend/Dockerfile`, e il backend si ricostruisce solo quando cambia qualcosa in `backend/`.

### Se ripubblichi dopo una prova scaduta

Il database gratuito di Render viene eliminato dopo 30 giorni (più 14 di tolleranza) e i dati non si recuperano. Prima di ricreare il Blueprint:

1. Nel pannello di Render elimina il vecchio Blueprint, il servizio `spesasmart-backend` e il database `spesasmart-db`, se esistono ancora: con gli stessi nomi il nuovo Blueprint andrebbe in conflitto.
2. Poi segui i passi qui sopra. Il nuovo database parte vuoto: gli account di prova vanno ricreati.
3. Su Vercel il progetto può restare: se cambia l'indirizzo del backend, aggiorna `VITE_API_URL` e rifai il deploy.

Il database accetta connessioni solo dal backend, nella rete privata di Render (`ipAllowList: []` in `render.yaml`): da un programma sul tuo PC non è raggiungibile, ed è voluto.

Il primo avvio **fallirà**, ed è previsto: mancano ancora le variabili che devi inserire tu.

### Variabili da inserire a mano

Nel pannello del servizio, sezione *Environment*:

| Variabile | Cosa metterci |
|---|---|
| `CORS_ORIGINS` | Indirizzo del frontend (lo avrai al passo 2) |
| `FRONTEND_URL` | Lo stesso indirizzo |

**Sono le uniche due obbligatorie.** Il profilo `staging` non pretende la posta configurata.

### Variabili che NON devi toccare

Render le compila da sé leggendo il database appena creato:

`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`

Se le vedi già valorizzate nel pannello, è giusto così: non modificarle.

### La posta, e perché resta spenta

Il profilo in uso è `staging`: severo quanto la produzione su segreti e cifratura della connessione, ma tollera che l'invio email sia disattivato.

Senza posta non funzionano **recupero password** e **verifica indirizzo**. Tutto il resto sì: registrazione, accesso, gruppi, frigo, scanner, prezzi.

Una cosa importante: i collegamenti di recupero **non finiscono nei log** nemmeno in staging. Quella scorciatoia vale solo in sviluppo, dove i log restano sul tuo computer.

> **Perché non SMTP su Render.** Il piano gratuito blocca le connessioni SMTP in uscita, incluse le porte 587 e 465. È una misura contro l'invio di posta indesiderata, non un problema temporaneo: configurare Gmail non funzionerebbe comunque.
>
> Quando vorrai attivare la posta davvero, la strada è un servizio che invia via HTTPS — Resend o Brevo, entrambi con un piano gratuito. Richiede aggiungere un metodo di invio accanto a quello attuale.

---

## 2. Frontend su Vercel

1. **Add New → Project**, collega il repository
2. Se il repository contiene sia frontend che backend, imposta *Root Directory* su `SpesaSmart-React`
3. Vercel riconosce Vite da solo

### Variabile da impostare

| Variabile | Valore |
|---|---|
| `VITE_API_URL` | Indirizzo del backend su Render, **senza** `/api` finale |

Esempio: `https://spesasmart-backend.onrender.com`

Al termine Vercel ti dà l'indirizzo del frontend. **Copialo.**

---

## 3. Chiudere il giro

Torna su Render e inserisci l'indirizzo di Vercel in `CORS_ORIGINS` e `FRONTEND_URL`. Il backend si riavvia da solo.

Senza questo passaggio il browser blocca ogni richiesta: vedresti l'interfaccia caricarsi ma nessun dato arrivare.

---

## 4. Verifica che funzioni

In quest'ordine, perché ogni prova dipende dalla precedente:

1. Apri l'indirizzo di Vercel: si vede la schermata iniziale
2. **Registra un account** — se funziona, il database è collegato
3. **Esci e rientra** — se funziona, l'autenticazione è a posto
4. Aggiungi qualcosa alla lista, chiudi il browser, riapri: i dati ci sono ancora

Se il passo 2 fallisce, il problema è tra backend e database. Se fallisce solo il 3, è l'autenticazione. Il messaggio d'errore nei log di Render dice quale delle due.

---

## Cose da sapere

**Il servizio si spegne dopo 15 minuti di inattività.** Sul piano gratuito è normale. La prima richiesta dopo una pausa impiega quasi un minuto: l'app sembrerà bloccata, ma sta solo riaccendendosi. Se ti dà fastidio, un servizio esterno che interroga `/actuator/health` ogni dieci minuti lo tiene sveglio.

**Il database gratuito viene eliminato dopo 30 giorni.** Va bene per provare, non per dati a cui tieni. Se ti serve durare, Supabase e Neon offrono piani gratuiti senza scadenza.

**Il conteggio dei tentativi di accesso.** Dietro un servizio di hosting, tutte le richieste sembrano arrivare dallo stesso indirizzo. Per farlo funzionare correttamente serve impostare `PROXY_FIDATI` con l'indirizzo interno di Render, che si trova nei log al primo avvio. Senza, il limite continua a funzionare ma è più severo del previsto: non è un problema per una prova.

---

## Se qualcosa non va

**Il backend non parte, nei log compare "CONFIGURAZIONE NON VALIDA".**
È la guardia che si attiva: l'elenco delle variabili mancanti è nel messaggio stesso.

**L'interfaccia si carica ma non arrivano dati.**
Quasi certamente `CORS_ORIGINS` non corrisponde esattamente all'indirizzo di Vercel. Deve combaciare in tutto, compreso `https://` e senza barra finale.

**Errore 401 appena aperta l'app.**
Normale se avevi già usato l'app in locale: il browser conserva una sessione vecchia che il nuovo server non riconosce. Esci e rientra.

**La compilazione fallisce su Render ma in locale funziona.**
Di solito è `package-lock.json` mancante, oppure una differenza di versione di Java. Il `Dockerfile` fissa Java 17, la stessa del progetto.
