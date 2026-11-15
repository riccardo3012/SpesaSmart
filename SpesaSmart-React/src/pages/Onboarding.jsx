import { useState, useEffect, useRef } from "react";
import { ONBOARDING_STEPS } from "../data/categorie";
import { useLingua } from "../utils/i18n.jsx";

export default function Onboarding({ onComplete }) {
  const { t } = useLingua();
  const [step, setStep] = useState(0);
  const titoloRef = useRef(null);

  // A ogni passo porta il focus sul titolo: lo screen reader annuncia
  // il nuovo contenuto invece di restare fermo sul pulsante premuto.
  useEffect(() => {
    titoloRef.current?.focus();
  }, [step]);
  const s = ONBOARDING_STEPS[step];
  const isLast = step === ONBOARDING_STEPS.length - 1;

  return (
    <div className="onb-backdrop" role="presentation">
      <div
        className="onb-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onb-titolo"
      >
        <div className="onb-steps" role="presentation" aria-hidden="true">
          {ONBOARDING_STEPS.map((_, i) => (
            <div key={i} className={`onb-step-dot ${i === step ? "active" : i < step ? "done" : ""}`} />
          ))}
        </div>
        {/* Il progresso viene detto a parole, non con i pallini */}
        <span className="solo-lettore-schermo">
          Passo {step + 1} di {ONBOARDING_STEPS.length}
        </span>
        <div className="onb-corpo">
          <span className="onb-emoji" aria-hidden="true">{s.emoji}</span>
          <h2 className="onb-titolo" id="onb-titolo" ref={titoloRef} tabIndex={-1}>{s.titolo}</h2>
          <p className="onb-testo">{s.testo}</p>
        </div>
        <div className="onb-actions">
          {!isLast && <button className="onb-btn-skip" onClick={onComplete}>Salta</button>}
          <button className="onb-btn-next" onClick={() => isLast ? onComplete() : setStep(i => i + 1)}>
            {isLast
              ? <><span aria-hidden="true">🚀</span> {t("onb_inizia")}</>
              : <>{t("onb_avanti")} <span aria-hidden="true">→</span></>}
          </button>
        </div>
      </div>
    </div>
  );
}
