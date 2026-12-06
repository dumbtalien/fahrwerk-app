// Verlustrechnung für das Druck-Protokoll eines Federelements.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Ganze Kalendertage zwischen zwei Zeitpunkten in lokaler Zeit. */
function calendarDaysBetween(fromIso, toIso) {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  // Math.round gleicht Sommerzeit-Sprünge (23/25-Stunden-Tage) aus.
  return Math.round((toMidnight - fromMidnight) / MS_PER_DAY);
}

/** Druck, den das Federelement nach dieser Messung hatte. */
function pressureAfter(measurement) {
  return measurement.pumped ? measurement.targetPsiAtTime : measurement.psi;
}

/**
 * Berechnet die Protokoll-Einträge.
 * @param {Array<{id:string, at:string, psi:number, pumped:boolean, targetPsiAtTime:number}>} measurements
 *   aufsteigend nach `at` sortiert
 * @returns {Array<{id:string, at:string, psi:number, pumped:boolean, lossPsi:number|null, days:number|null, deviationPsi:number}>}
 *   neueste zuerst
 */
export function computeLog(measurements) {
  const entries = measurements.map((current, index) => {
    const prev = index > 0 ? measurements[index - 1] : null;
    return {
      id: current.id,
      at: current.at,
      psi: current.psi,
      pumped: current.pumped,
      lossPsi: prev ? round1(current.psi - pressureAfter(prev)) : null,
      days: prev ? calendarDaysBetween(prev.at, current.at) : null,
      deviationPsi: round1(current.psi - current.targetPsiAtTime),
    };
  });
  return entries.reverse();
}

/** Rundet auf eine Nachkommastelle, damit 82.5 − 85.1 nicht −2.5999… ergibt. */
function round1(n) {
  return Math.round(n * 10) / 10;
}
