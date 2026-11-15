package com.spesasmart.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limita il numero di richieste per prevenire attacchi a forza bruta.
 *
 * Tiene traccia dei tentativi per chiave (email o indirizzo IP) e blocca
 * temporaneamente chi supera la soglia.
 *
 * NOTA PER LA PRODUZIONE: questa implementazione tiene i contatori in memoria,
 * quindi funziona solo con una singola istanza del server. Se un domani
 * l'applicazione girerà su più server contemporaneamente, questi dati andranno
 * spostati su un archivio condiviso (es. Redis).
 */
@Service
public class RateLimitService {

    private static final Logger log = LoggerFactory.getLogger(RateLimitService.class);

    // Soglie per il login.
    //
    // Il limite per email è volutamente più alto di quello per dispositivo:
    // un blocco rigido sull'email si può usare CONTRO il legittimo
    // proprietario di un account. Basterebbe conoscere l'indirizzo di
    // qualcuno e sbagliare la password cinque volte per tenerlo fuori dal
    // proprio account, ripetendo all'infinito.
    //
    // Il limite vero è quindi sul dispositivo che tenta: chi attacca deve
    // passare da lì. Quello sull'email resta come rete di sicurezza contro
    // tentativi distribuiti, ma con una soglia molto più alta.
    private static final int      MAX_TENTATIVI_IP    = 5;
    private static final int      MAX_TENTATIVI_EMAIL = 20;
    private static final Duration BLOCCO_LOGIN        = Duration.ofMinutes(15);

    // Soglie per la registrazione (per IP, contro creazione massiva di account)
    private static final int      MAX_REGISTRAZIONI = 3;
    private static final Duration FINESTRA_REGISTRAZIONI = Duration.ofHours(1);

    // Soglie per il recupero password.
    //
    // Come per il login, il limite stretto è sul dispositivo: senza,
    // chiunque conosca l'email di qualcuno potrebbe riempirgli la casella
    // di richieste e poi impedirgli di chiederne una vera.
    // Il limite per email è più alto e serve solo a evitare che lo stesso
    // indirizzo riceva decine di messaggi da dispositivi diversi.
    private static final int      MAX_RECUPERI_IP    = 5;
    private static final int      MAX_RECUPERI_EMAIL = 10;
    private static final Duration FINESTRA_RECUPERO  = Duration.ofHours(1);

    // Soglie per l'inserimento prezzi (contro inquinamento dei dati)
    private static final int      MAX_PREZZI_ORA = 30;
    private static final Duration FINESTRA_PREZZI = Duration.ofHours(1);

    private final Map<String, Contatore> tentativiLogin       = new ConcurrentHashMap<>();
    private final Map<String, Contatore> tentativiRegistrazione = new ConcurrentHashMap<>();
    private final Map<String, Contatore> inserimentiPrezzi     = new ConcurrentHashMap<>();
    private final Map<String, Contatore> richiesteRecupero     = new ConcurrentHashMap<>();

    // ══════════════════════════════════════════════════════════
    //  LOGIN
    // ══════════════════════════════════════════════════════════

    /** Verifica una singola chiave contro la propria soglia. */
    private boolean superata(String chiave, int soglia) {
        Contatore c = tentativiLogin.get(normalizza(chiave));
        if (c == null) return false;
        if (c.scaduto(BLOCCO_LOGIN)) {
            tentativiLogin.remove(normalizza(chiave));
            return false;
        }
        return c.conteggio >= soglia;
    }

    /**
     * True se il tentativo di accesso va rifiutato.
     *
     * Si considerano insieme il dispositivo che tenta (soglia bassa) e
     * l'account bersaglio (soglia alta): così un aggressore non può
     * bloccare l'account di qualcun altro con pochi tentativi.
     */
    public boolean loginBloccato(String email, String ip) {
        return superata("ip:" + ip, MAX_TENTATIVI_IP)
            || superata("email:" + email, MAX_TENTATIVI_EMAIL);
    }

    /** Variante per usi diversi dal login, come il recupero password. */
    public boolean loginBloccato(String chiave) {
        return superata(chiave, MAX_TENTATIVI_IP);
    }

    /** Minuti che mancano allo sblocco. */
    public long minutiAllaRiapertura(String chiave) {
        Contatore c = tentativiLogin.get(normalizza(chiave));
        if (c == null) return 0;
        long trascorsi = Duration.between(c.primoTentativo, Instant.now()).toMinutes();
        return Math.max(1, BLOCCO_LOGIN.toMinutes() - trascorsi);
    }

    /** Minuti allo sblocco considerando dispositivo e account. */
    public long minutiAllaRiapertura(String email, String ip) {
        return Math.max(minutiAllaRiapertura("ip:" + ip),
                        minutiAllaRiapertura("email:" + email));
    }

    /** Registra un tentativo di login fallito. */
    public void loginFallito(String chiave) {
        String k = normalizza(chiave);
        Contatore c = tentativiLogin.compute(k, (key, esistente) -> {
            if (esistente == null || esistente.scaduto(BLOCCO_LOGIN)) return new Contatore();
            esistente.incrementa();
            return esistente;
        });
        if (c.conteggio >= MAX_TENTATIVI_IP) {
            log.warn("Troppi tentativi di login falliti per '{}'. Bloccato per {} minuti.",
                     mascheraChiave(k), BLOCCO_LOGIN.toMinutes());
        }
    }

    /** Azzera i tentativi dopo un login riuscito. */
    public void loginRiuscito(String chiave) {
        tentativiLogin.remove(normalizza(chiave));
    }

    /** Registra un tentativo fallito su entrambe le chiavi. */
    public void loginFallito(String email, String ip) {
        loginFallito("ip:" + ip);
        loginFallito("email:" + email);
    }

    /** Azzera i contatori di entrambe le chiavi dopo un accesso riuscito. */
    public void loginRiuscito(String email, String ip) {
        loginRiuscito("ip:" + ip);
        loginRiuscito("email:" + email);
    }

    // ══════════════════════════════════════════════════════════
    //  REGISTRAZIONE
    // ══════════════════════════════════════════════════════════

    public boolean registrazioneBloccata(String ip) {
        Contatore c = tentativiRegistrazione.get(normalizza(ip));
        if (c == null) return false;
        if (c.scaduto(FINESTRA_REGISTRAZIONI)) {
            tentativiRegistrazione.remove(normalizza(ip));
            return false;
        }
        return c.conteggio >= MAX_REGISTRAZIONI;
    }

    public void registrazioneEffettuata(String ip) {
        String k = normalizza(ip);
        tentativiRegistrazione.compute(k, (key, esistente) -> {
            if (esistente == null || esistente.scaduto(FINESTRA_REGISTRAZIONI)) return new Contatore();
            esistente.incrementa();
            return esistente;
        });
    }

    // ══════════════════════════════════════════════════════════
    //  RECUPERO PASSWORD
    // ══════════════════════════════════════════════════════════

    private boolean recuperoSuperato(String chiave, int soglia) {
        Contatore c = richiesteRecupero.get(normalizza(chiave));
        if (c == null) return false;
        if (c.scaduto(FINESTRA_RECUPERO)) {
            richiesteRecupero.remove(normalizza(chiave));
            return false;
        }
        return c.conteggio >= soglia;
    }

    /** True se la richiesta di recupero va rifiutata. */
    public boolean recuperoBloccato(String email, String ip) {
        return recuperoSuperato("ip:" + ip, MAX_RECUPERI_IP)
            || recuperoSuperato("email:" + email, MAX_RECUPERI_EMAIL);
    }

    /** Registra una richiesta di recupero su entrambe le chiavi. */
    public void recuperoRichiesto(String email, String ip) {
        for (String k : new String[]{ "ip:" + ip, "email:" + email }) {
            String chiave = normalizza(k);
            richiesteRecupero.compute(chiave, (key, esistente) -> {
                if (esistente == null || esistente.scaduto(FINESTRA_RECUPERO)) return new Contatore();
                esistente.incrementa();
                return esistente;
            });
        }
    }

    /** Minuti mancanti prima di poter richiedere di nuovo. */
    public long minutiAlProssimoRecupero(String email, String ip) {
        long max = 0;
        for (String k : new String[]{ "ip:" + ip, "email:" + email }) {
            Contatore c = richiesteRecupero.get(normalizza(k));
            if (c == null) continue;
            long trascorsi = Duration.between(c.primoTentativo, Instant.now()).toMinutes();
            max = Math.max(max, Math.max(1, FINESTRA_RECUPERO.toMinutes() - trascorsi));
        }
        return max;
    }

    // ══════════════════════════════════════════════════════════
    //  INSERIMENTO PREZZI (anti-inquinamento dati)
    // ══════════════════════════════════════════════════════════

    public boolean prezziBloccati(String chiaveUtente) {
        Contatore c = inserimentiPrezzi.get(normalizza(chiaveUtente));
        if (c == null) return false;
        if (c.scaduto(FINESTRA_PREZZI)) {
            inserimentiPrezzi.remove(normalizza(chiaveUtente));
            return false;
        }
        return c.conteggio >= MAX_PREZZI_ORA;
    }

    public void prezzoInserito(String chiaveUtente) {
        String k = normalizza(chiaveUtente);
        inserimentiPrezzi.compute(k, (key, esistente) -> {
            if (esistente == null || esistente.scaduto(FINESTRA_PREZZI)) return new Contatore();
            esistente.incrementa();
            return esistente;
        });
    }

    // ══════════════════════════════════════════════════════════
    //  PULIZIA PERIODICA
    // ══════════════════════════════════════════════════════════

    /**
     * Azzera tutti i contatori.
     * Usato dai test automatici, che altrimenti si influenzerebbero
     * a vicenda: i contatori vivono in memoria e sopravvivono da un
     * test al successivo.
     */
    public void azzeraTutto() {
        tentativiLogin.clear();
        tentativiRegistrazione.clear();
        inserimentiPrezzi.clear();
        richiesteRecupero.clear();
    }

    /** Rimuove i contatori scaduti per non far crescere la memoria all'infinito. */
    public void pulisciScaduti() {
        tentativiLogin.entrySet().removeIf(e -> e.getValue().scaduto(BLOCCO_LOGIN));
        tentativiRegistrazione.entrySet().removeIf(e -> e.getValue().scaduto(FINESTRA_REGISTRAZIONI));
        inserimentiPrezzi.entrySet().removeIf(e -> e.getValue().scaduto(FINESTRA_PREZZI));
        richiesteRecupero.entrySet().removeIf(e -> e.getValue().scaduto(FINESTRA_RECUPERO));
    }

    // ══════════════════════════════════════════════════════════
    //  SUPPORTO
    // ══════════════════════════════════════════════════════════

    private String normalizza(String s) {
        return s == null ? "" : s.trim().toLowerCase();
    }

    /** Nasconde parte della chiave nei log, per non registrare email intere. */
    private String mascheraChiave(String k) {
        if (k.length() <= 4) return "***";
        return k.substring(0, 2) + "***" + k.substring(k.length() - 2);
    }

    private static class Contatore {
        int     conteggio = 1;
        Instant primoTentativo = Instant.now();

        void incrementa() { conteggio++; }

        boolean scaduto(Duration finestra) {
            return Duration.between(primoTentativo, Instant.now()).compareTo(finestra) > 0;
        }
    }
}
