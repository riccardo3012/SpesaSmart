package com.spesasmart.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * DTO per la richiesta di aggiungere una voce alla lista della spesa.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AggiungiVoceRequest {

    /** ID prodotto dal catalogo (opzionale se si usa nomeLibero). */
    private Long prodottoId;

    /** Nome libero per prodotti non presenti nel catalogo. */
    private String nomeLibero;

    @Min(value = 1, message = "La quantità deve essere almeno 1")
    private int quantita = 1;

    private String unita;   // es. "kg", "pezzi", "litri"

    /**
     * Una voce deve avere almeno un modo per essere identificata:
     * o un prodotto del catalogo, o un nome scritto a mano.
     * Senza questo controllo si potrebbero creare voci vuote,
     * che comparirebbero nella lista senza alcun testo.
     *
     * @AssertTrue fa sì che Bean Validation esegua questo controllo
     * insieme agli altri, restituendo un errore 400 leggibile.
     */
    @AssertTrue(message = "Indica un prodotto oppure scrivi un nome")
    public boolean isVoceIdentificabile() {
        return prodottoId != null
            || (nomeLibero != null && !nomeLibero.isBlank());
    }
}