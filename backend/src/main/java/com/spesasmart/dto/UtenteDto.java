package com.spesasmart.dto;

import com.spesasmart.model.Ruolo;
import com.spesasmart.model.Utente;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor
public class UtenteDto {
    private Long          id;
    private String        nome;
    private String        cognome;
    private String        nomeCompleto;
    private String        email;
    private String        telefono;
    private LocalDate     dataNascita;
    private String        avatarUrl;
    private Ruolo         ruolo;
    private boolean       attivo;
    private boolean       emailVerificata;
    private boolean       proAttivo;

    /** Giorni mancanti alla scadenza: -1 se non applicabile. */
    private long          giorniAllaScadenzaPro;
    private LocalDateTime creatoIl;
    private LocalDateTime ultimoAccesso;

    public static UtenteDto fromEntity(Utente u) {
        UtenteDto dto = new UtenteDto();
        dto.setId(u.getId());
        dto.setNome(u.getNome());
        dto.setCognome(u.getCognome());
        dto.setNomeCompleto(u.getNomeCompleto());
        dto.setEmail(u.getEmail());
        dto.setTelefono(u.getTelefono());
        dto.setDataNascita(u.getDataNascita());
        dto.setAvatarUrl(u.getAvatarUrl());
        dto.setRuolo(u.getRuolo());
        dto.setAttivo(u.isAttivo());
        dto.setEmailVerificata(u.isEmailVerificata());
        dto.setProAttivo(u.isProAttivo());
        dto.setGiorniAllaScadenzaPro(u.giorniAllaScadenzaPro());
        dto.setCreatoIl(u.getCreatoIl());
        dto.setUltimoAccesso(u.getUltimoAccesso());
        return dto;
    }
}
