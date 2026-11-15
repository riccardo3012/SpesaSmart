package com.spesasmart.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class NuovaCartaRequest {

    @NotBlank(message = "Il nome del negozio è obbligatorio")
    @Size(max = 120)
    private String nome;

    @Size(max = 200)
    private String codice;

    // Foto della carta come data URL base64 (opzionale).
    // Il limite protegge il database da immagini troppo grandi:
    // 4.000.000 caratteri base64 corrispondono a circa 3 MB di immagine.
    @Size(max = 4_000_000, message = "Immagine troppo grande (massimo 3 MB)")
    private String immagine;

    @Size(max = 20)
    private String colore;
}
