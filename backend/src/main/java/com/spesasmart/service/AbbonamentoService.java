package com.spesasmart.service;

import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.UtenteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Ciclo di vita dell'abbonamento PRO.
 *
 * Si occupa di tre cose: avvisare chi sta per scadere, riportare alla
 * versione base chi è scaduto, e rinnovare chi paga.
 *
 * COSA SUCCEDE ALLA SCADENZA
 * L'utente torna alla versione base: rivede le pubblicità e non accede
 * più al Piano Spesa. I dati che ha inserito restano tutti nel database,
 * quindi rinnovando ritrova esattamente ciò che aveva. Cancellare il
 * lavoro di qualcuno perché non ha rinnovato lo farebbe solo arrabbiare,
 * senza riportarlo indietro.
 */
@Service
@Transactional
public class AbbonamentoService {

    private static final Logger log = LoggerFactory.getLogger(AbbonamentoService.class);

    /** Quanto dura un abbonamento. */
    private static final int MESI_ABBONAMENTO = 12;

    /**
     * Giorni di anticipo con cui avvisare, dal più lontano al più vicino.
     * Il primo avviso dà tempo di decidere, il secondo è il promemoria.
     */
    private static final int[] GIORNI_AVVISO = { 30, 7 };

    private final UtenteRepository utenteRepo;
    private final EmailService     emailService;

    public AbbonamentoService(UtenteRepository utenteRepo, EmailService emailService) {
        this.utenteRepo   = utenteRepo;
        this.emailService = emailService;
    }

    // ══════════════════════════════════════════════════════════
    //  ATTIVAZIONE E RINNOVO
    // ══════════════════════════════════════════════════════════

    /**
     * Attiva o prolunga l'abbonamento di un anno.
     *
     * Rinnovando prima della scadenza, i giorni residui non si perdono:
     * il nuovo anno parte da dove finiva il precedente.
     */
    public Utente attivaOProlunga(Utente utente) {
        LocalDateTime partenza =
            (utente.getProScadenza() != null && utente.getProScadenza().isAfter(LocalDateTime.now()))
                ? utente.getProScadenza()      // rinnovo anticipato
                : LocalDateTime.now();         // nuova attivazione

        utente.setRuolo(Ruolo.UTENTE_PRO);
        utente.setProScadenza(partenza.plusMonths(MESI_ABBONAMENTO));
        // Azzera gli avvisi: quelli del periodo precedente non valgono più
        utente.setProAvvisoInviato(null);

        Utente salvato = utenteRepo.save(utente);
        log.info("Abbonamento attivato per l'utente id={} fino al {}",
                 utente.getId(), utente.getProScadenza());
        return salvato;
    }

    // ══════════════════════════════════════════════════════════
    //  CONTROLLO PERIODICO
    // ══════════════════════════════════════════════════════════

    /**
     * Riporta alla versione base gli abbonamenti scaduti.
     * @return quanti utenti sono stati aggiornati
     */
    public int applicaScadenze() {
        List<Utente> scaduti = utenteRepo.findProScaduti(LocalDateTime.now());

        for (Utente u : scaduti) {
            u.scadutoIlPro();
            u.setProAvvisoInviato(null);
            utenteRepo.save(u);
            emailService.inviaProScaduto(u.getEmail(), u.getNome());
            log.info("Abbonamento scaduto per l'utente id={}: tornato alla versione base",
                     u.getId());
        }
        return scaduti.size();
    }

    /**
     * Avvisa chi sta per scadere.
     *
     * Ogni utente riceve al massimo un avviso per soglia: il campo che
     * registra l'ultimo inviato impedisce che parta un'email al giorno
     * per tutto il mese precedente alla scadenza.
     *
     * @return quanti avvisi sono stati inviati
     */
    public int inviaAvvisiScadenza() {
        int inviati = 0;

        for (int soglia : GIORNI_AVVISO) {
            LocalDateTime da = LocalDateTime.now();
            LocalDateTime a  = da.plusDays(soglia);

            for (Utente u : utenteRepo.findProInScadenza(da, a)) {
                // Già avvisato per questa soglia o per una più vicina
                if (u.getProAvvisoInviato() != null && u.getProAvvisoInviato() <= soglia) {
                    continue;
                }

                long giorni = u.giorniAllaScadenzaPro();
                emailService.inviaProInScadenza(u.getEmail(), u.getNome(), giorni);

                u.setProAvvisoInviato(soglia);
                utenteRepo.save(u);
                inviati++;
            }
        }
        return inviati;
    }
}
