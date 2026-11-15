package com.spesasmart;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Verifica che le migrazioni Flyway siano davvero allineate alle entità
 * JPA, usando un vero PostgreSQL invece di H2.
 *
 * PERCHÉ QUESTO TEST ESISTE
 * I test "normali" dell'applicazione girano su H2 con lo schema creato
 * al volo da Hibernate (ddl-auto=create-drop): in quelle condizioni,
 * un disallineamento tra la migrazione V1 e le entità non si vedrebbe
 * mai, perché Hibernate non sta leggendo la migrazione, la sta
 * ignorando e creando le tabelle a modo suo.
 *
 * Qui invece:
 *  1. si avvia un vero PostgreSQL in un contenitore Docker temporaneo
 *  2. Flyway applica per davvero la migrazione V1 (la stessa sintassi
 *     SQL, gli stessi vincoli, che finirebbero in produzione)
 *  3. Hibernate, con ddl-auto=validate, controlla che ogni entità
 *     corrisponda esattamente a quello che Flyway ha creato
 *
 * Se qualcuno aggiunge un campo a un'entità dimenticando di scrivere
 * la migrazione corrispondente (o viceversa), QUESTO test fallisce
 * subito, con lo stesso identico errore che si vedrebbe all'avvio in
 * produzione — invece di scoprirlo dopo il rilascio.
 *
 * REQUISITO: serve Docker installato e in esecuzione sulla macchina
 * che fa girare i test. Se Docker non è disponibile, questo singolo
 * test fallisce ma il resto della suite continua normalmente.
 */
@Testcontainers
@SpringBootTest
// "dev" solo per superare il controllo che richiede un profilo esplicito
// all'avvio (ControlloConfigurazione): qui non c'entra con lo sviluppo,
// serve solo a far partire il contesto. Flyway resta comunque forzato ad
// "abilitato" dalle proprietà dinamiche qui sotto, indipendentemente da
// cosa direbbe normalmente questo profilo.
@ActiveProfiles("dev")
class FlywayMigrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("spesasmart_test")
            .withUsername("test")
            .withPassword("test");

    /**
     * Punta l'applicazione, solo per questo test, al PostgreSQL del
     * contenitore invece che al database configurato normalmente.
     */
    @DynamicPropertySource
    static void configuraDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);

        // Qui Flyway resta attivo (a differenza degli altri test) e
        // Hibernate si limita a verificare, non a creare nulla di suo.
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }

    @Test
    @DisplayName("La migrazione V1 crea uno schema coerente con tutte le entità JPA")
    void migrazioneAllineataAlleEntita() {
        // Se il contesto Spring si avvia senza eccezioni, significa che:
        //  - Flyway ha applicato la migrazione senza errori SQL
        //  - Hibernate ha validato ogni entità contro lo schema risultante
        //    senza trovare colonne, tipi o vincoli mancanti
        //
        // Un eventuale disallineamento farebbe fallire l'avvio del
        // contesto con un errore esplicito su quale tabella e quale
        // colonna non corrispondono.
    }
}
