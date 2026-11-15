package com.spesasmart.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class AuthResponse {
    private String    accessToken;
    private String    refreshToken;
    private String    tokenType = "Bearer";
    private long      expiresIn;

    /**
     * Durata del token di rinnovo, in secondi.
     * Serve al frontend per sapere quando la sessione finisce davvero:
     * senza, dopo la scadenza mostrerebbe l'utente ancora connesso fino
     * alla prima chiamata fallita.
     */
    private long      refreshExpiresIn;
    private UtenteDto utente;
}
