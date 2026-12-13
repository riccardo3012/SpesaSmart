package com.spesasmart.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Decide come rispondere quando una richiesta non è autenticata.
 *
 * Senza questa classe, Spring Security può rispondere in modi diversi
 * a seconda del punto esatto in cui l'autenticazione fallisce (token
 * assente, scaduto, o riferito a un utente disattivato): a volte 401,
 * a volte 403. Il frontend però ascolta specificamente il 401 per
 * capire che la sessione è scaduta e riportare l'utente al login — con
 * risposte incoerenti, quel meccanismo smetterebbe di funzionare in
 * alcuni casi senza un motivo evidente.
 *
 * Con questa classe, ogni richiesta non autenticata riceve sempre
 * la stessa risposta: 401, con un corpo JSON coerente col resto delle
 * API (vedi GlobalExceptionHandler).
 */
@Component
public class GestoreErroriAutenticazione implements AuthenticationEntryPoint {

    private final ObjectMapper mapper = new ObjectMapper()
            .findAndRegisterModules(); // per serializzare correttamente LocalDateTime

    @Override
    public void commence(HttpServletRequest richiesta,
                         HttpServletResponse risposta,
                         AuthenticationException eccezione) throws IOException {

        risposta.setStatus(HttpServletResponse.SC_UNAUTHORIZED); // sempre 401
        risposta.setContentType(MediaType.APPLICATION_JSON_VALUE);
        risposta.setCharacterEncoding("UTF-8");

        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("timestamp", LocalDateTime.now().toString());
        corpo.put("status", 401);
        corpo.put("messaggio", "Sessione non valida o scaduta. Accedi di nuovo.");
        corpo.put("codice", "SESSIONE_SCADUTA");
        corpo.put("path", richiesta.getRequestURI());

        mapper.writeValue(risposta.getWriter(), corpo);
    }
}
