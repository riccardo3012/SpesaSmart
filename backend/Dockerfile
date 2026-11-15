# ═══════════════════════════════════════════════════════════════
#  Costruzione in due fasi.
#
#  La prima compila il progetto con Maven, la seconda tiene solo il
#  risultato: l'immagine finale non contiene Maven né i sorgenti,
#  quindi pesa molto meno e si avvia più in fretta.
# ═══════════════════════════════════════════════════════════════

# ── Fase 1: compilazione ──
FROM maven:3.9-eclipse-temurin-17 AS costruzione
WORKDIR /progetto

# Prima solo il file delle dipendenze: se non cambia, Docker riusa
# quelle già scaricate invece di riprenderle a ogni pubblicazione
COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

# ── Fase 2: esecuzione ──
FROM eclipse-temurin:17-jre
WORKDIR /app

COPY --from=costruzione /progetto/target/*.jar applicazione.jar

# Render assegna la porta tramite variabile; 8080 è solo un ripiego
ENV PORT=8080
EXPOSE 8080

# Il limite di memoria evita che la macchina venga terminata
# per consumo eccessivo sui piani con poca RAM
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "applicazione.jar"]
