/**
 * Disegna una bandiera in puro CSS (niente emoji).
 * Riceve i colori e la direzione delle strisce dai dati della lingua.
 */
export default function BandieraCss({ lingua, size = 22 }) {
  if (!lingua) return null;
  const { strisce, dir } = lingua;
  const stile = {
    width: size * 1.4,
    height: size,
    borderRadius: 3,
    overflow: "hidden",
    display: "flex",
    flexDirection: dir === "h" ? "column" : "row",
    flexShrink: 0,
    border: "1px solid rgba(0,0,0,.15)",
    boxShadow: "0 1px 2px rgba(0,0,0,.12)",
  };

  // Union Jack semplificata (croce bianca e rossa su blu)
  if (dir === "uk") {
    return (
      <span style={{ ...stile, position: "relative", background: strisce[0] }}>
        <span style={{ position: "absolute", left: 0, right: 0, top: "38%", height: "24%", background: strisce[1] }} />
        <span style={{ position: "absolute", top: 0, bottom: 0, left: "38%", width: "24%", background: strisce[1] }} />
        <span style={{ position: "absolute", left: 0, right: 0, top: "44%", height: "12%", background: strisce[2] }} />
        <span style={{ position: "absolute", top: 0, bottom: 0, left: "44%", width: "12%", background: strisce[2] }} />
      </span>
    );
  }

  // Bandiere a strisce (verticali o orizzontali)
  return (
    <span style={stile}>
      {strisce.map((c, i) => (
        <span key={i} style={{ flex: 1, background: c }} />
      ))}
    </span>
  );
}
