package com.spesasmart.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data @NoArgsConstructor @AllArgsConstructor
public class AdminStats {
    private long totaleUtenti;
    private long utentiBase;
    private long utentiPro;
    private long admins;
    private long utentiAttivi;
    private long utentiDisattivi;
}
