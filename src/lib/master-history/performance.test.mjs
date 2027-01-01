import assert from "node:assert/strict";

// Quick standalone ledger reconciliation test matching CapitalXtend + HFM MT5 reports.
// Run with: node flagshiptrader/src/lib/master-history/performance.test.mjs

function round2(n) {
  return Math.round(n * 100) / 100;
}

function computeAccount(deals) {
  const sorted = [...deals].sort((a, b) => a.close_time.localeCompare(b.close_time));
  let bal = 0;
  let twr = 1.0;
  let peak = 1.0;
  let maxDd = 0;
  let deposits = 0;
  let withdrawals = 0;
  let netPnl = 0;

  for (const d of sorted) {
    if (d.deal_type === "BALANCE" || d.deal_type === "CREDIT") {
      if (d.net_pnl_usd > 0) deposits += d.net_pnl_usd;
      else withdrawals += Math.abs(d.net_pnl_usd);
      bal = Math.max(0, bal + d.net_pnl_usd);
    } else {
      netPnl += d.net_pnl_usd;
      if (bal > 0) {
        twr *= 1 + d.net_pnl_usd / bal;
        if (twr < 0) twr = 0;
      }
      bal = Math.max(0, bal + d.net_pnl_usd);
      if (twr > peak) peak = twr;
      if (peak > 0) {
        const dd = ((peak - twr) / peak) * 100;
        if (dd > maxDd) maxDd = dd;
      }
    }
  }
  return {
    deposits: round2(deposits),
    withdrawals: round2(withdrawals),
    netPnl: round2(netPnl),
    endingBalance: round2(bal),
    gainPct: round2((twr - 1) * 100),
    twr,
    maxDd: round2(maxDd),
  };
}

// CapitalXtend ledger (summary profit +6.45 including entry commissions/swaps)
const capitalXtend = computeAccount([
  { deal_type: "BALANCE", close_time: "2026-12-07T08:37:49Z", net_pnl_usd: 200.21 },
  { deal_type: "SELL", close_time: "2026-12-07T14:04:24Z", net_pnl_usd: -2.11 },
  { deal_type: "SELL", close_time: "2026-12-07T14:21:05Z", net_pnl_usd: -1.98 },
  { deal_type: "SELL", close_time: "2026-12-07T14:52:11Z", net_pnl_usd: -1.75 },
  { deal_type: "SELL", close_time: "2026-12-07T15:00:17Z", net_pnl_usd: 0.63 },
  { deal_type: "SELL", close_time: "2026-12-07T15:31:35Z", net_pnl_usd: 2.08 },
  { deal_type: "BUY", close_time: "2026-12-08T16:37:01Z", net_pnl_usd: 4.36 },
  { deal_type: "SELL", close_time: "2026-12-08T22:06:07Z", net_pnl_usd: -1.97 },
  { deal_type: "SELL", close_time: "2026-12-08T23:02:37Z", net_pnl_usd: 0.72 },
  { deal_type: "SELL", close_time: "2026-12-09T03:07:56Z", net_pnl_usd: 2.03 },
  { deal_type: "BUY", close_time: "2026-12-09T17:08:17Z", net_pnl_usd: 4.02 },
  { deal_type: "SELL", close_time: "2026-12-10T19:28:59Z", net_pnl_usd: 1.08 },
  { deal_type: "IN", close_time: "2026-12-10T19:29:00Z", net_pnl_usd: -0.66 }, // entry commissions/swaps
  { deal_type: "BALANCE", close_time: "2026-12-14T15:51:05Z", net_pnl_usd: -206.66 },
  { deal_type: "BALANCE", close_time: "2026-12-30T13:16:09Z", net_pnl_usd: 199.26 },
]);

// HFM ledger (summary profit -1.01; includes +9.39 of earlier trades scrolled above the screenshot)
const hfm = computeAccount([
  { deal_type: "BALANCE", close_time: "2026-12-14T16:34:49Z", net_pnl_usd: 210.22 },
  { deal_type: "BUY", close_time: "2026-12-17T00:00:00Z", net_pnl_usd: 9.39 },
  { deal_type: "SELL", close_time: "2026-12-18T11:02:02Z", net_pnl_usd: 2.36 },
  { deal_type: "SELL", close_time: "2026-12-21T15:45:45Z", net_pnl_usd: 0.55 },
  { deal_type: "SELL", close_time: "2026-12-21T15:52:20Z", net_pnl_usd: 0.87 },
  { deal_type: "SELL", close_time: "2026-12-21T15:52:20Z", net_pnl_usd: 0.87 },
  { deal_type: "SELL", close_time: "2026-12-21T16:31:34Z", net_pnl_usd: 1.02 },
  { deal_type: "SELL", close_time: "2026-12-21T16:31:34Z", net_pnl_usd: 1.28 },
  { deal_type: "SELL", close_time: "2026-12-21T16:31:34Z", net_pnl_usd: -0.20 },
  { deal_type: "SELL", close_time: "2026-12-21T16:31:34Z", net_pnl_usd: -0.20 },
  { deal_type: "SELL", close_time: "2026-12-21T16:31:34Z", net_pnl_usd: -0.20 },
  { deal_type: "SELL", close_time: "2026-12-21T22:10:07Z", net_pnl_usd: 0.71 },
  { deal_type: "BUY", close_time: "2026-12-23T10:59:46Z", net_pnl_usd: -2.23 },
  { deal_type: "BUY", close_time: "2026-12-23T11:01:15Z", net_pnl_usd: 2.12 },
  { deal_type: "SELL", close_time: "2026-12-23T15:45:23Z", net_pnl_usd: -2.00 },
  { deal_type: "SELL", close_time: "2026-12-23T17:18:02Z", net_pnl_usd: 0.51 },
  { deal_type: "SELL", close_time: "2026-12-23T17:18:34Z", net_pnl_usd: -2.77 },
  { deal_type: "SELL", close_time: "2026-12-23T17:18:34Z", net_pnl_usd: -3.26 },
  { deal_type: "SELL", close_time: "2026-12-23T17:18:34Z", net_pnl_usd: -3.44 },
  { deal_type: "SELL", close_time: "2026-12-23T17:18:35Z", net_pnl_usd: -4.00 },
  { deal_type: "BUY", close_time: "2026-12-23T19:48:20Z", net_pnl_usd: -2.39 },
  { deal_type: "BALANCE", close_time: "2026-12-30T11:48:21Z", net_pnl_usd: -209.21 },
  { deal_type: "BALANCE", close_time: "2026-12-30T13:27:13Z", net_pnl_usd: 0.21 },
]);

const linkedGainPct = round2((capitalXtend.twr * hfm.twr - 1) * 100);
const combinedMaxDd = round2(Math.max(capitalXtend.maxDd, hfm.maxDd));
const combinedNetPnl = round2(capitalXtend.netPnl + hfm.netPnl);
const combinedDeposits = round2(capitalXtend.deposits + hfm.deposits);
const combinedWithdrawals = round2(capitalXtend.withdrawals + hfm.withdrawals);

assert.equal(capitalXtend.netPnl, 6.45);
assert.equal(capitalXtend.endingBalance, 199.26);
assert.equal(hfm.netPnl, -1.01);
assert.equal(hfm.endingBalance, 0.21);
assert.equal(combinedNetPnl, 5.44);
assert.equal(combinedDeposits, 609.90);
assert.equal(combinedWithdrawals, 415.87);
assert.equal(linkedGainPct, 2.73);

console.log("PASS:", {
  capitalXtend,
  hfm,
  linkedGainPct,
  combinedMaxDd,
  combinedNetPnl,
  combinedDeposits,
  combinedWithdrawals,
});

// USC (cent) account test with withdrawal and redeposit
const uscAccount = computeAccount([
  { deal_type: "BALANCE", close_time: "2026-12-01T00:00:00Z", net_pnl_usd: 50000 },
  { deal_type: "BUY", close_time: "2026-12-02T10:00:00Z", net_pnl_usd: 1500 },    // +3.00%
  { deal_type: "BALANCE", close_time: "2026-12-03T00:00:00Z", net_pnl_usd: -40000 }, // withdrawal (0% P&L)
  { deal_type: "BUY", close_time: "2026-12-04T10:00:00Z", net_pnl_usd: -575 },     // -5.00% of 11500
  { deal_type: "BALANCE", close_time: "2026-12-05T00:00:00Z", net_pnl_usd: 40000 },  // redeposit (0% P&L)
]);
assert.equal(uscAccount.deposits, 90000);
assert.equal(uscAccount.withdrawals, 40000);
assert.equal(uscAccount.netPnl, 925);
assert.equal(uscAccount.endingBalance, 50925);
assert.equal(uscAccount.gainPct, -2.15); // (1.03 * 0.95 - 1) * 100 = -2.15%
assert.equal(uscAccount.maxDd, 5.0);
console.log("PASS USC:", uscAccount);
