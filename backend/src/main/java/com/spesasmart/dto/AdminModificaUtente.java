package com.spesasmart.dto;

import com.spesasmart.model.Ruolo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor
public class AdminModificaUtente {
    private String  nome;
    private String  cognome;
    private Ruolo   ruolo;
    private Boolean attivo;
    private LocalDateTime proScadenza;
}
