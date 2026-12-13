package com.spesasmart.service;

import com.spesasmart.dto.*;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.ListaSpesa;
import com.spesasmart.model.Prodotto;
import com.spesasmart.model.Utente;
import com.spesasmart.model.VoceLista;
import com.spesasmart.repository.ListaSpesaRepository;
import com.spesasmart.repository.ProdottoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Logica delle liste della spesa personali.
 *
 * Tutto il metodo gira dentro un'unica transazione: da qui la lettura
 * delle voci (relazione lazy) avviene sempre mentre la connessione al
 * database è ancora aperta, evitando la LazyInitializationException
 * che si avrebbe leggendo le voci nel controller o nel DTO dopo che
 * il repository ha già chiuso la propria transazione.
 */
@Service
@Transactional
public class ListaSpesaService {

    private final ListaSpesaRepository listaRepo;
    private final ProdottoRepository   prodottoRepo;

    public ListaSpesaService(ListaSpesaRepository listaRepo, ProdottoRepository prodottoRepo) {
        this.listaRepo    = listaRepo;
        this.prodottoRepo = prodottoRepo;
    }

    /** Recupera una lista verificando che appartenga a chi la richiede. */
    private ListaSpesa mia(Long id, Utente utente) {
        return listaRepo.findByIdAndUtente(id, utente)
                .orElseThrow(() -> new ApiException("Lista non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO"));
    }

    @Transactional(readOnly = true)
    public java.util.List<ListaSpesaDto> mieListe(Utente utente) {
        return listaRepo.findByUtenteOrderByCreataIlDesc(utente)
                .stream().map(ListaSpesaDto::fromEntity).toList();
    }

    public ListaSpesaDto creaLista(NuovaListaRequest req, Utente utente) {
        ListaSpesa lista = new ListaSpesa();
        lista.setNomeLista(req.getNomeLista());
        lista.setUtente(utente);
        return ListaSpesaDto.fromEntity(listaRepo.save(lista));
    }

    @Transactional(readOnly = true)
    public ListaSpesaDto dettaglio(Long id, Utente utente) {
        return ListaSpesaDto.fromEntity(mia(id, utente));
    }

    public void elimina(Long id, Utente utente) {
        listaRepo.delete(mia(id, utente));
    }

    public ListaSpesaDto aggiungiVoce(Long id, AggiungiVoceRequest req, Utente utente) {
        ListaSpesa lista = mia(id, utente);

        VoceLista voce = new VoceLista();
        voce.setLista(lista);
        voce.setQuantita(req.getQuantita() > 0 ? req.getQuantita() : 1);
        voce.setUnita(req.getUnita());

        if (req.getProdottoId() != null) {
            Prodotto p = prodottoRepo.findById(req.getProdottoId())
                    .orElseThrow(() -> new ApiException("Prodotto non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
            voce.setProdotto(p);
        } else {
            voce.setNomeLìbero(req.getNomeLibero());
        }

        lista.getVoci().add(voce);
        return ListaSpesaDto.fromEntity(listaRepo.save(lista));
    }

    public ListaSpesaDto segnaAcquistato(Long id, Long voceId, boolean valore, Utente utente) {
        ListaSpesa lista = mia(id, utente);
        lista.getVoci().stream()
                .filter(v -> v.getId().equals(voceId))
                .findFirst()
                .orElseThrow(() -> new ApiException("Voce non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO"))
                .setAcquistato(valore);
        return ListaSpesaDto.fromEntity(listaRepo.save(lista));
    }

    public ListaSpesaDto rimuoviVoce(Long id, Long voceId, Utente utente) {
        ListaSpesa lista = mia(id, utente);
        boolean rimossa = lista.getVoci().removeIf(v -> v.getId().equals(voceId));
        if (!rimossa) {
            throw new ApiException("Voce non trovata", HttpStatus.NOT_FOUND, "NON_TROVATO");
        }
        return ListaSpesaDto.fromEntity(listaRepo.save(lista));
    }
}
