# 🗃️ Migrazioni del database con Flyway

Da questa versione la struttura del database non è più creata da Hibernate, ma gestita da **Flyway** attraverso file SQL numerati.

---

## Perché è cambiato

Prima la configurazione era `ddl-auto=update`: Hibernate guardava le classi Java e modificava le tabelle da solo. Comodo in sviluppo, rischioso sul serio, per tre motivi.

Non c'era **storia**: nessuna traccia di cosa fosse cambiato e quando. Non c'era **controllo**: Hibernate decideva da sé, e su un database con dati veri poteva fare danni. E soprattutto non c'era **coerenza**: il tuo database e quello di un altro computer potevano finire diversi tra loro.

Ora ogni modifica è un file SQL versionato, applicato in ordine, identico ovunque.

---

## Come funziona

I file stanno in `src/main/resources/db/migration` e si chiamano così:

```
V1__struttura_iniziale.sql
V2__aggiunta_campo_x.sql
V3__nuova_tabella_y.sql
```

La sintassi è rigida: **V** maiuscola, numero di versione, **due underscore**, descrizione, estensione `.sql`.

All'avvio Flyway controlla quali migrazioni sono già state applicate (le tiene segnate in una tabella `flyway_schema_history`) ed esegue solo quelle nuove, in ordine.

Subito dopo, Hibernate fa un controllo di coerenza (`ddl-auto=validate`): se le entità Java non corrispondono alle tabelle, l'applicazione **non parte** e ti dice cosa non torna. È un bene: meglio un errore chiaro all'avvio che comportamenti strani in seguito.

---

## La regola d'oro

**Una migrazione già applicata non si modifica mai.**

Flyway calcola un'impronta di ogni file: se ne cambi uno già eseguito, al successivo avvio si blocca segnalando che qualcosa non torna. È una protezione, non un capriccio: se tu modifichi un file già applicato, il tuo database e quello di chiunque altro diventerebbero silenziosamente diversi.

Per cambiare qualcosa si crea **sempre** una nuova migrazione.

---

## Esempio: aggiungere un campo

Diciamo che vuoi aggiungere le note alle carte fedeltà.

**1.** Crea `V2__note_carte_fedelta.sql`:

```sql
ALTER TABLE carte_fedelta
    ADD COLUMN note VARCHAR(300);
```

**2.** Aggiungi il campo all'entità Java:

```java
@Column(length = 300)
private String note;
```

**3.** Riavvia. Flyway applica la migrazione, Hibernate verifica che tutto combaci.

Se sbagli qualcosa — per esempio metti `length = 500` in Java ma `VARCHAR(300)` nel SQL — l'applicazione si ferma e te lo dice.

---

## Comandi utili

Vedere lo stato delle migrazioni:

```bash
./mvnw flyway:info
```

Ripartire da zero (**cancella tutti i dati**, solo in sviluppo):

```bash
./mvnw flyway:clean flyway:migrate
```

---

## Se hai già un database esistente

La configurazione ha `baseline-on-migrate=true`, quindi Flyway parte senza problemi anche su un database dove avevi già creato le tabelle a mano. Le considera come "versione 0" e applica solo le migrazioni successive.

Se però le tue tabelle esistenti sono diverse da quelle della migrazione V1, il modo più pulito è ricreare il database vuoto e lasciare che Flyway lo costruisca:

```sql
DROP DATABASE spesasmart;
CREATE DATABASE spesasmart;
```

---

## Problemi frequenti

**"Validate failed: migration checksum mismatch"**
Hai modificato una migrazione già applicata. Ripristina il file com'era, oppure — se sei in sviluppo e puoi perdere i dati — fai `flyway:clean`.

**"Schema-validation: missing column"**
Un'entità Java ha un campo che nel database non esiste. Crea una migrazione che aggiunge quella colonna.

**"Found non-empty schema without schema history table"**
Il database ha già tabelle ma Flyway non l'ha mai gestito. Risolto da `baseline-on-migrate=true`, già impostato.

---

## In produzione

Tieni `spring.flyway.validate-on-migrate=true` e `ddl-auto=validate`. E prima di applicare migrazioni su dati veri, **fai un backup**: alcune operazioni (come eliminare colonne) non si annullano.

---

## Avviare il backend: serve sempre il profilo

Da questa versione l'applicazione **non parte** senza un profilo esplicito, nemmeno in sviluppo. È una scelta voluta (vedi `ControlloConfigurazione.java`): evita che il profilo di produzione dimentichi la variabile e si avvii con le impostazioni permissive dello sviluppo.

**Da IntelliJ**, nella configurazione di avvio di `SpesaSmartApplication`, nel campo "Environment variables" aggiungi:

```
SPRING_PROFILES_ACTIVE=dev
```

**Da terminale con Maven:**

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

**Con un file `.env`** (se usi un plugin che lo legge, o esportandolo a mano):

```bash
export SPRING_PROFILES_ACTIVE=dev
./mvnw spring-boot:run
```

Senza questa variabile vedrai un errore chiaro all'avvio invece di un comportamento silenzioso e imprevedibile.

---

## Test automatico della migrazione

`FlywayMigrationTest` verifica che la migrazione V1 sia davvero coerente con le entità JPA, usando un PostgreSQL vero invece di H2 (H2 non basta: la sintassi SQL della migrazione è specifica di PostgreSQL, e con H2 il test non vedrebbe mai i disallineamenti reali).

**Serve Docker installato e avviato** sulla macchina che esegue i test: il test scarica ed esegue temporaneamente un'immagine `postgres:16-alpine`, la usa, poi la elimina automaticamente.

Se Docker non è disponibile, questo singolo test fallisce con un errore di connessione — gli altri test della suite non ne risentono.

Per eseguire solo questo test:

```bash
./mvnw test -Dtest=FlywayMigrationTest
```

La prima esecuzione è più lenta perché Docker deve scaricare l'immagine di PostgreSQL; le successive sono rapide perché resta in cache locale.

---

## Nota per Linux e macOS

Se dopo aver scaricato il progetto `./mvnw` restituisce "Permission denied", il bit eseguibile è andato perso nel trasferimento. Si ripristina con:

```bash
chmod +x mvnw
```

Su Windows non serve: `mvnw.cmd` funziona comunque.

Se usi Git, puoi renderlo permanente nel repository con:

```bash
git update-index --chmod=+x mvnw
```
