package com.spesasmart.service;

import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Supermercato;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.SupermercatoRepository;
import com.spesasmart.repository.UtenteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * ATTIVO SOLO CON IL PROFILO "dev".
 *
 * Popola il database all'avvio con:
 *  - utenti di test
 *  - catene di supermercati famose (per la funzione Spesa Smart)
 *
 * Utenti:
 *  admin@spesasmart.it  / Admin123!  → ADMIN
 *  pro@spesasmart.it    / Pro123!    → UTENTE_PRO
 *  mario@test.it        / Base123!   → UTENTE_BASE
 *  giulia@test.it       / Base123!   → UTENTE_BASE
 *  disattivato@test.it  / Base123!   → UTENTE_BASE (disattivato)
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UtenteRepository       utenteRepo;
    private final SupermercatoRepository superRepo;
    private final PasswordEncoder        encoder;
    private final Environment            ambiente;

    public DataInitializer(UtenteRepository utenteRepo,
                           SupermercatoRepository superRepo,
                           PasswordEncoder encoder,
                           Environment ambiente) {
        this.utenteRepo = utenteRepo;
        this.superRepo  = superRepo;
        this.encoder    = encoder;
        this.ambiente   = ambiente;
    }

    /** True se l'applicazione sta girando in ambiente di sviluppo. */
    private boolean inSviluppo() {
        for (String p : ambiente.getActiveProfiles()) {
            if ("dev".equalsIgnoreCase(p)) return true;
        }
        // Se nessun profilo è attivo, per prudenza non si considera sviluppo:
        // meglio non creare utenti di prova che crearli per errore.
        return false;
    }

    @Override
    public void run(String... args) {
        // ── Utenti di prova: SOLO in sviluppo ──
        // In produzione creerebbero account con password note a chiunque.
        if (inSviluppo() && utenteRepo.count() == 0) {
            crea("Admin",    "SpesaSmart",  "admin@spesasmart.it", "Admin123!", Ruolo.ADMIN,        true,  true);
            crea("Laura",    "Pro",         "pro@spesasmart.it",   "Pro123!",   Ruolo.UTENTE_PRO,   true,  true);
            crea("Mario",    "Rossi",       "mario@test.it",       "Base123!",  Ruolo.UTENTE_BASE,  true,  true);
            crea("Giulia",   "Bianchi",     "giulia@test.it",      "Base123!",  Ruolo.UTENTE_BASE,  true,  true);
            crea("Account",  "Disattivato", "disattivato@test.it", "Base123!",  Ruolo.UTENTE_BASE,  false, false);
            log.info("✅ Utenti di test inizializzati.");
        }

        // ── Catene di supermercati: SEMPRE ──
        // Sono dati di riferimento necessari al funzionamento della
        // funzione prezzi, non dati di prova.
        if (superRepo.count() == 0) {
            // Catene famose italiane. Gli alias servono a ricondurre le varianti.
            catena("carrefour", "Carrefour", List.of("carrefour express", "carrefour market", "carrefour italia", "carrefour iper"));
            catena("esselunga", "Esselunga", List.of("esselunga superstore", "la esse"));
            catena("lidl",      "Lidl",      List.of());
            catena("eurospin",  "Eurospin",  List.of());
            catena("conad",     "Conad",     List.of("conad city", "conad superstore", "spesa facile conad"));
            catena("coop",      "Coop",      List.of("ipercoop", "coop f+"));
            catena("pam",       "Pam",       List.of("pam local", "pam panorama", "panorama"));
            catena("md",        "MD",        List.of("md discount"));
            catena("aldi",      "Aldi",      List.of());
            catena("penny",     "Penny",     List.of("penny market"));
            catena("todis",     "Todis",     List.of());
            catena("crai",      "Crai",      List.of());
            log.info("✅ Catene di supermercati inizializzate.");
        }
    }

    private void crea(String nome, String cognome, String email, String pwd,
                      Ruolo ruolo, boolean attivo, boolean emailVerificata) {
        Utente u = new Utente();
        u.setNome(nome);
        u.setCognome(cognome);
        u.setEmail(email);
        u.setPassword(encoder.encode(pwd));
        u.setRuolo(ruolo);
        u.setAttivo(attivo);
        u.setEmailVerificata(emailVerificata);
        utenteRepo.save(u);
        log.debug("  Creato utente: {} [{}]", email, ruolo);
    }

    private void catena(String norm, String etichetta, List<String> alias) {
        superRepo.save(new Supermercato(norm, etichetta, new java.util.ArrayList<>(alias), false));
        log.debug("  Creata catena: {}", etichetta);
    }
}
