package com.spesasmart.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Controlla che la configurazione sia adatta all'ambiente in cui gira.
 *
 * In sviluppo i valori di ripiego vanno benissimo: servono a far partire
 * l'applicazione senza configurare nulla. In produzione invece sono un
 * pericolo, perché una chiave scritta nel codice è nota a chiunque abbia
 * accesso al progetto.
 *
 * Se qualcosa non va, l'avvio viene interrotto: meglio un errore chiaro
 * subito che un'applicazione online con credenziali prevedibili.
 */
@Component
public class ControlloConfigurazione {

    private static final Logger log = LoggerFactory.getLogger(ControlloConfigurazione.class);

    /** Valori di ripiego presenti nel codice: mai accettabili in produzione. */
    private static final List<String> SEGRETI_DI_SVILUPPO = List.of(
        "ChiaveSoloPerSviluppoLocaleNonUsareMaiInProduzione1234567890!!",
        "SpesaSmartSuperSecretKeyChangeInProductionWithAtLeast256BitsLong!!",
        "changeme", "secret", "password", "postgres"
    );

    private static final int LUNGHEZZA_MINIMA_CHIAVE = 32;

    private final Environment ambiente;

    @Value("${app.jwt.secret:}")
    private String chiaveJwt;

    @Value("${DB_SSL:disable}")
    private String cifraturaDatabase;

    @Value("${DB_HOST:}")
    private String hostDatabase;

    @Value("${spring.datasource.password:}")
    private String passwordDatabase;

    @Value("${app.cors.allowed-origins:}")
    private String originiCors;

    @Value("${app.mail.abilitato:false}")
    private boolean mailAbilitata;

    @Value("${app.frontend.url:}")
    private String urlFrontend;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public ControlloConfigurazione(Environment ambiente) {
        this.ambiente = ambiente;
    }

    @PostConstruct
    public void verifica() {
        String[] profili = ambiente.getActiveProfiles();
        boolean produzione = false;
        boolean staging    = false;
        for (String p : profili) {
            if ("prod".equalsIgnoreCase(p))    produzione = true;
            if ("staging".equalsIgnoreCase(p)) staging    = true;
        }

        // Lo staging è un ambiente online come la produzione, quindi
        // deve rispettare le stesse regole su segreti e cifratura.
        // L'unica differenza è la posta, che può restare disattivata:
        // serve a provare l'app, non a scriverle davvero.
        boolean online = produzione || staging;

        // Nessun profilo impostato: è la situazione più pericolosa, perché
        // capita facilmente per dimenticanza (SPRING_PROFILES_ACTIVE non
        // configurato sul server) e porta l'app a girare con i valori di
        // ripiego pensati solo per lo sviluppo locale. Meglio bloccarsi
        // subito con un messaggio chiaro che partire in modo permissivo.
        if (profili.length == 0) {
            throw new IllegalStateException(
                "\n" +
                "═══════════════════════════════════════════════════════════\n" +
                "  AVVIO INTERROTTO — nessun profilo attivo\n" +
                "═══════════════════════════════════════════════════════════\n" +
                "  La variabile SPRING_PROFILES_ACTIVE non è impostata.\n" +
                "  Senza un profilo esplicito l'applicazione userebbe\n" +
                "  configurazioni pensate solo per lo sviluppo locale.\n" +
                "\n" +
                "  Imposta SPRING_PROFILES_ACTIVE con uno di questi:\n" +
                "    dev      sviluppo sul proprio computer\n" +
                "    staging  versione di prova online\n" +
                "    prod     produzione\n" +
                "  a seconda di dove stai avviando l'applicazione.\n" +
                "═══════════════════════════════════════════════════════════\n");
        }

        if (!online) {
            avvisaInSviluppo();
            return;
        }

        // ── Da qui in poi siamo online: nessuna tolleranza sui segreti ──
        List<String> problemi = new ArrayList<>();

        if (chiaveJwt == null || chiaveJwt.isBlank()) {
            problemi.add("Manca la variabile JWT_SECRET.");
        } else {
            if (SEGRETI_DI_SVILUPPO.contains(chiaveJwt)) {
                problemi.add("JWT_SECRET contiene ancora il valore di sviluppo: "
                           + "chiunque potrebbe generare token validi.");
            }
            if (chiaveJwt.length() < LUNGHEZZA_MINIMA_CHIAVE) {
                problemi.add("JWT_SECRET è troppo corta (minimo "
                           + LUNGHEZZA_MINIMA_CHIAVE + " caratteri).");
            }
        }

        if (passwordDatabase == null || passwordDatabase.isBlank()) {
            problemi.add("Manca la password del database (DB_PASSWORD).");
        } else if (SEGRETI_DI_SVILUPPO.contains(passwordDatabase)) {
            problemi.add("La password del database è ancora quella predefinita.");
        }

        if (originiCors != null && originiCors.contains("localhost")) {
            problemi.add("CORS_ORIGINS contiene ancora localhost: "
                       + "indica soltanto il dominio reale dell'applicazione.");
        }

        // Senza invio email attivo, recupero password e verifica indirizzo
        // non funzionano: l'utente resterebbe bloccato fuori dal proprio
        // account senza modo di rientrare.
        // In produzione database e applicazione stanno su macchine diverse:
        // senza cifratura, utenti e password viaggerebbero in chiaro.
        if (!"require".equalsIgnoreCase(cifraturaDatabase)
            && !"verify-full".equalsIgnoreCase(cifraturaDatabase)) {
            problemi.add("DB_SSL deve valere \"require\": senza, la connessione "
                       + "al database non è cifrata.");
        }

        // Un host vuoto significa che si sta puntando al computer locale,
        // che su un server remoto non contiene nessun database.
        if (hostDatabase == null || hostDatabase.isBlank()
            || hostDatabase.contains("localhost") || hostDatabase.startsWith("127.")) {
            problemi.add("DB_HOST non è configurato o punta al computer locale.");
        }

        // In produzione la posta è indispensabile: senza, chi dimentica
        // la password resta fuori dal proprio account per sempre.
        // In staging si tollera che sia spenta, perché serve a provare
        // l'applicazione e non ci sono utenti veri da assistere.
        if (!mailAbilitata && produzione) {
            problemi.add("MAIL_ABILITATO non è attivo: il recupero password "
                       + "e la verifica dell'indirizzo non funzionerebbero.");
        } else if (mailAbilitata) {
            // Con la posta abilitata ma non configurata, l'invio fallisce
            // a ogni tentativo e l'utente non riceve mai nulla, senza che
            // nessuno se ne accorga finché non serve davvero.
            if (mailHost == null || mailHost.isBlank())
                problemi.add("Manca MAIL_HOST: il server di posta non è configurato.");
            if (mailUsername == null || mailUsername.isBlank())
                problemi.add("Manca MAIL_USERNAME.");
            if (mailPassword == null || mailPassword.isBlank())
                problemi.add("Manca MAIL_PASSWORD.");
        }

        // I collegamenti inviati per email si costruiscono da qui: se punta
        // ancora a localhost, chi riceve l'email si troverebbe un indirizzo
        // che sul suo dispositivo non esiste.
        if (urlFrontend == null || urlFrontend.isBlank()) {
            problemi.add("Manca FRONTEND_URL: i collegamenti nelle email "
                       + "non potrebbero essere costruiti.");
        } else if (urlFrontend.contains("localhost") || urlFrontend.startsWith("http://")) {
            problemi.add("FRONTEND_URL deve essere l'indirizzo pubblico in https, "
                       + "non " + urlFrontend);
        }

        if (!problemi.isEmpty()) {
            StringBuilder msg = new StringBuilder(
                "\n" +
                "═══════════════════════════════════════════════════════════\n" +
                "  AVVIO INTERROTTO — configurazione non adatta alla produzione\n" +
                "═══════════════════════════════════════════════════════════\n");
            for (String p : problemi) {
                msg.append("  • ").append(p).append("\n");
            }
            msg.append(
                "\n  Come generare una chiave sicura:\n" +
                "      openssl rand -base64 64\n" +
                "\n  Le variabili vanno impostate nell'ambiente del server,\n" +
                "  non scritte nei file di configurazione.\n" +
                "═══════════════════════════════════════════════════════════\n");
            throw new IllegalStateException(msg.toString());
        }

        log.info("Configurazione di produzione verificata correttamente.");
    }

    /** In sviluppo si segnala soltanto, senza bloccare nulla. */
    private void avvisaInSviluppo() {
        if (chiaveJwt != null && SEGRETI_DI_SVILUPPO.contains(chiaveJwt)) {
            log.warn("Chiave JWT di sviluppo in uso. Va bene in locale, "
                   + "ma ricordati di impostare JWT_SECRET prima di pubblicare.");
        }
    }
}
