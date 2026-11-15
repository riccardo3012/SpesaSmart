package com.spesasmart.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Dati inviati dall'utente per registrare un prezzo.
 * Il supermercato può essere indicato per id (se già esistente)
 * oppure per nome (se l'utente ne sta aggiungendo uno nuovo).
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class NuovoPrezzoRequest {

    @NotBlank(message = "Il prodotto è obbligatorio")
    private String prodottoId;

    private String prodottoNome;

    // Opzione A: supermercato esistente
    private Long supermercatoId;

    // Opzione B: nuovo supermercato (nome digitato dall'utente)
    private String supermercatoNome;

    @NotBlank(message = "La città è obbligatoria")
    private String citta;

    @NotNull(message = "Il prezzo è obbligatorio")
    @Positive(message = "Il prezzo deve essere maggiore di zero")
    // Tetto di plausibilità: al supermercato non esistono prodotti da
    // migliaia di euro al chilo. Serve a fermare gli errori di battitura
    // (una virgola nel posto sbagliato) e i valori inseriti per dispetto.
    @DecimalMax(value = "999.99", message = "Prezzo non plausibile per un prodotto da supermercato")
    private Double prezzo;

    @NotBlank(message = "L'unità è obbligatoria")
    @Pattern(regexp = "kg|litro|pezzo", message = "Unità ammesse: kg, litro, pezzo")
    private String unita;
}
