package com.spesasmart.service;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * Invio delle email dell'applicazione.
 *
 * Se il servizio di posta non è configurato, l'invio non blocca
 * l'applicazione: il contenuto viene scritto nei log così è comunque
 * possibile procedere durante lo sviluppo.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final Environment    ambiente;

    @Value("${app.mail.mittente:noreply@spesasmart.it}")
    private String mittente;

    // Nessun ripiego a localhost: in produzione e staging il valore
    // arriva dalle configurazioni dedicate, che lo pretendono. Lasciare
    // un indirizzo locale qui significherebbe che un errore di
    // configurazione produce email con collegamenti inutilizzabili,
    // invece di bloccare l'avvio come dovrebbe.
    @Value("${app.frontend.url}")
    private String urlFrontend;

    @Value("${app.mail.abilitato:false}")
    private boolean mailAbilitata;

    public EmailService(JavaMailSender mailSender, Environment ambiente) {
        this.mailSender = mailSender;
        this.ambiente   = ambiente;
    }

    /**
     * True se l'applicazione è raggiungibile da internet.
     *
     * Comprende sia la produzione sia lo staging: in entrambi i casi i
     * log stanno su un server, vengono raccolti da sistemi esterni e
     * letti da più persone. Un collegamento di recupero password lì
     * dentro è un account regalato a chiunque vi abbia accesso.
     *
     * Solo in sviluppo, dove i log restano sul proprio computer, il
     * collegamento viene mostrato: serve a provare il flusso senza
     * configurare un servizio di posta.
     */
    private boolean inProduzione() {
        for (String p : ambiente.getActiveProfiles()) {
            if ("prod".equalsIgnoreCase(p) || "staging".equalsIgnoreCase(p)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Invia il link per reimpostare la password.
     * Il link porta al frontend, che poi chiama l'API con il token.
     */
    public void inviaRecuperoPassword(String destinatario, String nomeUtente, String token) {
        String link = urlFrontend + "/?reset=" + token;

        if (!mailAbilitata) {
            // In produzione il collegamento NON va mai scritto nei log:
            // chi legge i log potrebbe usarlo per entrare nell'account.
            // Meglio un errore evidente che un token in chiaro.
            if (inProduzione()) {
                log.error("Invio email disattivato in produzione: impossibile "
                        + "recapitare il collegamento di recupero. Imposta MAIL_ABILITATO=true.");
                return;
            }
            // Solo in sviluppo: il collegamento nei log permette di provare
            // il flusso senza configurare un servizio di posta.
            log.warn("═══════════════════════════════════════════════════");
            log.warn("INVIO EMAIL DISATTIVATO (sviluppo) — recupero password:");
            log.warn("  Destinatario: {}", destinatario);
            log.warn("  Link: {}", link);
            log.warn("Per attivare l'invio reale imposta app.mail.abilitato=true");
            log.warn("═══════════════════════════════════════════════════");
            return;
        }

        try {
            MimeMessage messaggio = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(messaggio, true, "UTF-8");

            helper.setFrom(mittente, "SpesaSmart");
            helper.setTo(destinatario);
            helper.setSubject("Reimposta la tua password — SpesaSmart");
            helper.setText(corpoHtml(nomeUtente, link), true);

            mailSender.send(messaggio);
            log.info("Email di recupero password inviata a {}", mascheraEmail(destinatario));

        } catch (Exception e) {
            log.error("Impossibile inviare l'email di recupero a {}: {}",
                      mascheraEmail(destinatario), e.getMessage());
            // Non rilanciamo: l'utente riceve comunque una risposta generica,
            // per non rivelare se l'indirizzo esiste nel sistema.
        }
    }

    /**
     * Invia il collegamento per confermare l'indirizzo email.
     * Serve a verificare che chi si registra possieda davvero quella casella.
     */
    public void inviaVerificaEmail(String destinatario, String nomeUtente, String token) {
        String link = urlFrontend + "/?verifica=" + token;

        if (!mailAbilitata) {
            if (inProduzione()) {
                log.error("Invio email disattivato in produzione: impossibile "
                        + "recapitare il collegamento di verifica.");
                return;
            }
            log.warn("═══════════════════════════════════════════════════");
            log.warn("INVIO EMAIL DISATTIVATO (sviluppo) — verifica indirizzo:");
            log.warn("  Destinatario: {}", destinatario);
            log.warn("  Link: {}", link);
            log.warn("═══════════════════════════════════════════════════");
            return;
        }

        try {
            MimeMessage messaggio = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(messaggio, true, "UTF-8");
            helper.setFrom(mittente, "SpesaSmart");
            helper.setTo(destinatario);
            helper.setSubject("Conferma il tuo indirizzo — SpesaSmart");
            helper.setText(corpoVerifica(nomeUtente, link), true);
            mailSender.send(messaggio);
            log.info("Email di verifica inviata a {}", mascheraEmail(destinatario));
        } catch (Exception e) {
            // Un errore qui non deve impedire la registrazione: l'utente
            // potrà comunque usare l'app e richiedere un nuovo invio.
            log.error("Impossibile inviare la verifica a {}: {}",
                      mascheraEmail(destinatario), e.getMessage());
        }
    }

    /** Avvisa che l'abbonamento sta per scadere. */
    public void inviaProInScadenza(String destinatario, String nomeUtente, long giorni) {
        if (!mailAbilitata) {
            log.info("[email disattivata] Avviso scadenza PRO ({} giorni) per {}",
                     giorni, mascheraEmail(destinatario));
            return;
        }
        try {
            MimeMessage messaggio = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(messaggio, true, "UTF-8");
            helper.setFrom(mittente, "SpesaSmart");
            helper.setTo(destinatario);
            helper.setSubject(giorni <= 7
                ? "Il tuo abbonamento scade tra pochi giorni"
                : "Il tuo abbonamento scade tra un mese");
            helper.setText(corpoScadenzaVicina(nomeUtente, giorni), true);
            mailSender.send(messaggio);
        } catch (Exception e) {
            log.error("Impossibile inviare l'avviso di scadenza: {}", e.getMessage());
        }
    }

    /** Comunica che l'abbonamento è scaduto. */
    public void inviaProScaduto(String destinatario, String nomeUtente) {
        if (!mailAbilitata) {
            log.info("[email disattivata] Abbonamento scaduto per {}", mascheraEmail(destinatario));
            return;
        }
        try {
            MimeMessage messaggio = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(messaggio, true, "UTF-8");
            helper.setFrom(mittente, "SpesaSmart");
            helper.setTo(destinatario);
            helper.setSubject("Il tuo abbonamento è terminato");
            helper.setText(corpoScaduto(nomeUtente), true);
            mailSender.send(messaggio);
        } catch (Exception e) {
            log.error("Impossibile inviare l'avviso di abbonamento scaduto: {}", e.getMessage());
        }
    }

    private String corpoScadenzaVicina(String nome, long giorni) {
        String quando = giorni <= 1 ? "domani"
                      : giorni <= 7 ? "tra " + giorni + " giorni"
                      : "tra circa un mese";
        return """
            <!DOCTYPE html>
            <html lang="it">
            <body style="margin:0;padding:0;background:#f7f9f5;font-family:Arial,Helvetica,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr><td align="center">
                  <table width="100%%" cellpadding="0" cellspacing="0"
                         style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
                    <tr>
                      <td style="background:#1a6b3a;padding:26px;text-align:center;">
                        <div style="color:#ffffff;font-size:21px;font-weight:bold;">SpesaSmart</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:30px 28px;">
                        <p style="font-size:17px;color:#1f2d24;margin:0 0 14px;">Ciao %s,</p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 18px;">
                          Il tuo abbonamento scade <strong>%s</strong>.
                        </p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 18px;">
                          Rinnovando continuerai a usare il Piano Spesa e a navigare
                          senza pubblicità. I tuoi dati restano al loro posto in ogni caso.
                        </p>
                        <p style="font-size:13px;color:#7a8a80;line-height:1.6;margin:0;">
                          Se preferisci non rinnovare, non devi fare nulla: l'account
                          tornerà semplicemente alla versione base.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nome, quando);
    }

    private String corpoScaduto(String nome) {
        return """
            <!DOCTYPE html>
            <html lang="it">
            <body style="margin:0;padding:0;background:#f7f9f5;font-family:Arial,Helvetica,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr><td align="center">
                  <table width="100%%" cellpadding="0" cellspacing="0"
                         style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
                    <tr>
                      <td style="background:#1a6b3a;padding:26px;text-align:center;">
                        <div style="color:#ffffff;font-size:21px;font-weight:bold;">SpesaSmart</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:30px 28px;">
                        <p style="font-size:17px;color:#1f2d24;margin:0 0 14px;">Ciao %s,</p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 18px;">
                          Il tuo abbonamento è terminato. Da ora l'app torna alla
                          versione base: rivedrai la pubblicità e il Piano Spesa non
                          sarà più accessibile.
                        </p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 18px;">
                          <strong>Nulla è andato perso.</strong> Lista, frigo, storico e
                          previsioni restano dove li hai lasciati: rinnovando li ritrovi
                          esattamente come sono adesso.
                        </p>
                        <p style="font-size:13px;color:#7a8a80;line-height:1.6;margin:0;">
                          Grazie per aver usato SpesaSmart in questi mesi.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nome);
    }

    /** Avvisa l'utente che la password è stata cambiata. */
    public void inviaConfermaCambio(String destinatario, String nomeUtente) {
        if (!mailAbilitata) {
            log.info("[email disattivata] Conferma cambio password per {}", mascheraEmail(destinatario));
            return;
        }
        try {
            MimeMessage messaggio = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(messaggio, true, "UTF-8");
            helper.setFrom(mittente, "SpesaSmart");
            helper.setTo(destinatario);
            helper.setSubject("Password modificata — SpesaSmart");
            helper.setText(corpoConferma(nomeUtente), true);
            mailSender.send(messaggio);
        } catch (Exception e) {
            log.error("Impossibile inviare la conferma di cambio password: {}", e.getMessage());
        }
    }

    // ── Modelli delle email ───────────────────────────────────

    private String corpoHtml(String nome, String link) {
        return """
            <!DOCTYPE html>
            <html lang="it">
            <body style="margin:0;padding:0;background:#f7f9f5;font-family:Arial,Helvetica,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr><td align="center">
                  <table width="100%%" cellpadding="0" cellspacing="0"
                         style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;
                                box-shadow:0 4px 16px rgba(0,0,0,.08);">
                    <tr>
                      <td style="background:#1a6b3a;padding:28px 24px;text-align:center;">
                        <div style="font-size:40px;">&#128722;</div>
                        <div style="color:#ffffff;font-size:22px;font-weight:bold;margin-top:8px;">SpesaSmart</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:32px 28px;">
                        <p style="font-size:17px;color:#1f2d24;margin:0 0 16px;">Ciao %s,</p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 24px;">
                          Hai chiesto di reimpostare la password del tuo account.
                          Tocca il pulsante qui sotto per sceglierne una nuova.
                        </p>
                        <table cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                          <tr><td style="background:#2d9653;border-radius:12px;">
                            <a href="%s" style="display:block;padding:15px 32px;color:#ffffff;
                                                font-size:16px;font-weight:bold;text-decoration:none;">
                              Reimposta la password
                            </a>
                          </td></tr>
                        </table>
                        <p style="font-size:13px;color:#7a8a80;line-height:1.6;margin:0 0 8px;">
                          Il link è valido per <strong>un'ora</strong> e può essere usato una sola volta.
                        </p>
                        <p style="font-size:13px;color:#7a8a80;line-height:1.6;margin:0;">
                          Se non hai fatto tu questa richiesta, ignora questa email:
                          la tua password resta invariata.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#f7f9f5;padding:18px 24px;text-align:center;">
                        <p style="font-size:11px;color:#9aa89f;margin:0;">
                          Email automatica, non rispondere a questo messaggio.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nome, link);
    }

    private String corpoVerifica(String nome, String link) {
        return """
            <!DOCTYPE html>
            <html lang="it">
            <body style="margin:0;padding:0;background:#f7f9f5;font-family:Arial,Helvetica,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr><td align="center">
                  <table width="100%%" cellpadding="0" cellspacing="0"
                         style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;
                                box-shadow:0 4px 16px rgba(0,0,0,.08);">
                    <tr>
                      <td style="background:#1a6b3a;padding:28px 24px;text-align:center;">
                        <div style="font-size:40px;">&#128722;</div>
                        <div style="color:#ffffff;font-size:22px;font-weight:bold;margin-top:8px;">SpesaSmart</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:32px 28px;">
                        <p style="font-size:17px;color:#1f2d24;margin:0 0 16px;">Benvenuto %s!</p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 24px;">
                          Manca solo un passaggio: conferma che questo indirizzo è tuo.
                        </p>
                        <table cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                          <tr><td style="background:#2d9653;border-radius:12px;">
                            <a href="%s" style="display:block;padding:15px 32px;color:#ffffff;
                                                font-size:16px;font-weight:bold;text-decoration:none;">
                              Conferma il mio indirizzo
                            </a>
                          </td></tr>
                        </table>
                        <p style="font-size:13px;color:#7a8a80;line-height:1.6;margin:0;">
                          Il collegamento resta valido per <strong>48 ore</strong>.
                          Se non ti sei registrato tu, ignora questa email.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nome, link);
    }

    private String corpoConferma(String nome) {
        return """
            <!DOCTYPE html>
            <html lang="it">
            <body style="margin:0;padding:0;background:#f7f9f5;font-family:Arial,Helvetica,sans-serif;">
              <table width="100%%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
                <tr><td align="center">
                  <table width="100%%" cellpadding="0" cellspacing="0"
                         style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
                    <tr>
                      <td style="background:#1a6b3a;padding:24px;text-align:center;">
                        <div style="color:#ffffff;font-size:20px;font-weight:bold;">SpesaSmart</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:28px;">
                        <p style="font-size:16px;color:#1f2d24;margin:0 0 14px;">Ciao %s,</p>
                        <p style="font-size:15px;color:#4a5a50;line-height:1.6;margin:0 0 18px;">
                          La password del tuo account è stata modificata correttamente.
                        </p>
                        <p style="font-size:13px;color:#c0392b;line-height:1.6;margin:0;">
                          Se non sei stato tu, contattaci subito: qualcuno potrebbe aver
                          avuto accesso al tuo account.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </body>
            </html>
            """.formatted(nome);
    }

    private String mascheraEmail(String email) {
        if (email == null || !email.contains("@")) return "***";
        String[] parti = email.split("@");
        String u = parti[0];
        return (u.length() <= 2 ? "**" : u.substring(0, 2) + "***") + "@" + parti[1];
    }
}
