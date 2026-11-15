package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class NuovaVoceGruppoRequest {
    @NotBlank(message = "Il nome del prodotto è obbligatorio")
    @Size(max = 150)
    private String nome;

    @Size(max = 10)
    private String emoji;

    @Size(max = 50)
    private String quantita;
}
