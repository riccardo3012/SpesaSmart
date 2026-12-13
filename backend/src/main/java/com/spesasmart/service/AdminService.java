package com.spesasmart.service;

import com.spesasmart.dto.AdminModificaUtente;
import com.spesasmart.dto.AdminStats;
import com.spesasmart.dto.MessageResponse;
import com.spesasmart.dto.UtenteDto;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.model.Gruppo;
import com.spesasmart.repository.GruppoRepository;
import com.spesasmart.repository.MembroGruppoRepository;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.UtenteRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Servizio di amministrazione.
 * Espone operazioni riservate agli utenti con ruolo ADMIN.
 */
@Service
@Transactional
public class AdminService {

    private static final Logger log = LoggerFactory.getLogger(AdminService.class);

    private final UtenteRepository       utenteRepo;
    private final GruppoRepository       gruppiRepo;
    private final MembroGruppoRepository membriRepo;
    private final GruppoService          gruppoService;
    private final SessioneService        sessioneService;

    public AdminService(UtenteRepository utenteRepo,
                        GruppoRepository gruppiRepo,
                        MembroGruppoRepository membriRepo,
                        GruppoService gruppoService,
                        SessioneService sessioneService) {
        this.utenteRepo    = utenteRepo;
        this.gruppiRepo    = gruppiRepo;
        this.membriRepo    = membriRepo;
        this.gruppoService  = gruppoService;
        this.sessioneService = sessioneService;
    }

    // ══════════════════════════════════════════════════════════════
    // STATISTICHE
    // ══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public AdminStats getStats() {
        AdminStats stats = new AdminStats();
        stats.setTotaleUtenti(utenteRepo.count());
        stats.setUtentiBase(utenteRepo.countByRuolo(Ruolo.UTENTE_BASE));
        stats.setUtentiPro(utenteRepo.countByRuolo(Ruolo.UTENTE_PRO));
        stats.setAdmins(utenteRepo.countByRuolo(Ruolo.ADMIN));
        stats.setUtentiAttivi(utenteRepo.countByAttivo(true));
        stats.setUtentiDisattivi(utenteRepo.countByAttivo(false));
        return stats;
    }

    // ══════════════════════════════════════════════════════════════
    // LISTA UTENTI (paginata)
    // ══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public Page<UtenteDto> getTuttiGliUtenti(Pageable pageable) {
        return utenteRepo.findAll(pageable).map(UtenteDto::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<UtenteDto> cerca(String query, Pageable pageable) {
        return utenteRepo.cerca(query, pageable).map(UtenteDto::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<UtenteDto> getPerRuolo(Ruolo ruolo, Pageable pageable) {
        return utenteRepo.findByRuolo(ruolo, pageable).map(UtenteDto::fromEntity);
    }

    // ══════════════════════════════════════════════════════════════
    // SINGOLO UTENTE
    // ══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public UtenteDto getById(Long id) {
        return UtenteDto.fromEntity(trovaUtente(id));
    }

    /**
     * Modifica ruolo, stato attivo e scadenza PRO di un utente.
     * Non può modificare la propria entry da admin (protezione anti-lock).
     */
    public UtenteDto modificaUtente(Long id, AdminModificaUtente req, Utente adminCorrente) {
        if (adminCorrente.getId().equals(id)) {
            throw new ApiException(
                "Non puoi modificare il tuo stesso account da questa sezione",
                HttpStatus.BAD_REQUEST);
        }

        Utente utente = trovaUtente(id);

        if (req.getNome()        != null) utente.setNome(req.getNome().trim());
        if (req.getCognome()     != null) utente.setCognome(req.getCognome().trim());
        if (req.getRuolo()       != null) utente.setRuolo(req.getRuolo());
        if (req.getProScadenza() != null) utente.setProScadenza(req.getProScadenza());

        // Se cambio ruolo a PRO senza scadenza specificata → PRO senza fine
        if (req.getRuolo() == Ruolo.UTENTE_PRO && req.getProScadenza() == null) {
            utente.setProScadenza(null); // null = illimitato
        }

        if (req.getAttivo() != null) {
            utente.setAttivo(req.getAttivo());

            if (!req.getAttivo()) {
                // Un account disattivato deve essere fuori subito: si
                // invalidano i token già emessi e si chiudono tutte le
                // sessioni, altrimenti resterebbe collegato dai suoi
                // dispositivi fino alla scadenza naturale dei token.
                utente.invalidaTokenEsistenti();
                sessioneService.revocaTutte(utente);
                log.info("Account disattivato da admin: {} [{}]",
                         utente.getEmail(), adminCorrente.getEmail());
            }
        }

        log.info("Admin {} ha modificato l'utente {} → ruolo: {}, attivo: {}",
                adminCorrente.getEmail(), utente.getEmail(), utente.getRuolo(), utente.isAttivo());

        return UtenteDto.fromEntity(utenteRepo.save(utente));
    }

    /**
     * Promuove un utente BASE a PRO.
     */
    public UtenteDto promuoviAPro(Long id, Utente adminCorrente) {
        Utente utente = trovaUtente(id);
        utente.setRuolo(Ruolo.UTENTE_PRO);
        utente.setProScadenza(null); // PRO illimitato
        log.info("Admin {} ha promosso {} a PRO", adminCorrente.getEmail(), utente.getEmail());
        return UtenteDto.fromEntity(utenteRepo.save(utente));
    }

    /**
     * Riporta un utente PRO a BASE (revoca abbonamento).
     */
    public UtenteDto revocaPro(Long id, Utente adminCorrente) {
        Utente utente = trovaUtente(id);
        utente.setRuolo(Ruolo.UTENTE_BASE);
        utente.setProScadenza(null);
        log.info("Admin {} ha revocato PRO a {}", adminCorrente.getEmail(), utente.getEmail());
        return UtenteDto.fromEntity(utenteRepo.save(utente));
    }

    /**
     * Disattiva/riattiva un account utente.
     */
    public UtenteDto toggleAttivo(Long id, Utente adminCorrente) {
        if (adminCorrente.getId().equals(id)) {
            throw new ApiException("Non puoi disattivare il tuo stesso account", HttpStatus.BAD_REQUEST);
        }
        Utente utente = trovaUtente(id);
        utente.setAttivo(!utente.isAttivo());
        // Disattivando l'account si chiudono immediatamente le sue sessioni
        if (!utente.isAttivo()) {
            utente.invalidaTokenEsistenti();
            sessioneService.revocaTutte(utente);
        }
        log.info("Admin {} ha {} l'account di {}",
                adminCorrente.getEmail(), utente.isAttivo() ? "riattivato" : "disattivato", utente.getEmail());
        return UtenteDto.fromEntity(utenteRepo.save(utente));
    }

    /**
     * Elimina definitivamente un utente.
     * Solo per account inattivi; quelli attivi vanno prima disattivati.
     */
    public MessageResponse eliminaUtente(Long id, Utente adminCorrente) {
        if (adminCorrente.getId().equals(id)) {
            throw new ApiException("Non puoi eliminare il tuo stesso account", HttpStatus.BAD_REQUEST);
        }
        Utente utente = trovaUtente(id);
        if (utente.isAttivo()) {
            throw new ApiException(
                "Disattiva l'account prima di eliminarlo definitivamente",
                HttpStatus.BAD_REQUEST);
        }
        // Prima di cancellare l'utente, i gruppi che aveva creato devono
        // passare a qualcun altro se hanno ancora membri: senza questo
        // passaggio, eliminare l'utente eliminerebbe a cascata anche i
        // gruppi con dentro altre persone.
        for (Gruppo g : gruppiRepo.findGruppiDiUtente(id)) {
            membriRepo.findByGruppoAndUtente(g, utente).ifPresent(membriRepo::delete);
            gruppoService.rimuoviUtenteDalGruppo(g, id);
        }

        sessioneService.revocaTutte(utente);
        utenteRepo.delete(utente);
        log.warn("Admin {} ha eliminato l'utente {} (id: {})",
                adminCorrente.getEmail(), utente.getEmail(), id);
        return new MessageResponse("Utente eliminato definitivamente", true);
    }

    // ── Helper ────────────────────────────────────────────────────────────────
    private Utente trovaUtente(Long id) {
        return utenteRepo.findById(id)
                .orElseThrow(() -> new ApiException("Utente non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }
}
