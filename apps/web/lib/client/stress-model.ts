/** Single collateral, USD-equivalent debt held constant. No transaction or wallet state. */
export function stressPosition(amount: number, debt: number, oraclePrice: number, factorBps: number, dropPct: number) {
  if (![amount, debt, oraclePrice, factorBps, dropPct].every(Number.isFinite) ||
      amount <= 0 || amount > 1e9 || debt <= 0 || debt > 1e12 ||
      oraclePrice <= 0 || oraclePrice > 1e12 || factorBps <= 0 || factorBps > 10_000 ||
      dropPct < 0 || dropPct > 100) return null;
  const weightedUnits = amount * factorBps / 10_000;
  const boundary = debt / weightedUnits;
  const stressed = oraclePrice * (1 - dropPct / 100);
  const hf = stressed / boundary;
  const state = Math.abs(hf - 1) < 1e-10 ? "boundary" : hf < 1 ? "below" : "above";
  return { boundary, stressed, hf, startHf: oraclePrice / boundary, state, roomPct: (1 - boundary / oraclePrice) * 100 };
}
