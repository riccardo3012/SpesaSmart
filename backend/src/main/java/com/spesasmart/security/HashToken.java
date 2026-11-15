package com.spesasmart.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

/**
 * Trasforma un token nella sua impronta, per non conservarlo in chiaro.
 *
 * PERCHÉ SERVE
 * I token di rinnovo e quelli di recupero password valgono quanto le
 * credenziali: chi ne possiede uno può entrare nell'account. Salvarli
 * così come sono significa che chiunque ottenga una copia del database
 * — un backup finito nel posto sbagliato, un accesso non autorizzato —
 * potrebbe usarli immediatamente.
 *
 * Conservando solo l'impronta, quella copia diventa inutile: dall'impronta
 * non si risale al token. Il confronto funziona lo stesso, perché lo
 * stesso valore produce sempre la stessa impronta.
 *
 * PERCHÉ SHA-256 E NON BCRYPT
 * Per le password si usa BCrypt, che è volutamente lento per rendere
 * faticoso provarle a tentativi. Qui non serve: questi token sono
 * generati a caso e lunghi, quindi indovinarli è già impossibile. Serve
 * invece velocità, perché il confronto avviene a ogni rinnovo.
 */
public final class HashToken {

    private HashToken() { }

    /** L'impronta del token, in una forma adatta a stare in una colonna di testo. */
    public static String di(String token) {
        if (token == null) return null;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] impronta = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(impronta);
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 è parte della piattaforma: se manca, qualcosa di
            // molto più grave non va nell'ambiente di esecuzione.
            throw new IllegalStateException("SHA-256 non disponibile", e);
        }
    }
}
