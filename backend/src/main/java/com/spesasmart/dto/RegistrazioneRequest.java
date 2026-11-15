package com.spesasmart.dto;

import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;

@Data @NoArgsConstructor @AllArgsConstructor
public class RegistrazioneRequest {

    @NotBlank(message = "Il nome è obbligatorio")
    @Size(min = 2, max = 80)
    private String nome;

    @NotBlank(message = "Il cognome è obbligatorio")
    @Size(min = 2, max = 80)
    private String cognome;

    @NotBlank(message = "L'email è obbligatoria")
    @Email(message = "Formato email non valido")
    private String email;

    /** Spazi attorno tolti prima della validazione (vedi LoginRequest). */
    public void setEmail(String email) {
        this.email = email != null ? email.trim() : null;
    }

    @NotBlank(message = "La password è obbligatoria")
    @Size(min = 8, max = 100, message = "La password deve avere almeno 8 caratteri")
    private String password;

    @NotBlank(message = "La conferma password è obbligatoria")
    private String confermaPassword;

    private String telefono;
    private LocalDate dataNascita;
}
