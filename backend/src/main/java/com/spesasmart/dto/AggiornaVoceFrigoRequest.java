package com.spesasmart.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDate;

/**
 * Modifica di un alimento già presente nel frigo del gruppo.
 *
 * Tutti i campi sono facoltativi: si aggiornano solo quelli inviati,
 * gli altri restano come sono. Serve un DTO separato da quello di
 * creazione, dove invece il nome è obbligatorio: usando quello, per
 * cambiare la sola quantità il frontend era costretto a inventarsi
 * un nome fittizio.
 *
 * Per la scadenza serve una distinzione in più: "non inviata" (lascia
 * com'è) e "svuotata di proposito" (rimuovi la data) sono due cose
 * diverse che con un semplice null non si distinguono. Il campo
 * rimuoviScadenza rende esplicita la seconda.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class AggiornaVoceFrigoRequest {

    @Size(max = 150)
    private String nome;

    @Size(max = 10)
    private String emoji;

    @Size(max = 80)
    private String tipo;

    @Size(max = 50)
    private String quantita;

    /** Nuova data di scadenza. Se assente, quella attuale resta invariata. */
    private LocalDate scadenza;

    /** True per togliere del tutto la data di scadenza. */
    private boolean rimuoviScadenza = false;

    /** Ripiano di destinazione. Null se non si vuole spostare l'alimento. */
    private Integer ripiano;
}
