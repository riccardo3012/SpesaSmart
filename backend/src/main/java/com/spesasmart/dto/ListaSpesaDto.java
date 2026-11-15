package com.spesasmart.dto;

import com.spesasmart.model.ListaSpesa;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Una lista della spesa nella forma inviata al frontend.
 *
 * Del proprietario viene incluso solo l'identificativo: nome, email e
 * password non hanno motivo di viaggiare insieme alla lista.
 */
@Data @NoArgsConstructor @AllArgsConstructor
public class ListaSpesaDto {
    private Long               id;
    private String             nomeLista;
    private Long               proprietarioId;
    private LocalDateTime      creataIl;
    private List<VoceListaDto> voci;

    public static ListaSpesaDto fromEntity(ListaSpesa l) {
        ListaSpesaDto d = new ListaSpesaDto();
        d.setId(l.getId());
        d.setNomeLista(l.getNomeLista());
        d.setCreataIl(l.getCreataIl());
        d.setProprietarioId(l.getUtente() != null ? l.getUtente().getId() : null);
        d.setVoci(l.getVoci() == null
            ? Collections.emptyList()
            : l.getVoci().stream().map(VoceListaDto::fromEntity).collect(Collectors.toList()));
        return d;
    }
}
