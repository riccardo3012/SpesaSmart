package com.spesasmart.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

/**
 * Entità principale dell'utente.
 * Implementa {@link UserDetails} per l'integrazione con Spring Security.
 */
@Entity
@Table(
    name = "utenti",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_utente_email", columnNames = "email")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Utente implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Dati anagrafici ───────────────────────────────────────────────────────
    @NotBlank(message = "Il nome è obbligatorio")
    @Size(min = 2, max = 80, message = "Il nome deve avere tra 2 e 80 caratteri")
    @Column(nullable = false, length = 80)
    private String nome;

    @NotBlank(message = "Il cognome è obbligatorio")
    @Size(min = 2, max = 80, message = "Il cognome deve avere tra 2 e 80 caratteri")
    @Column(nullable = false, length = 80)
    private String cognome;

    @NotBlank(message = "L'email è obbligatoria")
    @Email(message = "Formato email non valido")
    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @NotBlank(message = "La password è obbligatoria")
    @Column(nullable = false, length = 255)
    private String password; // BCrypt hashed

    @Column(name = "telefono", length = 20)
    private String telefono;

    @Column(name = "data_nascita")
    private LocalDate dataNascita;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    // ── Ruolo e stato ─────────────────────────────────────────────────────────
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Ruolo ruolo = Ruolo.UTENTE_BASE;

    /**
     * Indica se l'account è attivo.
     * Un admin può disattivare un utente senza eliminarlo.
     */
    @Column(nullable = false)
    private boolean attivo = true;

    /**
     * Indica se l'email è stata verificata.
     * Finché non è verificata, alcune funzionalità potrebbero essere limitate.
     */
    @Column(name = "email_verificata", nullable = false)
    private boolean emailVerificata = false;

    /**
     * Token temporaneo per la verifica email / reset password.
     * Viene invalidato dopo l'uso.
     */
    @Column(name = "token_verifica", length = 255)
    private String tokenVerifica;

    @Column(name = "token_verifica_scadenza")
    private LocalDateTime tokenVerificaScadenza;

    // ── Piano Pro ─────────────────────────────────────────────────────────────
    @Column(name = "pro_scadenza")
    private LocalDateTime proScadenza; // null = non PRO o PRO illimitato

    /**
     * Ultimo avviso di scadenza già inviato, in giorni di anticipo.
     *
     * Serve a non ripetere lo stesso avviso ogni giorno: senza, il
     * controllo periodico manderebbe un'email al giorno per tutto il
     * mese precedente alla scadenza.
     */
    @Column(name = "pro_avviso_inviato")
    private Integer proAvvisoInviato;

    // ── Timestamps ────────────────────────────────────────────────────────────
    @CreationTimestamp
    @Column(name = "creato_il", updatable = false)
    private LocalDateTime creatoIl;

    @UpdateTimestamp
    @Column(name = "aggiornato_il")
    private LocalDateTime aggiornatoIl;

    /**
     * Versione dei token di accesso.
     *
     * Ogni JWT emesso porta con sé questo numero. Aumentandolo si
     * invalidano immediatamente tutti i token già in circolazione:
     * serve al logout, al cambio password e alla disattivazione
     * dell'account, che altrimenti resterebbero senza effetto fino
     * alla naturale scadenza del token.
     */
    @Column(name = "versione_token", nullable = false)
    private int versioneToken = 0;

    /** Invalida tutti i token attualmente in uso da questo utente. */
    public void invalidaTokenEsistenti() {
        this.versioneToken++;
    }

    @Column(name = "ultimo_accesso")
    private LocalDateTime ultimoAccesso;

    // ── Metodi di comodo ─────────────────────────────────────────────────────
    public String getNomeCompleto() {
        return nome + " " + cognome;
    }

    /**
     * True se l'utente ha davvero i privilegi PRO in questo momento.
     *
     * Il ruolo da solo non basta: un abbonamento scaduto lascia il ruolo
     * invariato finché la manutenzione periodica non lo aggiorna, quindi
     * la scadenza va sempre verificata insieme al ruolo.
     */
    public boolean isProAttivo() {
        if (ruolo == Ruolo.ADMIN) return true; // admin ha tutti i privilegi
        if (ruolo != Ruolo.UTENTE_PRO) return false;
        return proScadenza == null || proScadenza.isAfter(LocalDateTime.now());
    }

    /** Giorni mancanti alla scadenza dell'abbonamento, -1 se non applicabile. */
    public long giorniAllaScadenzaPro() {
        if (proScadenza == null || ruolo != Ruolo.UTENTE_PRO) return -1;
        long giorni = java.time.Duration.between(LocalDateTime.now(), proScadenza).toDays();
        return Math.max(0, giorni);
    }

    /**
     * Riporta l'utente alla versione base.
     * I dati inseriti restano tutti: rinnovando li ritrova.
     */
    public void scadutoIlPro() {
        if (ruolo == Ruolo.UTENTE_PRO) {
            this.ruolo = Ruolo.UTENTE_BASE;
        }
    }

    // ── UserDetails (Spring Security) ────────────────────────────────────────
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + ruolo.name()));
    }

    @Override
    public String getUsername() {
        return email;  // l'email funge da username
    }

    @Override
    public boolean isAccountNonExpired()    { return true; }

    @Override
    public boolean isAccountNonLocked()     { return attivo; }

    @Override
    public boolean isCredentialsNonExpired(){ return true; }

    @Override
    public boolean isEnabled()              { return attivo; }

    /**
     * Due entità sono la stessa se hanno lo stesso identificativo.
     *
     * Il confronto NON usa gli altri campi: un'entità appena creata e la
     * stessa entità ricaricata dal database devono risultare uguali anche
     * se una delle due ha relazioni non ancora caricate.
     */
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Utente altro)) return false;
        // Due entità non ancora salvate non sono mai uguali tra loro
        return id != null && id.equals(altro.id);
    }

    /**
     * Valore costante invece dell'identificativo.
     *
     * Sembra controintuitivo, ma è la scelta corretta con JPA: se
     * l'entità viene messa in una raccolta prima di essere salvata,
     * il suo id è ancora null e cambierebbe dopo il salvataggio,
     * rendendola irreperibile nella raccolta stessa.
     */
    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return "Utente{id=" + id + "}";
    }
}
