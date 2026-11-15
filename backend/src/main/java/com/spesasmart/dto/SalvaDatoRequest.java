package com.spesasmart.dto;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;

/** Corpo di PUT /api/sync/{chiave}. */
@Data
public class SalvaDatoRequest {
    /** Il dato così come lo salva l'app (lista, oggetto, valore semplice). */
    private JsonNode valore;
    /** Versione da cui è partito il dispositivo; null se non ne ha mai ricevuta una. */
    private Long versioneBase;
}
