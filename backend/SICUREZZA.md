# 🔐 Sicurezza e messa in produzione

Stato della sicurezza di SpesaSmart e cosa fare prima di pubblicare l'app.

---

## Cosa è già implementato

### Autenticazione
- Password cifrate con BCrypt (costo 12) — non sono mai leggibili, nemmeno da chi ha accesso al database
- Token JWT firmati con scadenza a 24 ore
- Refresh token con rotazione, revocati al logout
- Pulizia automatica dei token scaduti ogni ora

### Protezione dagli abusi
- **Login**: massimo 5 tentativi falliti, poi blocco di 15 minuti
- **Registrazione**: massimo 3 account per dispositivo ogni ora
- **Prezzi condivisi**: massimo 30 inserimenti all'ora per utente
- Limite di 3 MB sulle immagini delle carte, 1,5 MB sugli avatar

### Controllo degli accessi
- Tre ruoli separati: UTENTE_BASE, UTENTE_PRO, ADMIN
- Verifica di appartenenza sui gruppi: non puoi leggere la lista di un gruppo di cui non fai parte
- Verifica di proprietà sulle carte fedeltà
- Le funzioni di amministrazione sono riservate al ruolo ADMIN

### Header di sicurezza HTTP
- `Content-Security-Policy` — limita da dove possono arrivare script e risorse
- `Strict-Transport-Security` — impone HTTPS
- `X-Content-Type-Options` — impedisce al browser di indovinare i tipi di file
- `Referrer-Policy` — non rivela a siti esterni da dove arrivi
- `Permissions-Policy` — disattiva geolocalizzazione, microfono e pagamenti

### Gestione dei segreti
- Chiave JWT, credenziali database e domini CORS letti da variabili d'ambiente
- File `.env` escluso dal controllo di versione
- Profili separati per sviluppo e produzione

### Diritti sui dati (GDPR)
- **Esportazione**: l'utente scarica un file JSON con tutti i suoi dati (art. 15 e 20)
- **Cancellazione**: eliminazione definitiva dell'account con conferma password (art. 17)
- I prezzi condivisi restano alla community ma vengono resi anonimi
- Alla cancellazione vengono puliti anche i dati salvati sul dispositivo

---

## Prima di pubblicare: cosa devi fare tu

### 1. Genera una chiave JWT vera

La chiave nel codice va bene **solo** per lo sviluppo. Generane una nuova:

```bash
openssl rand -base64 64
```

Mettila nella variabile d'ambiente `JWT_SECRET` sul server. Non scriverla mai nel codice.

### 2. Attiva il profilo di produzione

```
SPRING_PROFILES_ACTIVE=prod
```

Questo disattiva i log dettagliati, la console H2 e i messaggi di errore tecnici.

### 3. Limita i domini CORS

In sviluppo sono ammessi gli indirizzi locali. In produzione indica **solo** il dominio vero:

```
CORS_ORIGINS=https://tuodominio.it
```

### 4. Usa HTTPS

Obbligatorio. Senza HTTPS i token viaggiano in chiaro e chiunque sulla stessa rete può leggerli. Servizi come Render, Railway e Vercel lo forniscono già incluso.

### 5. Password del database

Cambia `postgres/postgres` con credenziali serie, e non dare all'utente dell'applicazione più permessi di quelli che servono.

---

## Cosa manca ancora

Queste cose non sono implementate e vanno affrontate prima di un lancio pubblico vero.

### Verifica email
Il campo `emailVerificata` esiste ma nessuno invia l'email di conferma. Oggi chiunque può registrarsi con l'indirizzo di un'altra persona. Serve integrare un servizio di invio email.

### Recupero password
Non esiste la funzione "password dimenticata". Un utente che perde la password non può più accedere.

### Privacy policy e termini di servizio
**Obbligatori per legge** se pubblichi un'app che raccoglie dati personali, e richiesti da Google Play. Vanno scritti e resi accessibili dall'app.

### Consenso esplicito
Il GDPR richiede che l'utente accetti attivamente il trattamento dei dati durante la registrazione, con un riferimento alla privacy policy.

### Autenticazione a due fattori
Non presente. Consigliata almeno per gli account amministratore.

### Moderazione dei prezzi
Il rate limiting evita l'inserimento massivo, ma un utente può comunque inserire prezzi sbagliati. Servirebbe un sistema di segnalazione.

### Backup del database
Nessuna procedura automatica. Da configurare sul servizio di hosting.

---

## Note per Google Play

Pubblicare su Play Store richiede, oltre a quanto sopra:

- Account sviluppatore Google (25$ una tantum)
- Trasformazione della PWA in app Android (con Bubblewrap o Trusted Web Activity)
- Privacy policy pubblicata a un indirizzo web raggiungibile
- Compilazione del modulo "Sicurezza dei dati" nella console Play
- Backend online e sempre raggiungibile via HTTPS
- Se ci sono utenti minorenni, adempimenti aggiuntivi

---

## Se sospetti un problema di sicurezza

1. Cambia subito `JWT_SECRET` — invalida tutti i token esistenti e obbliga tutti a rifare il login
2. Cambia le credenziali del database
3. Controlla i log per accessi anomali
4. Se sono stati esposti dati personali, il GDPR impone la notifica al Garante entro 72 ore
