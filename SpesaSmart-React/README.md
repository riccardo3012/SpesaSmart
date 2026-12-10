# 🛒 SpesaSmart — Frontend React

Assistente intelligente per la spesa al supermercato, pensato per anziani e persone con poca esperienza.

## ▶️ Come avviare

Servono **Node.js 18+** e npm.

```bash
# 1. Apri la cartella in VSCode
# 2. Installa le dipendenze
npm install

# 3. Avvia il server di sviluppo
npm run dev
```

Poi apri il browser su **http://localhost:5173**

## 📦 Comandi disponibili

| Comando | Descrizione |
|---------|-------------|
| `npm run dev` | Avvia in sviluppo (hot reload) |
| `npm run build` | Crea la versione di produzione in `dist/` |
| `npm run preview` | Anteprima della build di produzione |
| `npm run valida` | Controlla catalogo, schede e ricette (parte da solo prima di ogni build) |
| `npm run schede` | Rigenera `src/data/schede.js` da `dati/SpesaSmart_catalogo_prodotti.xlsx` |
| `npm run ricette` | Rigenera `src/data/ricette.js` da `dati/SpesaSmart_ricette.xlsx` |
| `npm test` | Test del motore di "Cosa cucino?" |

### Aggiornare le schede prodotto
1. Sostituisci `dati/SpesaSmart_catalogo_prodotti.xlsx` con l'Excel aggiornato
   (oppure indica il percorso: `npm run schede -- C:\percorso\file.xlsx`).
2. Lancia `npm run schede`: rigenera `src/data/schede.js` e avvia il controllo.
3. Se segnala prodotti "nuovo: …" mancanti, aggiungi in `src/data/categorie.js`
   le righe che propone e rilancia. Se trova errori, `schede.js` non viene toccato.

Non modificare `schede.js` a mano: alla rigenerazione le modifiche andrebbero perse.

### Aggiornare il ricettario ("Cosa cucino?")
1. Sostituisci `dati/SpesaSmart_ricette.xlsx` con l'Excel aggiornato
   (oppure `npm run ricette -- C:\percorso\file.xlsx`).
2. Lancia `npm run ricette`: rigenera `src/data/ricette.js` e avvia il controllo.
   Codici inesistenti, valori fuori dai menu, ricette senza passi o senza un
   ingrediente principale con codice bloccano la build.
3. I nomi comuni scritti a mano nel frigo ("zucchina" → `zucchine`) si
   aggiungono in `src/data/sinonimi.js`.

## 📁 Struttura

```
src/
├── main.jsx              # Entry point
├── App.jsx               # Componente principale + routing
├── App.css              # Tutti gli stili
├── data/
│   └── categorie.js     # Dati categorie, prodotti, onboarding
├── utils/
│   └── helpers.js       # Funzioni di utilità
└── pages/
    ├── Onboarding.jsx
    ├── RicercaGlobale.jsx
    ├── Home.jsx
    ├── CategoriaDettaglio.jsx
    ├── DettaglioProdotto.jsx
    ├── ListaSpesa.jsx
    ├── StoriaSpesa.jsx
    ├── PreferitiPage.jsx
    ├── NotificheScadenze.jsx
    ├── SpesaPersonale.jsx
    └── Auth.jsx
```

## 🔌 Collegamento al backend

Il file `vite.config.js` ha già un proxy configurato: tutte le chiamate a `/api`
vengono inoltrate a `http://localhost:8080` (il backend Spring Boot).

Avvia prima il backend Java, poi questo frontend.

## ✨ Funzionalità

- Onboarding guidato al primo accesso
- 8 categorie alimentari con guide d'acquisto
- Dettaglio prodotto con carosello, guida qualità e commenti
- Lista della spesa con completamento
- Storia delle spese completate
- Frigo con tracciamento scadenze
- Preferiti
- Notifiche scadenze
- Ricerca globale
- Login / Registrazione / Profilo con foto
