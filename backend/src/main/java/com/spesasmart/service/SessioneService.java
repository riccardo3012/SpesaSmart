package com.spesasmart.service;

import com.spesasmart.dto.MessageResponse;
import com.spesasmart.dto.SessioneDto;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Sessione;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.SessioneRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Gestione dei dispositivi collegati a un account.
 *
 * Ogni accesso crea una sessione; ogni access token porta con sé
 * l'identificativo della propria. Revocare la sessione rende il token
 * inutilizzabile all'istante, senza aspettarne la scadenza.
 */
@Service
@Transactional
public class SessioneService {

    private static final Logger log = LoggerFactory.getLogger(SessioneService.class);

    private final SessioneRepository     sessioneRepo;
    private final RefreshTokenRepository refreshRepo;

    @Value("${app.jwt.refresh-expiration-ms:604800000}")
    private long durataSessioneMs;

    public SessioneService(SessioneRepository sessioneRepo,
                           RefreshTokenRepository refreshRepo) {
        this.sessioneRepo = sessioneRepo;
        this.refreshRepo  = refreshRepo;
    }

    /**
     * Apre una nuova sessione per un dispositivo.
     * @return l'identificativo da inserire nell'access token
     */
    public String apriSessione(Utente utente, String dispositivo) {
        Sessione s = new Sessione();
        s.setSessioneId(UUID.randomUUID().toString());
        s.setUtente(utente);
        s.setDispositivo(descrizioneLeggibile(dispositivo));
        s.setCreataIl(Instant.now());
        s.setUltimaAttivita(Instant.now());
        s.setScadenza(Instant.now().plusMillis(durataSessioneMs));
        sessioneRepo.save(s);
        return s.getSessioneId();
    }

    /**
     * Quando scade una sessione.
     * Serve a non emettere token di rinnovo che sopravviverebbero alla
     * sessione stessa.
     */
    @Transactional(readOnly = true)
    public Instant scadenzaDi(String sessioneId) {
        if (sessioneId == null) return null;
        return sessioneRepo.findBySessioneId(sessioneId)
                .map(Sessione::getScadenza)
                .orElse(null);
    }

    /** Le sessioni attive dell'utente, per l'elenco dei dispositivi. */
    @Transactional(readOnly = true)
    public List<SessioneDto> sessioniDi(Utente utente, String sessioneCorrente) {
        return sessioneRepo.findByUtenteOrderByUltimaAttivitaDesc(utente).stream()
                .filter(Sessione::isValida)
                .map(s -> SessioneDto.fromEntity(s, s.getSessioneId().equals(sessioneCorrente)))
                .toList();
    }

    /** Disconnette un dispositivo specifico. */
    public MessageResponse revoca(Utente utente, String sessioneId) {
        Sessione s = sessioneRepo.findBySessioneId(sessioneId)
                .orElseThrow(() -> new ApiException("Sessione non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO"));

        // Si può chiudere solo una propria sessione
        if (!s.getUtente().getId().equals(utente.getId())) {
            throw new ApiException("Sessione non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO");
        }

        // Si revocano ENTRAMBI: la sessione blocca l'access token, il
        // refresh token va eliminato perché altrimenti il dispositivo
        // rientrerebbe subito rinnovando la propria sessione.
        sessioneRepo.revoca(sessioneId);
        refreshRepo.deleteBySessioneId(sessioneId);

        log.info("Sessione revocata per l'utente id={}", utente.getId());
        return new MessageResponse("Dispositivo disconnesso.", true);
    }

    /** Disconnette tutti i dispositivi tranne quello che lo richiede. */
    public MessageResponse revocaGliAltri(Utente utente, String sessioneCorrente) {
        // Prima si raccolgono gli identificativi da chiudere, poi si
        // eliminano i relativi token di rinnovo: dopo la revoca non si
        // saprebbe più quali sessioni erano state toccate.
        List<String> daChiudere = sessioneRepo.findByUtenteOrderByUltimaAttivitaDesc(utente)
                .stream()
                .filter(Sessione::isValida)
                .map(Sessione::getSessioneId)
                .filter(sid -> !sid.equals(sessioneCorrente))
                .toList();

        int quante = sessioneCorrente != null
                ? sessioneRepo.revocaTutteTranne(utente, sessioneCorrente)
                : sessioneRepo.revocaTutte(utente);

        daChiudere.forEach(refreshRepo::deleteBySessioneId);
        return new MessageResponse(
            quante > 0
                ? "Disconnessi " + quante + " altri dispositivi."
                : "Non c'erano altri dispositivi collegati.",
            true);
    }

    /**
     * Revoca una sessione senza verificarne la proprietà.
     * Usato internamente dal logout, dove l'identificativo arriva dal
     * token della richiesta ed è quindi già di chi la sta chiudendo.
     */
    public void revocaSilenziosa(String sessioneId) {
        if (sessioneId == null) return;
        sessioneRepo.revoca(sessioneId);
        refreshRepo.deleteBySessioneId(sessioneId);
    }

    /**
     * Chiude tutte le sessioni di un utente e ne elimina i token.
     *
     * È l'unico punto in cui avviene la disconnessione totale: chiamarlo
     * garantisce che sessioni e token di rinnovo spariscano insieme.
     * Prima le due operazioni erano ripetute in sei posti diversi, e in
     * uno di questi (la cancellazione account) ne veniva fatta solo metà.
     *
     * Da usare per: logout globale, cambio password, reset password,
     * disattivazione da amministratore, cancellazione account.
     */
    public void revocaTutte(Utente utente) {
        sessioneRepo.revocaTutte(utente);
        refreshRepo.deleteByUtente(utente);
        log.info("Tutte le sessioni chiuse per l'utente id={}", utente.getId());
    }

    /**
     * Ogni quanto aggiornare il momento dell'ultima attività.
     *
     * Serve a non scrivere sul database a ogni singola richiesta: con
     * l'app aperta si generano decine di chiamate al minuto, e altrettante
     * scritture per un dato che all'utente serve con la precisione di
     * qualche minuto. Nella schermata dei dispositivi la differenza non
     * si nota, sul database sì.
     */
    private static final Duration INTERVALLO_ATTIVITA = Duration.ofMinutes(5);

    /**
     * Segna che la sessione è ancora in uso.
     *
     * Riceve la sessione già caricata perché chi chiama (il filtro di
     * autenticazione) l'ha appena letta per verificarla: rileggerla qui
     * raddoppierebbe le interrogazioni al database a ogni richiesta.
     *
     * Scrive solo se l'ultimo aggiornamento è abbastanza vecchio.
     */
    public void segnaAttivita(Sessione sessione) {
        if (sessione == null) return;
        try {
            Instant ultima = sessione.getUltimaAttivita();
            boolean scrivere = ultima == null
                    || Duration.between(ultima, Instant.now()).compareTo(INTERVALLO_ATTIVITA) > 0;
            if (scrivere) {
                sessioneRepo.segnaAttivita(sessione.getSessioneId(), Instant.now());
            }
        } catch (Exception e) {
            // Non è un'informazione critica: se fallisce, si prosegue
            log.debug("Impossibile aggiornare l'ultima attività: {}", e.getMessage());
        }
    }

    /** Variante che carica la sessione, per chi non ce l'ha già. */
    public void segnaAttivita(String sessioneId) {
        if (sessioneId == null) return;
        sessioneRepo.findBySessioneId(sessioneId).ifPresent(this::segnaAttivita);
    }

    /** Rimuove le sessioni scadute. */
    public void pulisciScadute() {
        sessioneRepo.eliminaScadute(Instant.now());
    }

    /**
     * Ricava una descrizione comprensibile dal campo tecnico inviato dal
     * browser, che è lunghissimo e illeggibile. L'utente deve poter
     * riconoscere il proprio dispositivo nell'elenco.
     */
    private String descrizioneLeggibile(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "Dispositivo sconosciuto";

        String ua = userAgent.toLowerCase();
        String sistema =
              ua.contains("android")             ? "Android"
            : ua.contains("iphone")              ? "iPhone"
            : ua.contains("ipad")                ? "iPad"
            : ua.contains("windows")             ? "Windows"
            : ua.contains("mac os")              ? "Mac"
            : ua.contains("linux")               ? "Linux"
            : "Dispositivo";

        String browser =
              ua.contains("edg/")                ? "Edge"
            : ua.contains("chrome") && !ua.contains("edg/") ? "Chrome"
            : ua.contains("firefox")             ? "Firefox"
            : ua.contains("safari") && !ua.contains("chrome") ? "Safari"
            : "";

        return browser.isEmpty() ? sistema : sistema + " · " + browser;
    }
}
