package com.spesasmart.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "L'email è obbligatoria")
    @Email(message = "Formato email non valido")
    private String email;

    /**
     * Gli spazi attorno all'email (frequenti con l'autocompletamento del
     * telefono) si tolgono qui, prima della validazione: altrimenti @Email
     * rifiuterebbe un indirizzo valido con un 400.
     */
    public void setEmail(String email) {
        this.email = email != null ? email.trim() : null;
    }

    @NotBlank(message = "La password è obbligatoria")
    private String password;
}
