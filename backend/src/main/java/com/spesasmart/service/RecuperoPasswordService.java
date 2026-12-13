package com.spesasmart.service;

import com.spesasmart.dto.NuovaPasswordRequest;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.TokenResetPassword;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.TokenResetPasswordRepository;
import com.spesasmart.repository.UtenteRepository;
import com.spesasmart.security.HashToken;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Optional;

/**
 * Recupero della password dimenticata.
 *
 * Il flusso è:
 *  1. l'utente inserisce la sua email
 *  2. riceve un link con un token valido un'ora
 *  3. apre il link e sceglie una nuova password
 *
 * Nota sulla sicurezza: la risposta al passo 1 è sempre la stessa, sia che
 * l'email esista sia che non esista. Serve a non rivelare quali indirizzi
 * sono registrati nel sistema.
 */
@Service
@Transactional
public class RecuperoPasswordService {

    private static final Logger log = LoggerFactory.getLogger(RecuperoPasswordService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int ORE_VALIDITA = 1;

    private final UtenteRepository             utenteRepo;
    private final TokenResetPasswordRepository tokenRepo;
    private final PasswordEncoder              encoder;
    private final EmailService                 emailService;
    private final SessioneService              sessioneService;

    public RecuperoPasswordService(UtenteRepository utenteRepo,
                                   TokenResetPasswordRepository tokenRepo,
                                   PasswordEncoder encoder,
                                   EmailService emailService,
                                   SessioneService sessioneService) {
        this.utenteRepo   = utenteRepo;
        this.tokenRepo    = tokenRepo;
        this.encoder      = encoder;
        this.emailService    = emailService;
        this.sessioneService = sessioneService;
    }

    // ══════════════════════════════════════════════════════════
    //  1. RICHIESTA DI RECUPERO
    // ══════════════════════════════════════════════════════════

    /**
     * Genera un token e invia l'email, se l'indirizzo corrisponde a un account.
     * Non segnala mai se l'email esiste o meno.
     */
    public void richiediRecupero(String email) {
        Optional<Utente> forse = utenteRepo.findByEmail(email.trim().toLowerCase());

        if (forse.isEmpty()) {
            // Nessun account con questa email: usciamo in silenzio
            log.info("Richiesta di recupero per un indirizzo non registrato");
            return;
        }

        Utente utente = forse.get();
        if (!utente.isAttivo()) {
            log.info("Richiesta di recupero per un account disattivato id={}", utente.getId());
            return;
        }

        // Invalida eventuali richieste precedenti ancora aperte
        tokenRepo.invalidaPrecedenti(utente);

        // Il collegamento inviato per email contiene il token vero;
        // nel database resta solo la sua impronta.
        String tokenInChiaro = generaToken();

        TokenResetPassword t = new TokenResetPassword();
        t.setToken(HashToken.di(tokenInChiaro));
        t.setUtente(utente);
        t.setScadenza(Instant.now().plus(ORE_VALIDITA, ChronoUnit.HOURS));
        t.setCreatoIl(Instant.now());
        tokenRepo.save(t);

        emailService.inviaRecuperoPassword(utente.getEmail(), utente.getNome(), tokenInChiaro);
        log.info("Token di recupero generato per l'utente id={}", utente.getId());
    }

    // ══════════════════════════════════════════════════════════
    //  2. VERIFICA DEL TOKEN
    // ══════════════════════════════════════════════════════════

    /** Controlla se il link ricevuto è ancora valido. */
    @Transactional(readOnly = true)
    public boolean tokenValido(String token) {
        return tokenRepo.findByToken(HashToken.di(token))
                .map(TokenResetPassword::isValido)
                .orElse(false);
    }

    // ══════════════════════════════════════════════════════════
    //  3. IMPOSTAZIONE DELLA NUOVA PASSWORD
    // ══════════════════════════════════════════════════════════

    public void impostaNuovaPassword(NuovaPasswordRequest req) {
        if (!req.getNuovaPassword().equals(req.getConfermaPassword())) {
            throw new ApiException("Le password non coincidono", HttpStatus.BAD_REQUEST, "PASSWORD_NON_COINCIDONO");
        }
        if (!UtenteService.passwordRobusta(req.getNuovaPassword())) {
            throw new ApiException("La password deve avere almeno 8 caratteri, una maiuscola, una minuscola e un numero", HttpStatus.BAD_REQUEST, "PASSWORD_DEBOLE");
        }

        TokenResetPassword t = tokenRepo.findByToken(HashToken.di(req.getToken()))
                .orElseThrow(() -> new ApiException("Link non valido. Richiedi un nuovo recupero password.", HttpStatus.NOT_FOUND, "LINK_NON_VALIDO"));

        if (t.isUsato()) {
            throw new ApiException("Questo link è già stato usato. Richiedine uno nuovo.", HttpStatus.GONE, "LINK_GIA_USATO");
        }
        if (t.isScaduto()) {
            throw new ApiException("Il link è scaduto. Richiedine uno nuovo.", HttpStatus.GONE, "LINK_SCADUTO");
        }

        Utente utente = t.getUtente();
        utente.setPassword(encoder.encode(req.getNuovaPassword()));
        // Chi conosceva la vecchia password non deve poter restare connesso:
        // si chiudono token E sessioni, altrimenti i dispositivi
        // continuerebbero a comparire come collegati.
        utente.invalidaTokenEsistenti();
        sessioneService.revocaTutte(utente);
        utenteRepo.save(utente);

        // Il token non è più riutilizzabile
        t.setUsato(true);
        tokenRepo.save(t);

        // Le sessioni sono già state chiuse sopra da revocaTutte,
        // che elimina anche i token di rinnovo.

        emailService.inviaConfermaCambio(utente.getEmail(), utente.getNome());
        log.info("Password reimpostata per l'utente id={}", utente.getId());
    }

    // ══════════════════════════════════════════════════════════
    //  SUPPORTO
    // ══════════════════════════════════════════════════════════

    /** Token casuale di 32 byte, adatto a comparire in un indirizzo web. */
    private String generaToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }


    /** Pulizia periodica dei token scaduti. */
    public void pulisciScaduti() {
        tokenRepo.eliminaScaduti(Instant.now());
    }
}
