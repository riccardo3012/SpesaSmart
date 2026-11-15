package com.spesasmart;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Punto di avvio dell'applicazione SpesaSmart.
 *
 * @EnableScheduling attiva le attività periodiche di manutenzione
 * (pulizia dei token scaduti e dei contatori di sicurezza).
 */
@SpringBootApplication
@EnableScheduling
public class SpesaSmartApplication {
    public static void main(String[] args) {
        SpringApplication.run(SpesaSmartApplication.class, args);
    }
}
