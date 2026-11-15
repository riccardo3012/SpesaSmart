package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class EntraGruppoRequest {
    @NotBlank(message = "Il codice invito è obbligatorio")
    private String codiceInvito;
}
