package com.spesasmart.service;

import com.spesasmart.dto.*;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.RefreshToken;
import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.RefreshTokenRepository;
import com.spesasmart.repository.UtenteRepository;
import com.spesasmart.security.HashToken;
import com.spesasmart.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Servizio principale per la gestione degli utenti.
 * Implementa {@link UserDetailsService} per Spring Security.
 */
@Service
@Transactional
public class UtenteService implements UserDetailsService {

    private static final Logger log = LoggerFactory.getLogger(UtenteService.class);

    @Value("${app.jwt.expiration-ms}")
    private long jwtExpirationMs;

    @Value("${app.jwt.refresh-expiration-ms}")
    private long refreshExpirationMs;

    private final UtenteRepository        utenteRepo;
    private final RefreshTokenRepository  refreshRepo;
    private final PasswordEncoder         passwordEncoder;
    private final JwtService              jwtService;
    private final AuthenticationManager   authManager;
    private final EmailService            emailService;
    private final SessioneService         sessioneService;

    public UtenteService(UtenteRepository utenteRepo,
                         RefreshTokenRepository refreshRepo,
                         PasswordEncoder passwordEncoder,
                         JwtService jwtService,
                         // @Lazy: l'AuthenticationManager usa questo stesso servizio
                         // (come UserDetailsService) per caricare gli utenti. Senza,
                         // la dipendenza sarebbe circolare e l'app non partirebbe.
                         @Lazy AuthenticationManager authManager,
                         EmailService emailService,
                         SessioneService sessioneService) {
        this.utenteRepo      = utenteRepo;
        this.refreshRepo     = refreshRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService      = jwtService;
        this.authManager     = authManager;
        this.emailService    = emailService;
        this.sessioneService = sessioneService;
    }

    // ══════════════════════════════════════════════════════════════
    // UserDetailsService
    // ══════════════════════════════════════════════════════════════

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return utenteRepo.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Utente non trovato: " + email));
    }

    // ══════════════════════════════════════════════════════════════
    // REGISTRAZIONE
    // ══════════════════════════════════════════════════════════════

    /**
     * Registra un nuovo utente con ruolo UTENTE_BASE.
     * Valida che le password coincidano e che l'email non sia già in uso.
     */
    public AuthResponse registra(RegistrazioneRequest req) {
        return registra(req, null);
    }

    public AuthResponse registra(RegistrazioneRequest req, String dispositivo) {

        // L'email va normalizzata PRIMA di verificarne l'unicità: controllando
        // la stringa grezza, "Mario@Test.it" passerebbe il controllo anche se
        // "mario@test.it" esiste già, per poi far fallire il salvataggio sul
        // vincolo univoco del database con un errore incomprensibile.
        String email = req.getEmail().trim().toLowerCase();

        // Validazione password
        if (!req.getPassword().equals(req.getConfermaPassword())) {
            throw new ApiException("Le password non coincidono", HttpStatus.BAD_REQUEST, "PASSWORD_NON_COINCIDONO");
        }
        if (!passwordRobusta(req.getPassword())) {
            throw new ApiException("La password deve avere almeno 8 caratteri, una maiuscola, "
                + "una minuscola e un numero", HttpStatus.BAD_REQUEST, "PASSWORD_DEBOLE");
        }

        // Email univoca
        if (utenteRepo.existsByEmail(email)) {
            throw new ApiException("Esiste già un account con questa email", HttpStatus.CONFLICT, "EMAIL_GIA_USATA");
        }

        // Crea entità
        Utente utente = new Utente();
        utente.setNome(req.getNome().trim());
        utente.setCognome(req.getCognome().trim());
        utente.setEmail(email);
        utente.setPassword(passwordEncoder.encode(req.getPassword()));
        utente.setTelefono(req.getTelefono());
        utente.setDataNascita(req.getDataNascita());
        utente.setRuolo(Ruolo.UTENTE_BASE);
        utente.setAttivo(true);
        utente.setEmailVerificata(false);

        // Token per confermare l'indirizzo email. Vale 48 ore: abbastanza
        // perché l'utente trovi l'email anche se la controlla il giorno dopo.
        utente.setTokenVerifica(UUID.randomUUID().toString());
        utente.setTokenVerificaScadenza(LocalDateTime.now().plusHours(48));

        utenteRepo.save(utente);
        log.info("Nuovo utente registrato: {} [{}]", utente.getEmail(), utente.getRuolo());

        // L'invio non blocca la registrazione: se la posta non è configurata
        // o l'invio fallisce, l'utente può comunque usare l'app e richiedere
        // un nuovo collegamento in seguito.
        emailService.inviaVerificaEmail(utente.getEmail(), utente.getNome(),
                                        utente.getTokenVerifica());

        return costruisciAuthResponse(utente, dispositivo);
    }

    // ══════════════════════════════════════════════════════════════
    // LOGIN
    // ══════════════════════════════════════════════════════════════

    public AuthResponse login(LoginRequest req) {
        return login(req, null);
    }

    public AuthResponse login(LoginRequest req, String dispositivo) {
        // Normalizzata come alla registrazione: senza questo, chi si è
        // registrato come "Mario@Test.it" e digita "mario@test.it" al
        // login (maiuscole o spazi diversi) rischierebbe di non riuscire
        // ad accedere al proprio account.
        String email = req.getEmail().trim().toLowerCase();

        try {
            authManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, req.getPassword()));
        } catch (BadCredentialsException e) {
            throw new ApiException("Email o password errati", HttpStatus.UNAUTHORIZED, "CREDENZIALI_ERRATE");
        } catch (DisabledException e) {
            // Spring Security blocca gli account disattivati prima ancora di
            // verificare la password: senza questo blocco l'errore diventerebbe
            // un 500 invece di una risposta chiara all'utente.
            throw new ApiException("Account disattivato. Contatta il supporto.", HttpStatus.FORBIDDEN, "ACCOUNT_DISATTIVATO");
        } catch (LockedException e) {
            throw new ApiException("Account bloccato. Contatta il supporto.", HttpStatus.FORBIDDEN, "ACCOUNT_BLOCCATO");
        } catch (AuthenticationException e) {
            // Qualsiasi altro problema di autenticazione non deve diventare
            // un errore del server
            throw new ApiException("Accesso non riuscito", HttpStatus.UNAUTHORIZED, "ACCESSO_NON_RIUSCITO");
        }

        Utente utente = utenteRepo.findByEmail(email)
                .orElseThrow(() -> new ApiException("Utente non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));

        if (!utente.isAttivo()) {
            throw new ApiException("Account disattivato. Contatta il supporto.", HttpStatus.FORBIDDEN, "ACCOUNT_DISATTIVATO");
        }

        // Aggiorna ultimo accesso
        // Si aggiorna anche l'oggetto in memoria, non solo la riga nel
        // database: la risposta viene costruita da questo oggetto, che
        // altrimenti riporterebbe la data dell'accesso PRECEDENTE.
        LocalDateTime adesso = LocalDateTime.now();
        utenteRepo.aggiornaUltimoAccesso(utente.getId(), adesso);
        utente.setUltimoAccesso(adesso);

        log.info("Login effettuato: {}", utente.getEmail());

        return costruisciAuthResponse(utente, dispositivo);
    }

    // ══════════════════════════════════════════════════════════════
    // REFRESH TOKEN
    // ══════════════════════════════════════════════════════════════

    public AuthResponse refreshToken(String refreshTokenStr) {
        // Nel database c'è l'impronta, non il token: si confronta quella
        String impronta = HashToken.di(refreshTokenStr);
        RefreshToken rt = refreshRepo.findByToken(impronta)
                .orElseThrow(() -> new ApiException("Refresh token non valido", HttpStatus.UNAUTHORIZED, "SESSIONE_SCADUTA"));

        if (rt.isScaduto()) {
            refreshRepo.delete(rt);
            throw new ApiException("Refresh token scaduto. Effettua nuovamente il login.", HttpStatus.UNAUTHORIZED, "SESSIONE_SCADUTA");
        }

        // Consumo atomico: è il database a garantire che solo una richiesta
        // possa usare questo token. Se due arrivano insieme, la seconda
        // ottiene 0 righe modificate e viene respinta, invece di generare
        // una seconda sessione che invaliderebbe la prima.
        int consumati = refreshRepo.consumaAtomicamente(impronta, Instant.now());
        if (consumati == 0) {
            throw new ApiException("Questa sessione è già stata rinnovata. Riprova.", HttpStatus.UNAUTHORIZED, "SESSIONE_GIA_RINNOVATA");
        }

        Utente utente = rt.getUtente();

        // Un account disattivato non deve poter rigenerare una sessione.
        // Normalmente la disattivazione elimina già i refresh token, ma se
        // per qualche motivo uno sopravvive (concorrenza, errore parziale),
        // questo controllo impedisce comunque il rientro.
        if (!utente.isAttivo()) {
            refreshRepo.delete(rt);
            throw new ApiException("Account disattivato. Contatta il supporto.", HttpStatus.FORBIDDEN, "ACCOUNT_DISATTIVATO");
        }

        // Il vecchio token è già stato marcato come consumato sopra:
        // resta nel database finché la pulizia periodica lo rimuove,
        // così un eventuale riutilizzo viene riconosciuto e respinto.
        //
        // La sessione invece NON cambia: è sempre lo stesso dispositivo,
        // solo con un token nuovo. Mantenerla permette all'utente di
        // vedere un'unica voce per dispositivo nell'elenco, invece di
        // una nuova a ogni rinnovo.
        String sessione = rt.getSessioneId();
        if (sessione != null) {
            sessioneService.segnaAttivita(sessione);
        }
        return costruisciAuthResponse(utente, rt.getDispositivo(), sessione);
    }

    // ══════════════════════════════════════════════════════════════
    // LOGOUT
    // ══════════════════════════════════════════════════════════════

    /**
     * Chiude la sessione del dispositivo che sta effettuando il logout,
     * lasciando attive quelle sugli altri dispositivi.
     *
     * Prima venivano cancellati TUTTI i token dell'utente: uscire dal PC
     * buttava fuori anche il telefono. Chi vuole quel comportamento può
     * usare "Disconnetti tutti i dispositivi" (chiudiTutteLeSessioni).
     *
     * @param refreshToken il token del dispositivo corrente; se assente
     *                     (chiamata senza corpo) si esce comunque, ma
     *                     senza poter individuare quale sessione chiudere
     */
    public void logout(Utente utente, String refreshToken, String sessioneId) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshRepo.deleteByToken(HashToken.di(refreshToken));
        }
        // Revoca anche la sessione: senza, l'access token di questo
        // dispositivo resterebbe valido fino alla scadenza naturale.
        if (sessioneId != null) {
            sessioneService.revocaSilenziosa(sessioneId);
        }
        log.info("Logout dal dispositivo corrente: {}", utente.getEmail());
    }

    public void logout(Utente utente, String refreshToken) {
        logout(utente, refreshToken, null);
    }

    /** Variante senza token, per compatibilità con chiamate esistenti. */
    public void logout(Utente utente) {
        logout(utente, null);
    }

    // ══════════════════════════════════════════════════════════════
    // VERIFICA EMAIL
    // ══════════════════════════════════════════════════════════════

    public MessageResponse verificaEmail(String token) {
        Utente utente = utenteRepo.findByTokenVerifica(token)
                .orElseThrow(() -> new ApiException("Token di verifica non valido", HttpStatus.BAD_REQUEST, "LINK_NON_VALIDO"));

        if (utente.getTokenVerificaScadenza().isBefore(LocalDateTime.now())) {
            throw new ApiException("Token di verifica scaduto", HttpStatus.BAD_REQUEST, "LINK_SCADUTO");
        }

        utente.setEmailVerificata(true);
        utente.setTokenVerifica(null);
        utente.setTokenVerificaScadenza(null);
        utenteRepo.save(utente);

        log.info("Email verificata: {}", utente.getEmail());
        return new MessageResponse("Email verificata con successo!", true);
    }

    // ══════════════════════════════════════════════════════════════
    // SESSIONI
    // ══════════════════════════════════════════════════════════════
    //
    // L'elenco e la chiusura dei singoli dispositivi vivono in
    // SessioneService: qui resta solo la disconnessione totale, che
    // tocca anche gli access token attraverso la versione dell'utente.

    /** Chiude tutte le sessioni, compresa quella corrente. */
    public MessageResponse chiudiTutteLeSessioni(Utente utente) {
        sessioneService.revocaTutte(utente);
        // Invalida anche gli access token già emessi
        utente.invalidaTokenEsistenti();
        utenteRepo.save(utente);
        return new MessageResponse("Disconnesso da tutti i dispositivi.", true);
    }

    /**
     * Invia di nuovo il collegamento di verifica, se serve.
     * Utile quando l'email non è arrivata o il collegamento è scaduto.
     */
    public MessageResponse rinviaVerificaEmail(Utente utente) {
        if (utente.isEmailVerificata()) {
            return new MessageResponse("Il tuo indirizzo è già confermato.", true);
        }

        utente.setTokenVerifica(UUID.randomUUID().toString());
        utente.setTokenVerificaScadenza(LocalDateTime.now().plusHours(48));
        utenteRepo.save(utente);

        emailService.inviaVerificaEmail(utente.getEmail(), utente.getNome(),
                                        utente.getTokenVerifica());

        return new MessageResponse(
            "Ti abbiamo inviato un nuovo collegamento di conferma.", true);
    }

    // ══════════════════════════════════════════════════════════════
    // PROFILO — lettura e aggiornamento
    // ══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public UtenteDto getProfilo(Utente utente) {
        return UtenteDto.fromEntity(utente);
    }

    public UtenteDto aggiornaProfilo(Utente utente, AggiornaProfilo req) {
        if (req.getNome()     != null) utente.setNome(req.getNome().trim());
        if (req.getCognome()  != null) utente.setCognome(req.getCognome().trim());
        if (req.getTelefono() != null) utente.setTelefono(req.getTelefono());

        // Avatar e data di nascita distinguono tre casi: non inviato
        // (lascia com'è), inviato (sostituisci), rimozione richiesta
        // (svuota). Senza il flag, togliere la foto era impossibile:
        // il null veniva letto come "non modificare".
        if (req.isRimuoviAvatar()) {
            utente.setAvatarUrl(null);
        } else if (req.getAvatarUrl() != null) {
            utente.setAvatarUrl(req.getAvatarUrl());
        }

        if (req.isRimuoviDataNascita()) {
            utente.setDataNascita(null);
        } else if (req.getDataNascita() != null) {
            utente.setDataNascita(req.getDataNascita());
        }

        return UtenteDto.fromEntity(utenteRepo.save(utente));
    }

    public MessageResponse cambioPassword(Utente utente, CambioPassword req) {
        if (!passwordEncoder.matches(req.getVecchiaPassword(), utente.getPassword())) {
            throw new ApiException("La vecchia password non è corretta", HttpStatus.BAD_REQUEST, "PASSWORD_ATTUALE_ERRATA");
        }
        if (!req.getNuovaPassword().equals(req.getConfermaPassword())) {
            throw new ApiException("Le nuove password non coincidono", HttpStatus.BAD_REQUEST, "PASSWORD_NON_COINCIDONO");
        }
        if (!passwordRobusta(req.getNuovaPassword())) {
            throw new ApiException("La password deve avere almeno 8 caratteri, una maiuscola, "
                + "una minuscola e un numero", HttpStatus.BAD_REQUEST, "PASSWORD_DEBOLE");
        }
        utente.setPassword(passwordEncoder.encode(req.getNuovaPassword()));
        // Invalida tutti i refresh token per sicurezza
        // Un unico punto chiude sessioni E token insieme
        sessioneService.revocaTutte(utente);
        utente.invalidaTokenEsistenti();
        utenteRepo.save(utente);
        return new MessageResponse("Password aggiornata. Effettua nuovamente il login.", true);
    }

    // ══════════════════════════════════════════════════════════════
    // INTERNALS
    // ══════════════════════════════════════════════════════════════

    private AuthResponse costruisciAuthResponse(Utente utente) {
        return costruisciAuthResponse(utente, null);
    }

    private AuthResponse costruisciAuthResponse(Utente utente, String dispositivo) {
        // Nuovo accesso: si apre una sessione
        return costruisciAuthResponse(utente, dispositivo, null);
    }

    /**
     * Costruisce la risposta di autenticazione.
     *
     * @param sessioneEsistente identificativo della sessione da riusare.
     *        Durante il rinnovo si passa quella già in corso: il dispositivo
     *        è sempre lo stesso, quindi la sessione non deve cambiare. Se
     *        se ne creasse una nuova a ogni rinnovo, dopo una settimana lo
     *        stesso telefono comparirebbe decine di volte nell'elenco dei
     *        dispositivi collegati, e le sessioni vecchie resterebbero
     *        valide invece di essere sostituite.
     */
    private AuthResponse costruisciAuthResponse(Utente utente, String dispositivo,
                                                String sessioneEsistente) {
        String sessioneId = sessioneEsistente != null
                ? sessioneEsistente
                : sessioneService.apriSessione(utente, dispositivo);

        String accessToken  = jwtService.generaToken(utente, sessioneId);
        String refreshToken = creaRefreshToken(utente, dispositivo, sessioneId);

        AuthResponse resp = new AuthResponse();
        resp.setAccessToken(accessToken);
        resp.setRefreshToken(refreshToken);
        resp.setTokenType("Bearer");
        resp.setExpiresIn(jwtExpirationMs / 1000);
        resp.setRefreshExpiresIn(refreshExpirationMs / 1000);
        resp.setUtente(UtenteDto.fromEntity(utente));
        return resp;
    }

    /**
     * Crea una nuova sessione senza toccare quelle già aperte.
     *
     * Prima ogni accesso eliminava tutti i token dell'utente: accedere
     * dal computer buttava fuori il telefono al primo rinnovo. Ora le
     * sessioni convivono, una per dispositivo, e si possono chiudere
     * singolarmente o tutte insieme dal profilo.
     */
    private String creaRefreshToken(Utente utente, String dispositivo, String sessioneId) {
        // Il token vero viene consegnato al client; nel database resta
        // solo la sua impronta, così una copia del database non
        // conterrebbe token utilizzabili.
        String tokenInChiaro = UUID.randomUUID().toString();

        RefreshToken rt = new RefreshToken();
        rt.setToken(HashToken.di(tokenInChiaro));

        // La scadenza non può superare quella della sessione a cui il
        // token appartiene: altrimenti, rinnovando poco prima del termine,
        // si otterrebbe un token valido oltre la vita della sessione, che
        // però risulterebbe già chiusa. La sessione è la durata massima.
        Instant scadenzaToken = Instant.now().plusMillis(refreshExpirationMs);
        Instant limiteSessione = sessioneService.scadenzaDi(sessioneId);
        if (limiteSessione != null && limiteSessione.isBefore(scadenzaToken)) {
            scadenzaToken = limiteSessione;
        }
        rt.setScadenza(scadenzaToken);
        rt.setUtente(utente);
        rt.setDispositivo(dispositivo);
        // Il token appartiene alla sessione: revocandola, decade anche lui
        rt.setSessioneId(sessioneId);
        rt.setUsatoIl(Instant.now());
        refreshRepo.save(rt);
        return tokenInChiaro;
    }

    /**
     * Requisiti minimi della password, gli stessi in tutti i punti in cui
     * l'utente ne sceglie una: registrazione, cambio password e recupero.
     *
     * Prima la registrazione accettava 6 caratteri qualsiasi mentre il
     * recupero ne pretendeva 8 con maiuscola, minuscola e numero: chi si
     * registrava con una password debole non avrebbe potuto reimpostarla
     * uguale in seguito.
     */
    public static boolean passwordRobusta(String pw) {
        return pw != null
            && pw.length() >= 8
            && pw.chars().anyMatch(Character::isUpperCase)
            && pw.chars().anyMatch(Character::isLowerCase)
            && pw.chars().anyMatch(Character::isDigit);
    }
}