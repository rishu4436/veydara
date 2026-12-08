/** Single collateral, USD-equivalent debt held constant. No transaction or wallet state. */
export function stressPosition(amount: number, debt: number, oraclePrice: number, factorBps: number, dropPct: number) {
  if (![amount, debt, oraclePrice, factorBps, dropPct].every(Number.isFinite) ||
      amount <= 0 || amount > 1e9 || debt <= 0 || debt > 1e12 ||
      oraclePrice <= 0 || oraclePrice > 1e12 || !Number.isSafeInteger(factorBps) || factorBps <= 0 || factorBps > 10_000 ||
      dropPct < 0 || dropPct > 100) return null;
  const weightedUnits = amount * (factorBps / 10_000);
  const boundary = debt / weightedUnits;
  const stressed = oraclePrice * (1 - dropPct / 100);
  const hf = stressed / boundary;
  const startHf = oraclePrice / boundary;
  const roomPct = (1 - boundary / oraclePrice) * 100;
  if (weightedUnits <= 0 || boundary <= 0 || startHf <= 0 ||
      ![boundary, stressed, hf, startHf, roomPct].every(Number.isFinite)) return null;
  const state = Math.abs(hf - 1) <= 4 * Number.EPSILON ? "boundary" : hf < 1 ? "below" : "above";
  return { boundary, stressed, hf, startHf, state, roomPct };
}

/** Convert the raw pinned spoke oracle value, not the token quantity or DEX quote. */
export function decodeStressOraclePrice(raw: string, decimals: number): number | null {
  if (!/^[0-9]{1,78}$/.test(raw) || !Number.isSafeInteger(decimals) || decimals < 0 || decimals > 77) return null;
  const price = Number(raw) / 10 ** decimals;
  return Number.isFinite(price) && price > 0 && price <= 1e12 ? price : null;
}
