package com.spesasmart.service;

import com.spesasmart.dto.*;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.*;
import com.spesasmart.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.data.domain.PageRequest;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Logica dei gruppi di spesa condivisa.
 */
@Service
@Transactional
public class GruppoService {

    /** Ripiano più alto disponibile nel frigo condiviso (0, 1, 2). */
    private static final int RIPIANO_MASSIMO = 2;


    // Caratteri per il codice invito (niente 0/O/1/I per evitare confusione)
    private static final String ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_MEMBRI = 20;

    private final GruppoRepository          gruppoRepo;
    private final MembroGruppoRepository    membroRepo;
    private final VoceGruppoRepository      voceRepo;
    private final VoceFrigoGruppoRepository frigoRepo;
    private final AttivitaGruppoRepository  attivitaRepo;

    public GruppoService(GruppoRepository gruppoRepo,
                         MembroGruppoRepository membroRepo,
                         VoceGruppoRepository voceRepo,
                         VoceFrigoGruppoRepository frigoRepo,
                         AttivitaGruppoRepository attivitaRepo) {
        this.gruppoRepo   = gruppoRepo;
        this.membroRepo   = membroRepo;
        this.voceRepo     = voceRepo;
        this.frigoRepo    = frigoRepo;
        this.attivitaRepo = attivitaRepo;
    }

    // ══════════════════════════════════════════════════════════
    //  REGISTRO ATTIVITÀ
    // ══════════════════════════════════════════════════════════

    /** Annota un evento nella bacheca del gruppo. */
    private void registra(Gruppo g, String tipo, String prodotto, Utente autore) {
        AttivitaGruppo a = new AttivitaGruppo();
        a.setGruppo(g);
        a.setTipo(tipo);
        a.setProdotto(prodotto);
        a.setAutore(autore);
        attivitaRepo.save(a);
    }

    /** Ultimi eventi del gruppo (max 40). */
    @Transactional(readOnly = true)
    public List<AttivitaDto> attivita(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        return attivitaRepo.findByGruppoOrderByCreataIlDesc(g, PageRequest.of(0, 40))
                .stream().map(AttivitaDto::fromEntity).collect(Collectors.toList());
    }

    /** Quante novità non ancora viste da questo membro. */
    @Transactional(readOnly = true)
    public long novitaNonViste(Gruppo g, Utente utente) {
        return membroRepo.findByGruppoAndUtente(g, utente)
                .map(m -> m.getNotificheVisteIl() == null
                        ? attivitaRepo.countByGruppoAndCreataIlAfter(g, LocalDateTime.now().minusYears(1))
                        : attivitaRepo.countByGruppoAndCreataIlAfter(g, m.getNotificheVisteIl()))
                .orElse(0L);
    }

    /** Segna le notifiche come lette. */
    public void segnaNotificheViste(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        membroRepo.findByGruppoAndUtente(g, utente).ifPresent(m -> {
            m.setNotificheVisteIl(LocalDateTime.now());
            membroRepo.save(m);
        });
    }

    // ══════════════════════════════════════════════════════════
    //  FRIGO CONDIVISO
    // ══════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public List<VoceFrigoGruppoDto> frigoGruppo(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        return frigoRepo.findByGruppoOrderByRipianoAscAggiuntoIlAsc(g)
                .stream().map(VoceFrigoGruppoDto::fromEntity).collect(Collectors.toList());
    }

    public VoceFrigoGruppoDto aggiungiAlFrigo(Long gruppoId, NuovaVoceFrigoRequest req, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceFrigoGruppo v = new VoceFrigoGruppo();
        v.setGruppo(g);
        v.setNome(req.getNome().trim());
        v.setEmoji(req.getEmoji() != null ? req.getEmoji() : "🍽️");
        v.setRipiano(Math.max(0, Math.min(RIPIANO_MASSIMO, req.getRipiano())));
        v.setTipo(req.getTipo());
        v.setQuantita(req.getQuantita());
        v.setScadenza(req.getScadenza());
        v.setAggiuntoDa(utente);
        frigoRepo.save(v);
        registra(g, "FRIGO_AGGIUNTO", v.getNome(), utente);
        return VoceFrigoGruppoDto.fromEntity(v);
    }

    /**
     * Modifica un alimento del frigo condiviso.
     *
     * Si aggiornano soltanto i campi effettivamente inviati: prima la
     * scadenza veniva sovrascritta sempre, quindi aggiornare la sola
     * quantità cancellava silenziosamente la data di scadenza.
     */
    public VoceFrigoGruppoDto aggiornaVoceFrigo(Long gruppoId, Long voceId,
                                                AggiornaVoceFrigoRequest req, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceFrigoGruppo v = trovaVoceFrigo(g, voceId);

        if (req.getNome() != null && !req.getNome().isBlank()) v.setNome(req.getNome().trim());
        if (req.getEmoji() != null)    v.setEmoji(req.getEmoji());
        if (req.getTipo() != null)     v.setTipo(req.getTipo());
        if (req.getQuantita() != null) v.setQuantita(req.getQuantita());
        // Anche in aggiornamento il valore va limitato: senza il controllo
        // superiore una chiamata diretta all'API potrebbe impostare un
        // ripiano inesistente, e l'alimento sparirebbe dalla vista.
        if (req.getRipiano() != null) {
            v.setRipiano(Math.max(0, Math.min(RIPIANO_MASSIMO, req.getRipiano())));
        }

        // Scadenza: tre casi distinti
        if (req.isRimuoviScadenza()) {
            v.setScadenza(null);              // richiesta esplicita di toglierla
        } else if (req.getScadenza() != null) {
            v.setScadenza(req.getScadenza()); // nuova data
        }
        // Se non è stato inviato nulla, la data attuale resta com'è

        frigoRepo.save(v);
        return VoceFrigoGruppoDto.fromEntity(v);
    }

    /** Segnala che un alimento è finito: lo marca e avvisa il gruppo. */
    public VoceFrigoGruppoDto segnalaFinito(Long gruppoId, Long voceId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceFrigoGruppo v = trovaVoceFrigo(g, voceId);
        v.setFinito(!v.isFinito());
        frigoRepo.save(v);
        if (v.isFinito()) {
            registra(g, "FRIGO_FINITO", v.getNome(), utente);
        }
        return VoceFrigoGruppoDto.fromEntity(v);
    }

    public void rimuoviDalFrigo(Long gruppoId, Long voceId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceFrigoGruppo v = trovaVoceFrigo(g, voceId);
        String nome = v.getNome();
        frigoRepo.delete(v);
        registra(g, "FRIGO_RIMOSSO", nome, utente);
    }

    private VoceFrigoGruppo trovaVoceFrigo(Gruppo g, Long voceId) {
        VoceFrigoGruppo v = frigoRepo.findById(voceId)
                .orElseThrow(() -> new ApiException("Alimento non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
        if (!v.getGruppo().getId().equals(g.getId())) {
            throw new ApiException("Alimento non appartiene a questo gruppo", HttpStatus.FORBIDDEN);
        }
        return v;
    }

    // ══════════════════════════════════════════════════════════
    // CODICE INVITO
    // ══════════════════════════════════════════════════════════

    /** Genera un codice tipo "AB7X-K3M9" univoco. */
    private String generaCodice() {
        for (int tentativi = 0; tentativi < 50; tentativi++) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 8; i++) {
                if (i == 4) sb.append('-');
                sb.append(ALFABETO.charAt(RANDOM.nextInt(ALFABETO.length())));
            }
            String codice = sb.toString();
            if (!gruppoRepo.existsByCodiceInvito(codice)) return codice;
        }
        throw new ApiException("Impossibile generare il codice, riprova", HttpStatus.INTERNAL_SERVER_ERROR, "RIPROVA");
    }

    // ══════════════════════════════════════════════════════════
    // GRUPPI
    // ══════════════════════════════════════════════════════════

    public GruppoDto creaGruppo(String nome, Utente creatore) {
        Gruppo g = new Gruppo();
        g.setNome(nome.trim());
        g.setCodiceInvito(generaCodice());
        g.setCreatore(creatore);
        gruppoRepo.save(g);

        // Il creatore diventa automaticamente membro
        MembroGruppo m = new MembroGruppo();
        m.setGruppo(g);
        m.setUtente(creatore);
        membroRepo.save(m);

        return GruppoDto.base(g, 1);
    }

    public GruppoDto entraConCodice(String codice, Utente utente) {
        String pulito = codice.trim().toUpperCase();
        Gruppo g = gruppoRepo.findByCodiceInvito(pulito)
                .orElseThrow(() -> new ApiException("Codice non valido. Controlla e riprova.", HttpStatus.NOT_FOUND, "CODICE_GRUPPO_NON_VALIDO"));

        if (membroRepo.existsByGruppoAndUtente(g, utente)) {
            throw new ApiException("Fai già parte di questo gruppo", HttpStatus.CONFLICT, "GIA_NEL_GRUPPO");
        }
        if (membroRepo.countByGruppo(g) >= MAX_MEMBRI) {
            throw new ApiException("Il gruppo ha raggiunto il numero massimo di membri", HttpStatus.CONFLICT, "GRUPPO_PIENO");
        }

        MembroGruppo m = new MembroGruppo();
        m.setGruppo(g);
        m.setUtente(utente);
        membroRepo.save(m);
        registra(g, "MEMBRO_ENTRATO", null, utente);

        return GruppoDto.base(g, (int) membroRepo.countByGruppo(g));
    }

    @Transactional(readOnly = true)
    public List<GruppoDto> mieiGruppi(Utente utente) {
        return gruppoRepo.findGruppiDiUtente(utente.getId()).stream()
                .map(g -> {
                    GruppoDto d = GruppoDto.base(g, (int) membroRepo.countByGruppo(g));
                    d.setNovita(novitaNonViste(g, utente));
                    return d;
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public GruppoDto dettaglioGruppo(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        List<MembroGruppo> membri = membroRepo.findByGruppo(g);
        GruppoDto dto = GruppoDto.base(g, membri.size());
        dto.setMembri(membri.stream()
                .map(m -> MembroDto.fromEntity(m, g.getCreatore().getId()))
                .collect(Collectors.toList()));
        return dto;
    }

    /** Esce dal gruppo. Se è il creatore e resta solo lui, il gruppo viene eliminato. */
    public void esciDalGruppo(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        MembroGruppo m = membroRepo.findByGruppoAndUtente(g, utente)
                .orElseThrow(() -> new ApiException("Non fai parte di questo gruppo", HttpStatus.FORBIDDEN, "NON_NEL_GRUPPO"));
        membroRepo.delete(m);
        rimuoviUtenteDalGruppo(g, utente.getId());
    }

    /**
     * Gestisce cosa succede a un gruppo quando uno dei suoi membri se ne va,
     * per qualunque motivo: uscita volontaria, eliminazione dell'account da
     * parte di un amministratore, o cancellazione da parte dell'utente stesso.
     *
     * Chiamare questo metodo DOPO aver già rimosso il membro dalla tabella
     * membri_gruppo (con membroRepo.delete o equivalente): qui si valuta solo
     * cosa fare del gruppo rimasto.
     *
     * Regola: se il gruppo resta vuoto viene eliminato. Se invece chi se ne va
     * era il creatore ma il gruppo è ancora popolato, la proprietà passa al
     * membro rimasto che è entrato per primo — il gruppo continua a vivere
     * per chi lo sta ancora usando.
     */
    public void rimuoviUtenteDalGruppo(Gruppo g, Long idUtenteUscito) {
        long rimasti = membroRepo.countByGruppo(g);

        if (rimasti == 0) {
            gruppoRepo.delete(g);
            return;
        }

        boolean eraIlCreatore = g.getCreatore() != null
                && g.getCreatore().getId().equals(idUtenteUscito);

        if (eraIlCreatore) {
            membroRepo.findByGruppo(g).stream()
                    .min(java.util.Comparator.comparing(MembroGruppo::getEntratoIl))
                    .ifPresent(nuovo -> {
                        g.setCreatore(nuovo.getUtente());
                        gruppoRepo.save(g);
                    });
        }
    }

    // ══════════════════════════════════════════════════════════
    // LISTA CONDIVISA
    // ══════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public List<VoceGruppoDto> listaGruppo(Long gruppoId, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        return voceRepo.findByGruppoOrderByAggiuntoIlAsc(g).stream()
                .map(VoceGruppoDto::fromEntity)
                .collect(Collectors.toList());
    }

    public VoceGruppoDto aggiungiVoce(Long gruppoId, NuovaVoceGruppoRequest req, Utente utente) {
        Gruppo g = trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceGruppo v = new VoceGruppo();
        v.setGruppo(g);
        v.setNome(req.getNome().trim());
        v.setEmoji(req.getEmoji() != null ? req.getEmoji() : "🛒");
        v.setQuantita(req.getQuantita());
        v.setAggiuntoDa(utente);
        voceRepo.save(v);
        registra(g, "LISTA_AGGIUNTA", v.getNome(), utente);
        return VoceGruppoDto.fromEntity(v);
    }

    public VoceGruppoDto togglePreso(Long gruppoId, Long voceId, Utente utente) {
        trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceGruppo v = voceRepo.findById(voceId)
                .orElseThrow(() -> new ApiException("Prodotto non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
        if (!v.getGruppo().getId().equals(gruppoId)) {
            throw new ApiException("Prodotto non appartiene a questo gruppo", HttpStatus.FORBIDDEN);
        }
        v.setPreso(!v.isPreso());
        voceRepo.save(v);
        if (v.isPreso()) registra(v.getGruppo(), "LISTA_PRESA", v.getNome(), utente);
        return VoceGruppoDto.fromEntity(v);
    }

    public void eliminaVoce(Long gruppoId, Long voceId, Utente utente) {
        trovaGruppoVerificandoMembro(gruppoId, utente);
        VoceGruppo v = voceRepo.findById(voceId)
                .orElseThrow(() -> new ApiException("Prodotto non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
        if (!v.getGruppo().getId().equals(gruppoId)) {
            throw new ApiException("Prodotto non appartiene a questo gruppo", HttpStatus.FORBIDDEN);
        }
        voceRepo.delete(v);
    }

    // ══════════════════════════════════════════════════════════
    // HELPER
    // ══════════════════════════════════════════════════════════

    /** Trova il gruppo e verifica che l'utente ne faccia parte. */
    private Gruppo trovaGruppoVerificandoMembro(Long gruppoId, Utente utente) {
        Gruppo g = gruppoRepo.findById(gruppoId)
                .orElseThrow(() -> new ApiException("Gruppo non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
        if (!membroRepo.existsByGruppoAndUtente(g, utente)) {
            throw new ApiException("Non fai parte di questo gruppo", HttpStatus.FORBIDDEN, "NON_NEL_GRUPPO");
        }
        return g;
    }
}
