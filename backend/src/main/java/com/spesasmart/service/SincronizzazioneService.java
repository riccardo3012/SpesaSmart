package com.spesasmart.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.DatoUtente;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.DatoUtenteRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Sincronizzazione dei dati personali tra i dispositivi di un utente.
 *
 * Il telefono resta la memoria principale (funziona anche offline); il
 * server ne conserva una copia per chiave. Ogni salvataggio dichiara da
 * quale versione è partito: se nel frattempo un altro dispositivo ha
 * salvato, il salvataggio viene respinto con la copia aggiornata, e il
 * telefono unisce le modifiche prima di riprovare.
 */
@Service
public class SincronizzazioneService {

    /** Le sole chiavi che l'app può salvare: niente spazio libero illimitato. */
    public static final Set<String> CHIAVI_AMMESSE = Set.of(
        "lista", "frigo", "storia", "preferiti", "liked", "spesa_presi", "piano_previsioni",
        // "Cosa cucino?": piano delle cene e registro di ciò che si è cucinato
        "piano_pasti", "consumi"
    );

    /**
     * Dimensione massima di un singolo blocco (JSON serializzato).
     * 1 MB: la cronologia delle spese è il blocco più grande (circa 3 KB
     * a spesa, quindi qualche centinaio di spese).
     */
    public static final int MAX_BYTE = 1024 * 1024;

    private final DatoUtenteRepository repo;
    private final ObjectMapper mapper;

    public SincronizzazioneService(DatoUtenteRepository repo, ObjectMapper mapper) {
        this.repo = repo;
        this.mapper = mapper;
    }

    /** Copia del server: valore, versione e data di ogni chiave. */
    public record Copia(JsonNode valore, long versione, Instant aggiornatoIl) {}

    /** Esito di un salvataggio: riuscito (nuova versione) o in conflitto (copia attuale). */
    public record Esito(boolean conflitto, Copia copia) {}

    @Transactional(readOnly = true)
    public Map<String, Copia> tutti(Utente utente) {
        Map<String, Copia> dati = new LinkedHashMap<>();
        for (DatoUtente d : repo.findByUtente(utente)) {
            dati.put(d.getChiave(), copiaDi(d));
        }
        return dati;
    }

    /**
     * @param versioneBase versione da cui è partito il dispositivo;
     *                     null se non ha mai ricevuto una copia dal server
     */
    @Transactional
    public Esito salva(Utente utente, String chiave, JsonNode valore, Long versioneBase) {
        if (!CHIAVI_AMMESSE.contains(chiave)) {
            throw new ApiException("Dato non sincronizzabile: " + chiave, HttpStatus.BAD_REQUEST);
        }
        if (valore == null || valore.isMissingNode()) {
            throw new ApiException("Valore mancante", HttpStatus.BAD_REQUEST);
        }
        String testo;
        try {
            testo = mapper.writeValueAsString(valore);
        } catch (JsonProcessingException e) {
            throw new ApiException("Valore non valido", HttpStatus.BAD_REQUEST);
        }
        if (testo.getBytes(StandardCharsets.UTF_8).length > MAX_BYTE) {
            throw new ApiException("Dati troppo grandi per essere sincronizzati", HttpStatus.PAYLOAD_TOO_LARGE, "DATI_TROPPO_GRANDI");
        }

        Instant ora = Instant.now();
        Optional<DatoUtente> attuale = repo.findByUtenteAndChiave(utente, chiave);

        if (attuale.isEmpty()) {
            // Primo salvataggio di questa chiave. Se due dispositivi lo
            // fanno insieme, il vincolo unico fa fallire il secondo con 409
            // (GlobalExceptionHandler): il dispositivo rilegge e riprova.
            DatoUtente nuovo = new DatoUtente();
            nuovo.setUtente(utente);
            nuovo.setChiave(chiave);
            nuovo.setValore(testo);
            nuovo.setVersione(1);
            nuovo.setAggiornatoIl(ora);
            return new Esito(false, copiaDi(repo.saveAndFlush(nuovo)));
        }

        // Il dispositivo non conosce la copia del server (o ne conosce una
        // vecchia): prima deve unire le modifiche, non sovrascriverle.
        if (versioneBase == null
                || repo.aggiornaSeVersione(utente, chiave, testo, versioneBase, ora) == 0) {
            DatoUtente server = repo.findByUtenteAndChiave(utente, chiave).orElseThrow();
            return new Esito(true, copiaDi(server));
        }
        return new Esito(false, copiaDi(repo.findByUtenteAndChiave(utente, chiave).orElseThrow()));
    }

    private Copia copiaDi(DatoUtente d) {
        try {
            return new Copia(mapper.readTree(d.getValore()), d.getVersione(), d.getAggiornatoIl());
        } catch (JsonProcessingException e) {
            // Non dovrebbe succedere: il valore è stato validato al salvataggio.
            throw new IllegalStateException("Dato salvato non leggibile (id " + d.getId() + ")", e);
        }
    }
}
