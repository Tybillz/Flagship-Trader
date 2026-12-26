/**
 * Shared client wallet minimum rule:
 * $10 per $500 of account balance, rounded up, at least $10.
 * For a client with multiple non-disconnected strategies, use the highest
 * minimum across those strategies.
 *
 * When a new account's balance is not yet known (null/undefined/<= 0),
 * it defaults to $500 -> $10 minimum until the reporter updates it.
 */
export const WALLET_MIN_STEP_USD = 10;
export const WALLET_MIN_TIER_USD = 500;
export const MIN_TOPUP_PAYMENT_USD = 20;

export function minBufferForBalance(accountBalanceUsd?: number | null): number {
  const balance =
    typeof accountBalanceUsd === "number" &&
    Number.isFinite(accountBalanceUsd) &&
    accountBalanceUsd > 0
      ? accountBalanceUsd
      : WALLET_MIN_TIER_USD;
  return Math.max(
    WALLET_MIN_STEP_USD,
    Math.ceil(balance / WALLET_MIN_TIER_USD) * WALLET_MIN_STEP_USD
  );
}

export function clientMinWalletUsd(
  subscriptions: Array<{
    status?: string | null;
    account_balance_usd?: number | null;
  }>
): number {
  let maxMin = WALLET_MIN_STEP_USD;
  for (const sub of subscriptions) {
    if (String(sub.status ?? "").toUpperCase() === "DISCONNECTED") continue;
    const m = minBufferForBalance(sub.account_balance_usd);
    if (m > maxMin) maxMin = m;
  }
  return maxMin;
}

export function activationShortfallMessage(params: {
  balanceUsd: number;
  owedFeesUsd: number;
  minRequiredUsd: number;
}): { blocked: boolean; neededUsd: number; message: string | null } {
  const balance = Number(params.balanceUsd ?? 0);
  const owed = Number(params.owedFeesUsd ?? 0);
  const minRequired = Number(params.minRequiredUsd ?? WALLET_MIN_STEP_USD);

  if (owed > 0 || balance < minRequired) {
    const needed = Math.max(0, Math.round((minRequired - balance + owed) * 100) / 100);
    const reason =
      owed > 0
        ? `Owed fees of $${owed.toFixed(2)} must be cleared and the shared wallet must be at least $${minRequired.toFixed(2)} (current balance $${balance.toFixed(2)}). Top up at least $${needed.toFixed(2)} to start or resume copying.`
        : `Shared wallet balance ($${balance.toFixed(2)}) is below the $${minRequired.toFixed(2)} minimum ($10 per $500 of account balance). Top up at least $${needed.toFixed(2)} to start or resume copying.`;
    return { blocked: true, neededUsd: needed, message: reason };
  }

  return { blocked: false, neededUsd: 0, message: null };
}
