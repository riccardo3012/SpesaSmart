# 🐘 Passare a PostgreSQL

Guida per far usare a SpesaSmart un database permanente invece di H2 in memoria.

**Cosa cambia:** con H2 i dati sparivano a ogni riavvio del backend. Con PostgreSQL restano.

---

## 1. Crea il database

Apri **pgAdmin** oppure il terminale `psql` ed esegui:

```sql
CREATE DATABASE spesasmart;
```

Da terminale sarebbe:

```bash
psql -U postgres
CREATE DATABASE spesasmart;
\q
```

---

## 2. Crea le tabelle (due strade)

### Strada A — Lascia fare a Spring (più semplice)

Non devi fare niente. Il file `application.properties` ha già:

```
spring.jpa.hibernate.ddl-auto=update
```

Questo dice a Spring: *"guarda le classi Java e crea le tabelle che mancano"*. Al primo avvio le tabelle nascono da sole, e i dati restano tra un riavvio e l'altro.

### Strada B — Esegui lo script SQL (più controllo)

Se preferisci creare le tabelle a mano, usa il file:

```
src/main/resources/db/schema_postgresql.sql
```

Da pgAdmin: seleziona il database `spesasmart` → Query Tool → incolla il contenuto → Esegui.

Da terminale:

```bash
psql -U postgres -d spesasmart -f schema_postgresql.sql
```

Se scegli questa strada, in `application.properties` puoi mettere:

```
spring.jpa.hibernate.ddl-auto=validate
```

così Spring verifica soltanto che le tabelle combacino, senza modificarle.

---

## 3. Configura le credenziali

Apri `src/main/resources/application.properties` e controlla queste righe:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/spesasmart
spring.datasource.username=postgres
spring.datasource.password=postgres
```

**Cambia `username` e `password`** con quelle che usi tu su PostgreSQL. Se durante l'installazione hai impostato una password diversa per l'utente `postgres`, mettila lì.

Se PostgreSQL gira su una porta diversa dalla 5432, cambia anche quella nell'URL.

---

## 4. Avvia

In IntelliJ premi il ▶️ verde su `SpesaSmartApplication`.

Al primo avvio vedrai nella console:

```
✅ Utenti di test inizializzati.
✅ Catene di supermercati inizializzate.
Started SpesaSmartApplication
```

Dal secondo avvio in poi quei due messaggi **non compaiono più**: è normale e significa che i dati sono già lì, salvati.

---

## 5. Verifica che funzioni

Prova così:

1. Avvia il backend, accedi dall'app e crea qualcosa (una carta fedeltà, un gruppo)
2. **Spegni** il backend
3. **Riaccendilo**
4. Ricarica l'app: quello che avevi creato deve essere ancora lì

Se lo ritrovi, la migrazione è riuscita.

---

## Utenti di test

Vengono creati al primo avvio, come prima:

| Email | Password | Ruolo |
|-------|----------|-------|
| admin@spesasmart.it | Admin123! | ADMIN |
| pro@spesasmart.it | Pro123! | UTENTE_PRO |
| mario@test.it | Base123! | UTENTE_BASE |
| giulia@test.it | Base123! | UTENTE_BASE |

---

## Problemi frequenti

**"Connection refused" / "Connection to localhost:5432 refused"**
PostgreSQL non è avviato. Su Windows controlla nei Servizi che `postgresql-x64-…` sia in esecuzione.

**"password authentication failed for user postgres"**
Username o password sbagliati in `application.properties`. Verifica quelli che usi in pgAdmin.

**"database spesasmart does not exist"**
Manca il passo 1: crea il database.

**Voglio ripartire da zero con i dati**
Elimina e ricrea il database:
```sql
DROP DATABASE spesasmart;
CREATE DATABASE spesasmart;
```

---

## Tornare a H2

Se vuoi rimettere il database temporaneo, in `application.properties` commenta il blocco PostgreSQL e decommenta quello H2 (le istruzioni sono già scritte dentro il file).
