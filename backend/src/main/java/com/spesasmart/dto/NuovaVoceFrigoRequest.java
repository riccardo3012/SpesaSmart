package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDate;

@Data @NoArgsConstructor @AllArgsConstructor
public class NuovaVoceFrigoRequest {

    @NotBlank(message = "Il nome dell'alimento è obbligatorio")
    @Size(max = 150)
    private String nome;

    @Size(max = 10)
    private String emoji;

    private int ripiano;

    @Size(max = 80)
    private String tipo;

    @Size(max = 50)
    private String quantita;

    private LocalDate scadenza;
}
