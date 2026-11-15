package com.spesasmart.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class RichiestaResetRequest {
    @NotBlank(message = "L'email è obbligatoria")
    @Email(message = "Formato email non valido")
    private String email;

    /** Spazi attorno tolti prima della validazione (vedi LoginRequest). */
    public void setEmail(String email) {
        this.email = email != null ? email.trim() : null;
    }
}
