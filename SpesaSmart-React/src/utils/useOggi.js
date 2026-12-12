import { useEffect, useState } from "react";
import { isoDaData } from "./ricette/abbinamento";

/**
 * La data di oggi ("YYYY-MM-DD") che si aggiorna da sola a mezzanotte e
 * quando l'app torna in primo piano: così proposte, piano e scadenze non
 * restano fermi al giorno in cui la schermata è stata aperta.
 */
export function useOggi() {
  const [oggi, setOggi] = useState(() => isoDaData(new Date()));
  useEffect(() => {
    const aggiorna = () => setOggi(isoDaData(new Date()));
    let timer;
    const programma = () => {
      const ora = new Date();
      const domani = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate() + 1);
      timer = setTimeout(() => { aggiorna(); programma(); }, domani - ora + 1000);
    };
    programma();
    // Il timer può slittare se il telefono sospende l'app: si ricontrolla al rientro.
    window.addEventListener("focus", aggiorna);
    document.addEventListener("visibilitychange", aggiorna);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", aggiorna);
      document.removeEventListener("visibilitychange", aggiorna);
    };
  }, []);
  return oggi;
}
