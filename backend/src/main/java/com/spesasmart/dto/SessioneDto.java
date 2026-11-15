package com.spesasmart.dto;

import com.spesasmart.model.Sessione;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;


/**
 * Un dispositivo collegato, come viene mostrato all'utente.
 *
 * L'identificativo della sessione viene incluso perché serve al frontend
 * per chiedere la disconnessione di quel dispositivo specifico.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class SessioneDto {

    private String  sessioneId;
    private String  dispositivo;
    private String  ultimaAttivita;
    private String  creataIl;

    /** True se è il dispositivo da cui si sta guardando l'elenco. */
    private boolean corrente;

    /**
     * Le date viaggiano in formato ISO con fuso UTC.
     *
     * Formattarle qui significherebbe usare il fuso orario del server,
     * che può essere diverso da quello di chi guarda: chi si collega
     * dall'estero vedrebbe orari sbagliati. Il browser sa qual è il
     * fuso dell'utente e formatta di conseguenza.
     */
    public static SessioneDto fromEntity(Sessione s, boolean corrente) {
        return new SessioneDto(
            s.getSessioneId(),
            s.getDispositivo(),
            s.getUltimaAttivita() != null ? s.getUltimaAttivita().toString() : null,
            s.getCreataIl() != null ? s.getCreataIl().toString() : null,
            corrente
        );
    }
}
