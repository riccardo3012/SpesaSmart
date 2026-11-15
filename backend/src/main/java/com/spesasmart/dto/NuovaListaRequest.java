package com.spesasmart.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * Dati accettati per creare una lista: solo il nome.
 * L'id, il proprietario e la data di creazione li decide il server.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class NuovaListaRequest {
    @Size(max = 100, message = "Il nome non può superare i 100 caratteri")
    private String nomeLista;
}
