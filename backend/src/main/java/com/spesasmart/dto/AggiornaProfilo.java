package com.spesasmart.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;

@Data @NoArgsConstructor @AllArgsConstructor
public class AggiornaProfilo {

    @Size(min = 2, max = 80)
    private String nome;

    @Size(min = 2, max = 80)
    private String cognome;

    @Size(max = 20)
    private String telefono;

    private LocalDate dataNascita;
    // Avatar come data URL base64 o indirizzo web.
    @Size(max = 2_000_000, message = "Immagine del profilo troppo grande (massimo 1,5 MB)")
    private String avatarUrl;

    /**
     * True per rimuovere del tutto la foto profilo.
     *
     * Serve perché "campo non inviato" e "campo da svuotare" sono due
     * intenzioni diverse che con un semplice null non si distinguono:
     * senza questo flag, l'utente poteva togliere la foto e ritrovarsela
     * al ricaricamento successivo.
     */
    private boolean rimuoviAvatar = false;

    /** True per rimuovere la data di nascita. */
    private boolean rimuoviDataNascita = false;
}