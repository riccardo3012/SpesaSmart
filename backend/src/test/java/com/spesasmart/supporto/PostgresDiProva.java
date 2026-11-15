package com.spesasmart.supporto;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.test.context.DynamicPropertyRegistry;

import java.io.IOException;
import java.io.UncheckedIOException;

/**
 * Un PostgreSQL vero per i test, avviato una sola volta per tutta la suite
 * e senza Docker: i binari arrivano come dipendenza Maven (anche per Windows).
 *
 * I test normali girano su H2 con lo schema creato da Hibernate. Quelli che
 * usano questa classe girano invece sullo schema creato dalle migrazioni
 * Flyway, con la stessa sintassi SQL e le stesse regole (ON DELETE CASCADE,
 * SET NULL, vincoli) che ci sono in produzione.
 *
 * Uso, in una classe di test @SpringBootTest:
 *
 *     @DynamicPropertySource
 *     static void database(DynamicPropertyRegistry r) { PostgresDiProva.configura(r); }
 */
public final class PostgresDiProva {

    private static EmbeddedPostgres istanza;

    private PostgresDiProva() {}

    private static synchronized EmbeddedPostgres avvia() {
        if (istanza == null) {
            try {
                istanza = EmbeddedPostgres.builder().start();
            } catch (IOException e) {
                throw new UncheckedIOException("Impossibile avviare PostgreSQL per i test", e);
            }
            // Si spegne da solo alla fine dei test.
            Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                try { istanza.close(); } catch (IOException ignorata) { }
            }));
        }
        return istanza;
    }

    /** Punta il contesto Spring al PostgreSQL di prova, con lo schema creato da Flyway. */
    public static void configura(DynamicPropertyRegistry registry) {
        EmbeddedPostgres pg = avvia();
        registry.add("spring.datasource.url", () -> pg.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "");
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("spring.jpa.database-platform", () -> "org.hibernate.dialect.PostgreSQLDialect");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }
}
