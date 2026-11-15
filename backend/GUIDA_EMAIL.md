# 📧 Attivare l'invio delle email

Serve per far funzionare davvero il recupero password: l'utente riceve il link nella sua casella.

**Senza questa configurazione** il recupero funziona lo stesso, ma il link compare solo nei log del backend invece di arrivare per email. Va benissimo per provare da solo.

---

## Con Gmail (il modo più semplice)

Gmail non accetta la password normale del tuo account: serve una **password per le app**, cioè una password usa-e-getta dedicata a un singolo programma.

### 1. Attiva la verifica in due passaggi

È obbligatoria per poter creare password per le app.

1. Vai su **myaccount.google.com**
2. Sezione **Sicurezza**
3. Attiva la **Verifica in due passaggi** (se non lo è già)

### 2. Crea la password per l'app

1. Sempre in **Sicurezza**, cerca **Password per le app**
   (se non la trovi, digitala nella barra di ricerca dell'account Google)
2. Crea una nuova password scegliendo "Altro" come tipo
3. Chiamala per esempio *SpesaSmart*
4. Google ti mostra **16 caratteri** tipo `abcd efgh ijkl mnop`

Copiala subito: non te la farà rivedere.

### 3. Configura il backend

Nel file `.env` (o nelle variabili d'ambiente):

```
MAIL_ABILITATO=true
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tuoindirizzo@gmail.com
MAIL_PASSWORD=abcdefghijklmnop
MAIL_MITTENTE=tuoindirizzo@gmail.com
FRONTEND_URL=http://localhost:5173
```

Due avvertenze: la password va scritta **senza spazi**, e `MAIL_ABILITATO` deve essere `true`, altrimenti l'invio resta disattivato.

### 4. Riavvia e prova

Riavvia il backend, poi dall'app: **Accedi → Password dimenticata?** → inserisci l'email di un utente registrato.

Dovresti ricevere l'email entro pochi secondi. Controlla anche lo spam la prima volta.

---

## Limiti di Gmail

Gmail permette circa **500 email al giorno** da un account normale. Per uso personale e test è più che sufficiente.

Se un domani l'app avrà molti utenti, conviene passare a un servizio dedicato: **Brevo** (300 email al giorno gratis), **Mailgun** o **Amazon SES**. Cambia solo l'host SMTP nella configurazione, il resto del codice resta uguale.

---

## Alternative a Gmail

Basta cambiare host e porta:

| Servizio | Host | Porta |
|---|---|---|
| Outlook / Hotmail | smtp-mail.outlook.com | 587 |
| Libero | smtp.libero.it | 587 |
| Aruba | smtps.aruba.it | 465 |
| Brevo | smtp-relay.brevo.com | 587 |

---

## Come funziona il recupero password

1. L'utente tocca **"Password dimenticata?"** nella schermata di accesso
2. Inserisce la sua email
3. Il backend genera un token casuale valido **un'ora**, utilizzabile **una sola volta**
4. Arriva l'email con un link tipo `http://localhost:5173/?reset=TOKEN`
5. Aprendo il link, l'app mostra la schermata per scegliere la nuova password
6. Dopo il cambio, **tutte le sessioni aperte vengono chiuse** per sicurezza
7. Una seconda email conferma l'avvenuto cambio

---

## Accorgimenti di sicurezza già presenti

**La risposta è sempre uguale**, sia che l'email esista sia che non esista. Serve a non far scoprire quali indirizzi sono registrati.

**Un solo link alla volta**: chiedendo un nuovo recupero, il precedente viene invalidato.

**Limite alle richieste**: massimo 5 tentativi, poi blocco temporaneo. Evita che qualcuno riempia di email la casella di un'altra persona.

**Token monouso e a scadenza**: dopo l'uso o dopo un'ora non vale più.

**Pulizia automatica**: i token scaduti vengono eliminati dal database ogni 6 ore.

---

## Se qualcosa non va

**"Authentication failed"**
La password per le app è sbagliata, oppure hai usato la password normale dell'account. Ricontrolla e togli gli spazi.

**"Connection timed out"**
Qualche rete (specie universitarie o aziendali) blocca la porta 587. Prova la 465 oppure una rete diversa.

**L'email non arriva**
Controlla lo spam. Verifica nei log del backend se compare un errore. Assicurati che `MAIL_ABILITATO=true`.

**Il link non funziona**
Controlla che `FRONTEND_URL` corrisponda all'indirizzo su cui gira davvero il frontend.
