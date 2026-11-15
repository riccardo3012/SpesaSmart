package com.spesasmart.service;

import com.spesasmart.model.Gruppo;
import com.spesasmart.model.MembroGruppo;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.GruppoRepository;
import com.spesasmart.repository.MembroGruppoRepository;
import com.spesasmart.repository.UtenteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;


import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifica cosa succede a un gruppo quando qualcuno se ne va.
 *
 * La regola è: se restano altri membri il gruppo sopravvive, e se ad
 * andarsene era il creatore la proprietà passa a chi è entrato per primo
 * tra i rimasti. Solo i gruppi rimasti vuoti vengono eliminati.
 *
 * Questa logica esiste perché prima la cancellazione di un account
 * eliminava a cascata i gruppi che aveva creato, portandosi via anche
 * le liste condivise di persone che non c'entravano nulla.
 */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class GruppoTrasferimentoTest {

    @Autowired private GruppoService         gruppoService;
    @Autowired private GruppoRepository      gruppoRepo;
    @Autowired private MembroGruppoRepository membroRepo;
    @Autowired private UtenteRepository      utenteRepo;
    @Autowired private PasswordEncoder       encoder;

    private Utente creatore;
    private Utente secondoMembro;
    private Utente terzoMembro;
    private Gruppo gruppo;

    @BeforeEach
    void preparaGruppo() {
        creatore      = creaUtente("creatore@test.it");
        secondoMembro = creaUtente("secondo@test.it");
        terzoMembro   = creaUtente("terzo@test.it");

        gruppo = new Gruppo();
        gruppo.setNome("Coinquilini");
        gruppo.setCodiceInvito("TEST-0001");
        gruppo.setCreatore(creatore);
        gruppoRepo.save(gruppo);

        // I tre entrano in quest'ordine: la data di ingresso viene
        // assegnata automaticamente al salvataggio e non è modificabile,
        // quindi si sfrutta l'ordine reale delle operazioni.
        aggiungiMembro(creatore);
        attendiUnIstante();
        aggiungiMembro(secondoMembro);
        attendiUnIstante();
        aggiungiMembro(terzoMembro);
    }

    private Utente creaUtente(String email) {
        Utente u = new Utente();
        u.setEmail(email);
        u.setNome(email.split("@")[0]);
        u.setCognome("Test");
        u.setPassword(encoder.encode("Password1"));
        u.setRuolo(Ruolo.UTENTE_BASE);
        u.setAttivo(true);
        return utenteRepo.save(u);
    }

    private void aggiungiMembro(Utente u) {
        MembroGruppo m = new MembroGruppo();
        m.setGruppo(gruppo);
        m.setUtente(u);
        membroRepo.saveAndFlush(m);
    }

    /**
     * Breve pausa tra un ingresso e l'altro.
     * Serve perché le date di ingresso siano effettivamente distinte:
     * salvando tre membri nello stesso millisecondo, l'ordine di
     * anzianità non sarebbe determinabile.
     */
    private void attendiUnIstante() {
        try { Thread.sleep(5); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    @Test
    @DisplayName("Se esce il creatore ma restano membri, il gruppo sopravvive")
    void gruppoSopravviveAllUscitaDelCreatore() {
        membroRepo.findByGruppoAndUtente(gruppo, creatore).ifPresent(membroRepo::delete);
        gruppoService.rimuoviUtenteDalGruppo(gruppo, creatore.getId());

        assertTrue(gruppoRepo.findById(gruppo.getId()).isPresent(),
            "Il gruppo non doveva essere eliminato: ci sono ancora due membri");
    }

    @Test
    @DisplayName("La proprietà passa al membro rimasto entrato per primo")
    void proprietaPassaAlPiuAnziano() {
        membroRepo.findByGruppoAndUtente(gruppo, creatore).ifPresent(membroRepo::delete);
        gruppoService.rimuoviUtenteDalGruppo(gruppo, creatore.getId());

        Gruppo aggiornato = gruppoRepo.findById(gruppo.getId()).orElseThrow();
        assertEquals(secondoMembro.getId(), aggiornato.getCreatore().getId(),
            "La proprietà doveva passare al secondo membro, entrato prima del terzo");
    }

    @Test
    @DisplayName("Se esce un membro qualunque, il creatore resta lo stesso")
    void uscitaDiUnMembroNonCambiaIlCreatore() {
        membroRepo.findByGruppoAndUtente(gruppo, terzoMembro).ifPresent(membroRepo::delete);
        gruppoService.rimuoviUtenteDalGruppo(gruppo, terzoMembro.getId());

        Gruppo aggiornato = gruppoRepo.findById(gruppo.getId()).orElseThrow();
        assertEquals(creatore.getId(), aggiornato.getCreatore().getId(),
            "Il creatore non doveva cambiare");
    }

    @Test
    @DisplayName("Il gruppo rimasto senza membri viene eliminato")
    void gruppoVuotoVieneEliminato() {
        for (Utente u : new Utente[]{ creatore, secondoMembro, terzoMembro }) {
            membroRepo.findByGruppoAndUtente(gruppo, u).ifPresent(membroRepo::delete);
        }
        gruppoService.rimuoviUtenteDalGruppo(gruppo, creatore.getId());

        assertFalse(gruppoRepo.findById(gruppo.getId()).isPresent(),
            "Un gruppo senza membri va eliminato");
    }
}
