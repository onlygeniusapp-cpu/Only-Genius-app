/** Budget ledger uses integer micro-units to avoid floating-point accounting drift. */
export interface BudgetLedger { limitMicros: number; reservedMicros: number; spentMicros: number }
const micros = (amount: number) => Math.max(0, Math.ceil(amount * 1_000_000));
export function createBudgetLedger(limit: number): BudgetLedger {
  return { limitMicros: micros(limit), reservedMicros: 0, spentMicros: 0 };
}
export function reserveBudget(ledger: BudgetLedger, estimate: number): BudgetLedger | null {
  const amount = micros(estimate);
  if (ledger.spentMicros + ledger.reservedMicros + amount > ledger.limitMicros) return null;
  return { ...ledger, reservedMicros: ledger.reservedMicros + amount };
}
export function settleBudget(ledger: BudgetLedger, estimate: number, actual: number): BudgetLedger {
  const reserved = micros(estimate);
  const spent = micros(actual);
  return { ...ledger, reservedMicros: Math.max(0, ledger.reservedMicros - reserved), spentMicros: ledger.spentMicros + spent };
}
