package com.spesasmart.service;

import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.security.RateLimitService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * Attività di manutenzione periodiche legate alla sicurezza.
 *
 * Girano automaticamente in sottofondo mentre l'applicazione è attiva.
 */
@Service
public class ManutenzioneService {

    private static final Logger log = LoggerFactory.getLogger(ManutenzioneService.class);

    private final RefreshTokenRepository tokenRepo;
    private final RateLimitService       rateLimit;
    private final RecuperoPasswordService recupero;
    private final SessioneService        sessioni;
    private final AbbonamentoService     abbonamenti;

    public ManutenzioneService(RefreshTokenRepository tokenRepo,
                               RateLimitService rateLimit,
                               RecuperoPasswordService recupero,
                               SessioneService sessioni,
                               AbbonamentoService abbonamenti) {
        this.tokenRepo = tokenRepo;
        this.rateLimit = rateLimit;
        this.recupero  = recupero;
        this.sessioni    = sessioni;
        this.abbonamenti = abbonamenti;
    }

    /**
     * Controlla gli abbonamenti una volta al giorno.
     *
     * Prima si avvisa chi sta per scadere, poi si riportano alla versione
     * base quelli già scaduti: in quest'ordine, chi scade proprio oggi
     * riceve comunque il suo ultimo avviso.
     */
    @Scheduled(cron = "0 0 9 * * *")   // ogni giorno alle 9 del mattino
    @Transactional
    public void controllaAbbonamenti() {
        try {
            int avvisati = abbonamenti.inviaAvvisiScadenza();
            int scaduti  = abbonamenti.applicaScadenze();
            if (avvisati > 0 || scaduti > 0) {
                log.info("Abbonamenti: {} avvisi inviati, {} scaduti", avvisati, scaduti);
            }
        } catch (Exception e) {
            log.error("Errore nel controllo degli abbonamenti", e);
        }
    }

    /**
     * Elimina le sessioni scadute (ogni 6 ore).
     * Senza questa pulizia la tabella crescerebbe indefinitamente:
     * ogni dispositivo che accede lascia una riga che nessuno rimuove.
     */
    @Scheduled(fixedRate = 21_600_000)
    @Transactional
    public void rimuoviSessioniScadute() {
        try {
            sessioni.pulisciScadute();
            log.debug("Pulizia sessioni scadute completata");
        } catch (Exception e) {
            log.warn("Errore nella pulizia delle sessioni: {}", e.getMessage());
        }
    }

    /** Elimina i token di recupero password scaduti (ogni 6 ore). */
    @Scheduled(fixedRate = 21_600_000)
    @Transactional
    public void rimuoviTokenResetScaduti() {
        try {
            recupero.pulisciScaduti();
            log.debug("Pulizia token di recupero password completata");
        } catch (Exception e) {
            log.warn("Errore nella pulizia dei token di recupero: {}", e.getMessage());
        }
    }

    /**
     * Elimina i token di sessione scaduti.
     * Gira ogni ora: evita che il database accumuli token inutili
     * che potrebbero essere usati impropriamente.
     */
    @Scheduled(fixedRate = 3_600_000) // 1 ora
    @Transactional
    public void rimuoviTokenScaduti() {
        try {
            // Rimuove i token scaduti e quelli consumati da più di un giorno:
            // i consumati recenti si tengono per riconoscere un eventuale
            // riutilizzo, che indicherebbe un token rubato.
            Instant ora = Instant.now();
            tokenRepo.deleteScaduti(ora, ora.minus(1, java.time.temporal.ChronoUnit.DAYS));
            log.debug("Pulizia token scaduti completata");
        } catch (Exception e) {
            log.warn("Errore durante la pulizia dei token scaduti: {}", e.getMessage());
        }
    }

    /**
     * Libera la memoria dai contatori di tentativi ormai scaduti.
     * Gira ogni 30 minuti.
     */
    @Scheduled(fixedRate = 1_800_000) // 30 minuti
    public void pulisciContatoriRateLimit() {
        rateLimit.pulisciScaduti();
        log.debug("Pulizia contatori rate limit completata");
    }
}
