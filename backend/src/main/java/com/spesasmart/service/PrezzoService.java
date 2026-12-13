package com.spesasmart.service;

import com.spesasmart.dto.*;
import com.spesasmart.exception.ApiException;
import com.spesasmart.model.Prezzo;
import com.spesasmart.model.Supermercato;
import com.spesasmart.model.Utente;
import com.spesasmart.repository.PrezzoRepository;
import com.spesasmart.repository.SupermercatoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Logica della funzione "Spesa Smart": prezzi condivisi tra utenti.
 */
@Service
@Transactional
public class PrezzoService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    /**
     * Le date sono salvate nel fuso del server (UTC su Render): si
     * convertono nell'ora italiana, altrimenti risulterebbero indietro
     * di 1-2 ore (e a cavallo della mezzanotte, del giorno prima).
     */
    private static final java.time.ZoneId ORA_ITALIANA = java.time.ZoneId.of("Europe/Rome");

    private static String formatta(java.time.LocalDateTime quando) {
        if (quando == null) return null;
        return quando.atZone(java.time.ZoneId.systemDefault())
                     .withZoneSameInstant(ORA_ITALIANA)
                     .format(FMT);
    }

    // Quanti inserimenti recenti considerare per la media
    private static final int MAX_PER_MEDIA = 10;

    private final PrezzoRepository       prezzoRepo;
    private final SupermercatoRepository superRepo;

    public PrezzoService(PrezzoRepository prezzoRepo, SupermercatoRepository superRepo) {
        this.prezzoRepo = prezzoRepo;
        this.superRepo  = superRepo;
    }

    // ══════════════════════════════════════════════════════════════
    // NORMALIZZAZIONE E RICONOSCIMENTO CATENE
    // ══════════════════════════════════════════════════════════════

    /** Rende un nome confrontabile: minuscolo, senza spazi multipli né accenti. */
    public static String normalizza(String testo) {
        if (testo == null) return "";
        return testo.trim().toLowerCase()
                // Prima si toglie la punteggiatura, poi si comprimono gli spazi:
                // l'ordine inverso lascerebbe spazi doppi dove c'era un trattino
                // ("MD - Discount" diventerebbe "md  discount").
                .replaceAll("[^a-z0-9 ]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    /**
     * Cerca di ricondurre un nome digitato a una catena esistente.
     * Riconosce le varianti tramite gli alias (es. "carrefour express" -> Carrefour).
     * Ritorna null se non trova corrispondenze.
     */
    private Supermercato riconosciCatena(String nomeDigitato) {
        String norm = normalizza(nomeDigitato);
        if (norm.isEmpty()) return null;

        // 1. Corrispondenza esatta sul nome normalizzato
        Optional<Supermercato> esatto = superRepo.findByNomeNormalizzato(norm);
        if (esatto.isPresent()) return esatto.get();

        // 2. Corrispondenza tramite alias o parola chiave contenuta
        //    (es. "carrefour market" contiene "carrefour")
        for (Supermercato s : superRepo.findAll()) {
            if (norm.contains(s.getNomeNormalizzato())) return s;
            for (String alias : s.getAlias()) {
                if (norm.contains(normalizza(alias))) return s;
            }
        }
        return null;
    }

    // ══════════════════════════════════════════════════════════════
    // SUPERMERCATI
    // ══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public List<SupermercatoDto> tuttiISupermercati() {
        return superRepo.findAll().stream()
                .sorted(Comparator.comparing(Supermercato::getEtichetta))
                .map(SupermercatoDto::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Trova un supermercato esistente o ne crea uno nuovo.
     * Applica il riconoscimento anti-duplicati.
     */
    public Supermercato trovaOCrea(Long id, String nomeDigitato) {
        // Caso A: id esplicito di un supermercato esistente
        if (id != null) {
            return superRepo.findById(id)
                    .orElseThrow(() -> new ApiException("Supermercato non trovato", HttpStatus.NOT_FOUND, "NON_TROVATO"));
        }
        // Caso B: nome digitato dall'utente
        if (nomeDigitato == null || nomeDigitato.isBlank()) {
            throw new ApiException("Indica un supermercato", HttpStatus.BAD_REQUEST, "SUPERMERCATO_MANCANTE");
        }
        // Prova a ricondurlo a una catena esistente
        Supermercato esistente = riconosciCatena(nomeDigitato);
        if (esistente != null) return esistente;

        // Altrimenti crea un nuovo supermercato (aggiunto dall'utente)
        String etichetta = nomeDigitato.trim();
        String norm = normalizza(etichetta);
        Supermercato nuovo = new Supermercato(norm, etichetta, new ArrayList<>(), true);
        return superRepo.save(nuovo);
    }

    // ══════════════════════════════════════════════════════════════
    // INSERIMENTO PREZZO
    // ══════════════════════════════════════════════════════════════

    public PrezzoSupermercatoDto inserisciPrezzo(NuovoPrezzoRequest req, Utente utente) {
        Supermercato sm = trovaOCrea(req.getSupermercatoId(), req.getSupermercatoNome());

        Prezzo p = new Prezzo();
        p.setProdottoId(req.getProdottoId());
        p.setProdottoNome(req.getProdottoNome());
        p.setSupermercato(sm);
        p.setCitta(req.getCitta().trim());
        p.setPrezzo(req.getPrezzo());
        p.setUnita(req.getUnita());
        p.setInsertoDa(utente);
        prezzoRepo.save(p);

        // Ritorna l'aggregato aggiornato per quel supermercato, limitato
        // ai prezzi con la STESSA unità di misura appena inserita.
        // Senza il filtro, la risposta immediata dopo l'inserimento
        // mescolerebbe kg, litri e pezzi, mostrando un valore diverso
        // da quello che si vedrà ricaricando la pagina.
        String unitaInserita = normalizzaUnita(req.getUnita());
        List<Prezzo> lista = prezzoRepo.findByProdottoSupermercatoCitta(
                        req.getProdottoId(), sm.getId(), req.getCitta().trim())
                .stream()
                .filter(x -> normalizzaUnita(x.getUnita()).equals(unitaInserita))
                .collect(Collectors.toList());
        return aggrega(sm, req.getCitta().trim(), lista);
    }

    // ══════════════════════════════════════════════════════════════
    // CONSULTAZIONE PREZZI
    // ══════════════════════════════════════════════════════════════

    /**
     * Per un prodotto in una città, ritorna i prezzi aggregati
     * raggruppati per supermercato (media + ultimo).
     */
    @Transactional(readOnly = true)
    public List<PrezzoSupermercatoDto> prezziPerProdotto(String prodottoId, String citta) {
        List<Prezzo> tutti = prezzoRepo.findByProdottoAndCitta(prodottoId, citta);

        // Raggruppa per supermercato E PER UNITÀ DI MISURA.
        //
        // Raggruppare solo per supermercato produrrebbe medie senza senso:
        // un prezzo di 2,50 al chilo e uno di 0,80 al pezzo verrebbero
        // mediati insieme, restituendo un numero che non corrisponde a
        // nessuna delle due misure ma che l'utente leggerebbe come reale.
        Map<String, List<Prezzo>> perSuperEUnita = tutti.stream()
                .collect(Collectors.groupingBy(
                    p -> p.getSupermercato().getId() + "|" + normalizzaUnita(p.getUnita())
                ));

        List<PrezzoSupermercatoDto> risultato = new ArrayList<>();
        for (List<Prezzo> gruppo : perSuperEUnita.values()) {
            Supermercato sm = gruppo.get(0).getSupermercato();
            risultato.add(aggrega(sm, citta, gruppo));
        }

        // Ordina dal più economico. Il confronto ha senso solo tra prezzi
        // nella stessa unità, quindi si raggruppa prima per unità.
        risultato.sort(Comparator
                .comparing(PrezzoSupermercatoDto::getUnita, Comparator.nullsLast(String::compareTo))
                .thenComparing(PrezzoSupermercatoDto::getPrezzoMedio));
        return risultato;
    }

    // ══════════════════════════════════════════════════════════════
    // HELPER: calcolo media e ultimo
    // ══════════════════════════════════════════════════════════════

    /**
     * Uniforma le grafie della stessa unità, così "Kg", "kg " e "KG"
     * non finiscono in tre gruppi distinti.
     */
    private static String normalizzaUnita(String unita) {
        if (unita == null || unita.isBlank()) return "pezzo";
        return unita.trim().toLowerCase();
    }

    /**
     * Calcola il prezzo di riferimento per un supermercato.
     *
     * COME CI SI DIFENDE DALLE MANIPOLAZIONI
     * Il valore mostrato deriva da segnalazioni di utenti qualunque, quindi
     * va costruito assumendo che qualcuno possa provare a falsarlo. Le
     * difese applicate, nell'ordine:
     *
     * 1. UN CONTRIBUTO PER PERSONA. Di ogni utente si tiene solo il prezzo
     *    più recente. Senza questo, bastava inserire dieci volte lo stesso
     *    valore per decidere da soli il prezzo mostrato a tutti.
     *
     * 2. MEDIANA INVECE DI MEDIA. La mediana è il valore centrale: due
     *    segnalazioni assurde su nove non la spostano quasi, mentre
     *    sposterebbero parecchio una media.
     *
     * 3. VALORI ANOMALI SCARTATI. Chi si discosta troppo dal centro viene
     *    escluso: protegge dagli errori di battitura oltre che dai dispetti.
     */
    private PrezzoSupermercatoDto aggrega(Supermercato sm, String citta, List<Prezzo> lista) {
        // lista già ordinata dal più recente
        if (lista.isEmpty()) {
            return new PrezzoSupermercatoDto(sm.getId(), sm.getEtichetta(), citta,
                    "kg", null, null, null, 0);
        }

        Prezzo ultimo = lista.get(0);

        // ── 1. Un solo prezzo per utente: il più recente ──
        // La lista arriva già ordinata dal più recente, quindi il primo
        // che si incontra per ciascun utente è quello da tenere.
        Map<Object, Prezzo> unoPerUtente = new LinkedHashMap<>();
        for (Prezzo p : lista) {
            // I prezzi di utenti cancellati restano ma senza autore.
            // Tutti gli anonimi contano come un unico contributore: se
            // ciascuno valesse per sé, cancellare l'account dopo aver
            // inserito dieci prezzi permetterebbe di aggirare proprio la
            // regola del contributo singolo.
            Object chiaveAutore = p.getInsertoDa() != null
                    ? "u" + p.getInsertoDa().getId()
                    : "anonimi";
            unoPerUtente.putIfAbsent(chiaveAutore, p);
        }

        List<Double> valori = unoPerUtente.values().stream()
                .limit(MAX_PER_MEDIA)
                .map(Prezzo::getPrezzo)
                .sorted()
                .collect(Collectors.toList());

        // ── 2 e 3. Valori anomali scartati, poi mediana ──
        List<Double> attendibili = scartaAnomali(valori);
        double riferimento = mediana(attendibili);
        riferimento = Math.round(riferimento * 100.0) / 100.0;

        return new PrezzoSupermercatoDto(
                sm.getId(),
                sm.getEtichetta(),
                citta,
                // Tutti i prezzi del gruppo hanno la stessa unità,
                // quindi quella dell'ultimo è quella di tutti
                normalizzaUnita(ultimo.getUnita()),
                riferimento,
                ultimo.getPrezzo(),
                formatta(ultimo.getInsertoIl()),
                // Quante persone diverse hanno contribuito, non quante
                // segnalazioni: è il numero che dice davvero quanto
                // fidarsi del valore mostrato.
                attendibili.size()
        );
    }

    /**
     * Il valore centrale di un elenco ordinato.
     * Con un numero pari di valori si fa la media dei due centrali.
     */
    private static double mediana(List<Double> ordinati) {
        if (ordinati.isEmpty()) return 0;
        int n = ordinati.size();
        if (n % 2 == 1) return ordinati.get(n / 2);
        return (ordinati.get(n / 2 - 1) + ordinati.get(n / 2)) / 2.0;
    }

    /**
     * Esclude i valori troppo distanti dal centro.
     *
     * Si usa lo scarto rispetto alla mediana invece della media, perché
     * la media sarebbe già stata spostata proprio dai valori che si
     * vogliono individuare. Sotto le quattro segnalazioni non si scarta
     * nulla: con così pochi dati non si distingue un errore da un prezzo
     * legittimamente diverso.
     */
    private static List<Double> scartaAnomali(List<Double> ordinati) {
        if (ordinati.size() < 4) return ordinati;

        double centro = mediana(ordinati);
        if (centro <= 0) return ordinati;

        // Si tiene chi sta entro il 60% di scostamento dal centro:
        // abbastanza largo da non escludere differenze reali tra negozi,
        // abbastanza stretto da tagliare fuori uno zero di troppo.
        List<Double> tenuti = ordinati.stream()
                .filter(v -> Math.abs(v - centro) / centro <= 0.60)
                .collect(Collectors.toList());

        // Se il filtro fosse troppo aggressivo si preferisce non filtrare
        return tenuti.size() >= 3 ? tenuti : ordinati;
    }
}
