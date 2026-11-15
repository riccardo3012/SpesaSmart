package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class CambioPassword {

    @NotBlank
    private String vecchiaPassword;

    @NotBlank
    @Size(min = 8, max = 100, message = "La password deve avere almeno 8 caratteri")
    private String nuovaPassword;

    @NotBlank
    private String confermaPassword;
}
