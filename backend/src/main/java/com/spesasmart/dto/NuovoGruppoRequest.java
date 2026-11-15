package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class NuovoGruppoRequest {
    @NotBlank(message = "Il nome del gruppo è obbligatorio")
    @Size(min = 2, max = 100)
    private String nome;
}
