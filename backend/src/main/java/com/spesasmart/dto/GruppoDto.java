package com.spesasmart.dto;

import com.spesasmart.model.Gruppo;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;

@Data @NoArgsConstructor @AllArgsConstructor
public class GruppoDto {
    private Long             id;
    private String           nome;
    private String           codiceInvito;
    private Long             creatoreId;
    private String           creatoreNome;
    private int              numeroMembri;
    private long             novita;   // notifiche non ancora viste
    private List<MembroDto>  membri;

    public static GruppoDto base(Gruppo g, int numeroMembri) {
        GruppoDto d = new GruppoDto();
        d.setId(g.getId());
        d.setNome(g.getNome());
        d.setCodiceInvito(g.getCodiceInvito());
        d.setCreatoreId(g.getCreatore().getId());
        d.setCreatoreNome(g.getCreatore().getNomeCompleto());
        d.setNumeroMembri(numeroMembri);
        return d;
    }
}
