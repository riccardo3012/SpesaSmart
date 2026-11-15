package com.spesasmart.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

/**
 * Determina l'indirizzo di chi sta facendo la richiesta.
 *
 * IL PROBLEMA
 * Quando l'applicazione sta dietro un servizio che la espone su internet
 * (Render, Railway, nginx…), l'indirizzo che il server vede è quello del
 * servizio, non quello dell'utente: quello vero arriva nell'intestazione
 * X-Forwarded-For.
 *
 * Il punto è che quell'intestazione la può scrivere chiunque. Se il
 * backend è raggiungibile direttamente, basta inviarne una inventata per
 * cambiare indirizzo a ogni richiesta e aggirare del tutto i limiti sui
 * tentativi di accesso.
 *
 * LA REGOLA APPLICATA
 * L'intestazione viene creduta solo se la richiesta arriva davvero da un
 * indirizzo riconosciuto come proprio servizio di ingresso. In tutti gli
 * altri casi si usa l'indirizzo reale della connessione, che non si può
 * falsificare.
 */
@Component
public class IndirizzoClient {

    /**
     * Indirizzi dei servizi di ingresso di cui ci si fida.
     *
     * Va impostato in produzione con l'indirizzo del proprio servizio di
     * hosting. Lasciandolo vuoto, l'intestazione non viene mai creduta:
     * è la scelta prudente, perché un limite calcolato su indirizzi falsi
     * non protegge da nulla.
     */
    @Value("${app.proxy.fidati:}")
    private String proxyFidati;

    /** True se la richiesta proviene da un servizio di ingresso riconosciuto. */
    private boolean daProxyFidato(String indirizzoConnessione) {
        if (proxyFidati == null || proxyFidati.isBlank()) return false;

        List<String> ammessi = Arrays.stream(proxyFidati.split(","))
                .map(String::trim)
                .filter(x -> !x.isEmpty())
                .toList();

        return ammessi.stream().anyMatch(a ->
                   a.equals(indirizzoConnessione)
                // Prefisso: permette di indicare una rete intera,
                // per esempio "10.0." per tutti gli indirizzi interni
                || (a.endsWith(".") && indirizzoConnessione.startsWith(a)));
    }

    /**
     * L'indirizzo da usare per i limiti sulle richieste.
     *
     * @return l'indirizzo dell'utente se attendibile, altrimenti quello
     *         della connessione
     */
    public String di(HttpServletRequest richiesta) {
        String connessione = richiesta.getRemoteAddr();

        if (!daProxyFidato(connessione)) {
            // Nessun servizio di ingresso riconosciuto: l'intestazione
            // potrebbe essere stata scritta dal client stesso
            return connessione;
        }

        String inoltrato = richiesta.getHeader("X-Forwarded-For");
        if (inoltrato == null || inoltrato.isBlank()) {
            return connessione;
        }

        // L'intestazione contiene la catena degli indirizzi attraversati:
        // il primo è quello dell'utente
        String primo = inoltrato.split(",")[0].trim();
        return primo.isEmpty() ? connessione : primo;
    }
}
