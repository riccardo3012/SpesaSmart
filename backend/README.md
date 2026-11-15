# 🛒 SpesaSmart — Backend Spring Boot

API REST con autenticazione JWT e gestione utenti a tre ruoli (BASE / PRO / ADMIN).

## ▶️ Come avviare in IntelliJ IDEA

1. **File → Open** e seleziona la cartella `backend` (quella con il `pom.xml`)
2. IntelliJ riconosce il progetto Maven e scarica le dipendenze automaticamente
3. Attendi il completamento dell'indicizzazione (in basso a destra)
4. Apri `SpesaSmartApplication.java` e clicca sul ▶️ verde accanto a `main`

Oppure da terminale (serve **Java 17+** e **Maven**):

```bash
cd backend
mvn spring-boot:run
```

Il server parte su **http://localhost:8080**

## 🗄️ Database H2 (in memoria)

Console web: **http://localhost:8080/h2-console**

| Campo | Valore |
|-------|--------|
| JDBC URL | `jdbc:h2:mem:spesasmartdb` |
| Username | `sa` |
| Password | *(vuota)* |

Il database viene ricreato a ogni avvio e popolato automaticamente.

## 👤 Utenti di test (creati all'avvio)

| Email | Password | Ruolo |
|-------|----------|-------|
| admin@spesasmart.it | Admin123! | ADMIN |
| pro@spesasmart.it | Pro123! | UTENTE_PRO |
| mario@test.it | Base123! | UTENTE_BASE |
| giulia@test.it | Base123! | UTENTE_BASE |
| disattivato@test.it | Base123! | UTENTE_BASE (disattivato) |

## 📡 Endpoint principali

### Autenticazione (pubblici)
- `POST /api/auth/registra` — crea account BASE
- `POST /api/auth/login` — login, restituisce JWT + refresh token
- `POST /api/auth/refresh` — rinnova il JWT

### Profilo (autenticati)
- `GET /api/utenti/me` — il proprio profilo
- `PUT /api/utenti/me` — aggiorna profilo
- `PUT /api/utenti/me/password` — cambia password
- `POST /api/auth/logout` — logout

### Admin (solo ADMIN)
- `GET /api/admin/stats` — statistiche
- `GET /api/admin/utenti` — lista utenti (paginata)
- `PATCH /api/admin/utenti/{id}/pro` — promuovi a PRO
- `PATCH /api/admin/utenti/{id}/toggle-attivo` — attiva/disattiva
- `DELETE /api/admin/utenti/{id}` — elimina

## 🔐 Come usare il token

Dopo il login, includi il token in ogni richiesta protetta:

```
Authorization: Bearer <il-tuo-access-token>
```

## 📁 Struttura

```
src/main/java/com/spesasmart/
├── SpesaSmartApplication.java   # Avvio
├── config/SecurityConfig.java   # Sicurezza + CORS
├── security/                    # JWT
├── model/                       # Entità (Utente, Ruolo, ...)
├── repository/                  # Accesso dati JPA
├── service/                     # Logica di business
├── controller/                  # API REST
├── dto/                         # Oggetti richiesta/risposta
└── exception/                   # Gestione errori
```

## ⚙️ Configurazione

Tutto in `src/main/resources/application.properties`.
Per la produzione cambia `app.jwt.secret` e passa da H2 a PostgreSQL.
