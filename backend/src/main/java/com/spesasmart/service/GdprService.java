package com.spesasmart.service;

import com.spesasmart.model.*;
import com.spesasmart.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Gestione dei diritti dell'utente sui propri dati (GDPR).
 *
 * - Esportazione: l'utente può scaricare tutto ciò che l'app sa di lui.
 * - Cancellazione: l'utente può eliminare definitivamente il proprio account.
 *
 * Riferimenti: GDPR art. 15 (accesso), art. 17 (cancellazione),
 * art. 20 (portabilità dei dati).
 */
@Service
@Transactional
public class GdprService {

    private static final Logger log = LoggerFactory.getLogger(GdprService.class);
    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    /**
     * Le date sono salvate nel fuso del server (UTC su Render): si
     * convertono nell'ora italiana, altrimenti risulterebbero indietro
     * di 1-2 ore (e a cavallo della mezzanotte, del giorno prima).
     */
    private static final java.time.ZoneId ORA_ITALIANA = java.time.ZoneId.of("Europe/Rome");

    private static String formatta(java.time.LocalDateTime quando) {
        if (quando == null) return null;
        return quando.atZone(java.time.ZoneId.systemDefault())
                     .withZoneSameInstant(ORA_ITALIANA)
                     .format(FMT);
    }

    private final UtenteRepository        utenteRepo;
    private final CartaFedeltaRepository  carteRepo;
    private final PrezzoRepository        prezziRepo;
    private final GruppoRepository        gruppiRepo;
    private final MembroGruppoRepository  membriRepo;
    private final GruppoService           gruppoService;
    private final SessioneService         sessioneService;
    private final SincronizzazioneService sincronizzazione;
    private final DatoUtenteRepository    datiRepo;

    public GdprService(UtenteRepository utenteRepo,
                       CartaFedeltaRepository carteRepo,
                       PrezzoRepository prezziRepo,
                       GruppoRepository gruppiRepo,
                       MembroGruppoRepository membriRepo,
                       GruppoService gruppoService,
                       SessioneService sessioneService,
                       SincronizzazioneService sincronizzazione,
                       DatoUtenteRepository datiRepo) {
        this.utenteRepo = utenteRepo;
        this.carteRepo  = carteRepo;
        this.prezziRepo = prezziRepo;
        this.gruppiRepo = gruppiRepo;
        this.membriRepo    = membriRepo;
        this.gruppoService  = gruppoService;
        this.sessioneService = sessioneService;
        this.sincronizzazione = sincronizzazione;
        this.datiRepo = datiRepo;
    }

    // ══════════════════════════════════════════════════════════
    //  ESPORTAZIONE DATI (art. 15 e 20 GDPR)
    // ══════════════════════════════════════════════════════════

    /**
     * Raccoglie tutti i dati personali dell'utente in una struttura
     * che il frontend può salvare come file JSON.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> esportaDati(Utente utente) {
        Map<String, Object> export = new LinkedHashMap<>();

        // Informazioni sull'esportazione
        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("applicazione", "SpesaSmart");
        meta.put("dataEsportazione", formatta(java.time.LocalDateTime.now()));
        meta.put("fusoOrario", "Ora italiana (Europe/Rome)");
        meta.put("nota", "Questo file contiene tutti i dati personali associati al tuo account.");
        export.put("informazioni", meta);

        // Dati del profilo
        Map<String, Object> profilo = new LinkedHashMap<>();
        profilo.put("id", utente.getId());
        profilo.put("nome", utente.getNome());
        profilo.put("cognome", utente.getCognome());
        profilo.put("email", utente.getEmail());
        profilo.put("telefono", utente.getTelefono());
        profilo.put("dataNascita", utente.getDataNascita() != null ? utente.getDataNascita().toString() : null);
        profilo.put("ruolo", utente.getRuolo() != null ? utente.getRuolo().name() : null);
        profilo.put("emailVerificata", utente.isEmailVerificata());
        profilo.put("accountAttivo", utente.isAttivo());
        profilo.put("registratoIl", formatta(utente.getCreatoIl()));
        profilo.put("ultimoAccesso", formatta(utente.getUltimoAccesso()));
        // La password non viene mai esportata: è cifrata e non recuperabile
        export.put("profilo", profilo);

        // Carte fedeltà
        List<Map<String, Object>> carte = carteRepo.findByUtenteOrderByCreataIlDesc(utente).stream()
                .map(c -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("negozio", c.getNome());
                    m.put("codice", c.getCodice());
                    m.put("haImmagine", c.getImmagine() != null && !c.getImmagine().isBlank());
                    m.put("aggiuntaIl", formatta(c.getCreataIl()));
                    return m;
                })
                .collect(Collectors.toList());
        export.put("carteFedelta", carte);

        // Gruppi di cui fa parte
        List<Map<String, Object>> gruppi = gruppiRepo.findGruppiDiUtente(utente.getId()).stream()
                .map(g -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("nome", g.getNome());
                    m.put("sonoIlCreatore", g.getCreatore().getId().equals(utente.getId()));
                    m.put("creatoIl", formatta(g.getCreatoIl()));
                    return m;
                })
                .collect(Collectors.toList());
        export.put("gruppi", gruppi);

        // Prezzi contribuiti alla community
        List<Map<String, Object>> prezzi = prezziRepo.findAll().stream()
                .filter(p -> p.getInsertoDa() != null && p.getInsertoDa().getId().equals(utente.getId()))
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("prodotto", p.getProdottoNome() != null ? p.getProdottoNome() : p.getProdottoId());
                    m.put("supermercato", p.getSupermercato() != null ? p.getSupermercato().getEtichetta() : null);
                    m.put("citta", p.getCitta());
                    m.put("prezzo", p.getPrezzo());
                    m.put("unita", p.getUnita());
                    m.put("inseritoIl", formatta(p.getInsertoIl()));
                    return m;
                })
                .collect(Collectors.toList());
        export.put("prezziContribuiti", prezzi);

        // Copie sincronizzate tra i dispositivi (lista, frigo, preferiti...)
        Map<String, Object> sincronizzati = new LinkedHashMap<>();
        sincronizzazione.tutti(utente).forEach((chiave, copia) -> sincronizzati.put(chiave, copia.valore()));
        export.put("datiSincronizzati", sincronizzati);

        export.put("notaDatiLocali",
            "Lista della spesa, frigo, preferiti, storico e piano spesa sono salvati sul tuo " +
            "dispositivo; se hai effettuato l'accesso, una copia è conservata sui nostri server " +
            "per sincronizzarli tra i tuoi dispositivi (vedi datiSincronizzati).");

        log.info("Esportazione dati richiesta dall'utente id={}", utente.getId());
        return export;
    }

    // ══════════════════════════════════════════════════════════
    //  CANCELLAZIONE ACCOUNT (art. 17 GDPR — diritto all'oblio)
    // ══════════════════════════════════════════════════════════

    /**
     * Elimina definitivamente l'account e tutti i dati collegati.
     *
     * Cosa viene eliminato:
     *  - profilo utente, token di sessione
     *  - carte fedeltà
     *  - appartenenza ai gruppi (e i gruppi rimasti senza membri)
     *
     * Cosa viene reso anonimo invece che eliminato:
     *  - i prezzi condivisi restano (sono un bene comune della community)
     *    ma perdono il collegamento all'utente
     */
    public void cancellaAccount(Utente utente) {
        Long id = utente.getId();
        log.info("Avvio cancellazione account id={}", id);

        // 1. Rendi anonimi i prezzi condivisi (restano utili agli altri utenti)
        prezziRepo.findAll().stream()
                .filter(p -> p.getInsertoDa() != null && p.getInsertoDa().getId().equals(id))
                .forEach(p -> {
                    p.setInsertoDa(null);
                    prezziRepo.save(p);
                });

        // 2. Elimina le carte fedeltà
        carteRepo.findByUtenteOrderByCreataIlDesc(utente)
                 .forEach(carteRepo::delete);

        // 3. Uscita dai gruppi.
        //
        // La stessa logica di trasferimento della proprietà usata quando
        // un utente esce volontariamente da un gruppo (GruppoService) si
        // applica anche qui: nessun gruppo altrui deve sparire perché uno
        // dei suoi membri cancella l'account.
        List<Gruppo> gruppiUtente = gruppiRepo.findGruppiDiUtente(id);
        for (Gruppo g : gruppiUtente) {
            membriRepo.findByGruppoAndUtente(g, utente).ifPresent(membriRepo::delete);
            gruppoService.rimuoviUtenteDalGruppo(g, id);
        }

        // 3b. Elimina le copie sincronizzate dei dati personali.
        // Lo farebbe anche ON DELETE CASCADE (V8), ma esplicito non dipende
        // dal database.
        datiRepo.eliminaDiUtente(utente);

        // 4. Revoca i token di sessione
        // Chiude sessioni E token insieme: prima venivano eliminati
        // solo i token di rinnovo, lasciando le sessioni attive.
        sessioneService.revocaTutte(utente);

        // 5. Elimina l'utente
        utenteRepo.delete(utente);

        log.info("Account id={} eliminato definitivamente", id);
    }
}
