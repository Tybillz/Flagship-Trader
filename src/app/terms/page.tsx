import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";

const TOC_ITEMS = [
  { id: "custody", label: "1. Direct-Broker Capital Isolation" },
  { id: "fees", label: "2. Fee Structure & High-Water Mark (HWM) Mechanics" },
  { id: "pauses", label: "3. Voluntary Pauses, Administrative Holds & Safe-Pause Behavior" },
  { id: "acceptance", label: "4. Acceptance & Updates" },
];

export default function TermsPage() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A1633]">
      <PageHeader
        title="Terms of Service"
        description="These terms govern your use of Flagshiptrader's algorithmic copytrading execution, dedicated MT5 terminal hosting, custom software services, and High-Water Mark billing structure."
        meta={
          <p className="font-mono text-xs text-[#B6C3E0]">
            Last updated: December 21, 2026
          </p>
        }
      />

      <Section bordered={false}>
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Contents List */}
          <nav
            aria-label="Table of contents"
            className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start"
          >
            <h2 className="text-sm font-semibold text-[#0A1633]">Contents</h2>
            <ul className="mt-3 space-y-2.5 border-l border-[#DCE3F0] pl-4 text-sm">
              {TOC_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="text-[#475569] transition-colors hover:text-[#1644C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Readable Terms Body */}
          <article className="max-w-2xl space-y-12 text-sm leading-relaxed text-[#475569] lg:col-span-8">
            <section id="custody" className="scroll-mt-24">
              <h2 className="text-xl font-bold text-[#0A1633]">
                1. Direct-Broker Capital Isolation
              </h2>
              <p className="mt-3">
                Flagshiptrader is a non-custodial software and execution-routing
                provider. You never deposit trading capital with Flagshiptrader.
                Your funds remain inside your own brokerage account under your
                direct control at all times.
              </p>
              <p className="mt-3">
                Trading leveraged foreign exchange and metals derivatives
                involves substantial risk of loss. Past performance does not
                guarantee future results.
              </p>
            </section>

            <section
              id="fees"
              className="scroll-mt-24 border-t border-[#DCE3F0] pt-10"
            >
              <h2 className="text-xl font-bold text-[#0A1633]">
                2. Fee Structure &amp; High-Water Mark (HWM) Mechanics
              </h2>

              <div className="mt-5 space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-[#0A1633]">
                    70/30 End-of-Day High-Water Mark Profit Share
                  </h3>
                  <p className="mt-1.5">
                    Clients retain{" "}
                    <span className="font-mono font-semibold text-[#0A1633]">
                      70%
                    </span>{" "}
                    of net realized profits. Flagshiptrader charges a{" "}
                    <span className="font-mono font-semibold text-[#0A1633]">
                      30%
                    </span>{" "}
                    end-of-day performance share calculated strictly on net-new
                    gains above the client&apos;s prior High-Water Mark peak.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#0A1633]">
                    Zero Fee During Drawdown
                  </h3>
                  <p className="mt-1.5">
                    Whenever{" "}
                    <code className="rounded bg-[#F0EAE0] px-1.5 py-0.5 font-mono text-xs text-[#0A1633]">
                      equity &lt;= high_water_mark
                    </code>
                    , no profit-share fee (
                    <span className="font-mono font-semibold text-[#0A1633]">
                      $0
                    </span>
                    ) is accrued or deducted from your profit-share balance or
                    prepaid credit buffer. Full recovery above the prior HWM is
                    required before any new fee accrues.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#0A1633]">
                    VPS Hosting Fee
                  </h3>
                  <p className="mt-1.5">
                    Dedicated MT5 terminal hosting is billed at{" "}
                    <span className="font-mono font-semibold text-[#0A1633]">
                      $8/month
                    </span>{" "}
                    per connected MT5 terminal. This fee is billed separately
                    from the prepaid credit buffer and is non-refundable once
                    the terminal is provisioned and active.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#0A1633]">
                    Prepaid Credit Buffer Requirement
                  </h3>
                  <p className="mt-1.5">
                    Active copytrading subscriptions require a minimum prepaid
                    credit buffer of{" "}
                    <span className="font-mono font-semibold text-[#0A1633]">
                      $10 per $500
                    </span>{" "}
                    of trading account balance tier (for example, $20 for a
                    $1,000 account, $40 for a $2,000 account, $100 for a $5,000
                    account) to settle end-of-day HWM profit-share deductions. Verified Bank
                    Transfer and USDT top-ups are credited in USD once confirmed
                    by Flagshiptrader.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#0A1633]">
                    Profit Share &amp; High-Water Mark Policy
                  </h3>
                  <p className="mt-1.5">
                    Profit share is{" "}
                    <span className="font-mono font-semibold text-[#0A1633]">
                      30%
                    </span>{" "}
                    of net profit from closed copied trades above your strategy&apos;s
                    High-Water Mark. Fees already charged after a new High-Water
                    Mark are not refunded after later losses; instead, future
                    fees pause until cumulative net profit climbs above that
                    High-Water Mark again.
                  </p>
                </div>
              </div>

              <p className="mt-5 text-xs text-[#475569]">
                Review interactive examples and the daily settlement ledger on
                the{" "}
                <Link
                  href="/pricing"
                  className="font-semibold text-[#1644C4] underline underline-offset-4 hover:text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                >
                  Pricing &amp; High-Water Mark
                </Link>{" "}
                page.
              </p>
            </section>

            <section
              id="pauses"
              className="scroll-mt-24 border-t border-[#DCE3F0] pt-10"
            >
              <h2 className="text-xl font-bold text-[#0A1633]">
                3. Voluntary Pauses, Administrative Holds &amp; Safe-Pause
                Behavior
              </h2>

              <p className="mt-3">
                Flagshiptrader distinguishes between{" "}
                <strong className="text-[#0A1633]">
                  voluntary client pauses
                </strong>{" "}
                and{" "}
                <strong className="text-[#0A1633]">
                  administrative or billing holds
                </strong>
                :
              </p>

              <ul className="mt-4 list-disc space-y-3 pl-5">
                <li>
                  <strong className="text-[#0A1633]">
                    Voluntary Client Pause:
                  </strong>{" "}
                  You may pause your subscription at any time from the{" "}
                  <Link
                    href="/member-area"
                    className="font-semibold text-[#1644C4] underline underline-offset-4 hover:text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                  >
                    Member Area
                  </Link>{" "}
                  and self-resume whenever your account meets the required
                  credit buffer and has no active holds.
                </li>
                <li>
                  <strong className="text-[#0A1633]">
                    Billing Holds vs. Administrative Holds:
                  </strong>{" "}
                  Subscriptions paused under{" "}
                  <code className="rounded bg-[#F0EAE0] px-1.5 py-0.5 font-mono text-xs text-[#0A1633]">
                    BILLING_HOLD
                  </code>{" "}
                  or{" "}
                  <code className="rounded bg-[#F0EAE0] px-1.5 py-0.5 font-mono text-xs text-[#0A1633]">
                    BUFFER_DEPLETED
                  </code>{" "}
                  are locked from self-resume and{" "}
                  <strong className="text-[#0A1633]">
                    automatically clear once your verified credit buffer meets
                    the minimum tier requirement
                  </strong>
                  . An explicit{" "}
                  <code className="rounded bg-[#F0EAE0] px-1.5 py-0.5 font-mono text-xs text-[#0A1633]">
                    ADMIN_HOLD
                  </code>{" "}
                  requires manual administrator clearance and{" "}
                  <strong className="text-[#0A1633]">
                    cannot be cleared by payment or buffer top-ups
                  </strong>
                  .
                </li>
                <li>
                  <strong className="text-[#0A1633]">
                    Open Position Sequence Safe-Pause:
                  </strong>{" "}
                  Whether triggered voluntarily or by a hold (including when the
                  prepaid credit buffer reaches $0.00), pausing stops new
                  trading cycles only once any currently active{" "}
                  <strong className="text-[#0A1633]">
                    open position sequence
                  </strong>{" "}
                  closes cleanly. This safe-pause behavior is designed to avoid
                  abruptly abandoning managed positions mid-sequence.
                </li>
              </ul>
            </section>

            <section
              id="acceptance"
              className="scroll-mt-24 border-t border-[#DCE3F0] pt-10"
            >
              <h2 className="text-xl font-bold text-[#0A1633]">
                4. Acceptance &amp; Updates
              </h2>
              <p className="mt-3">
                By connecting an MT5 terminal, subscribing to a copytrading
                system, or purchasing custom automation software, you acknowledge
                and agree to these terms. Flagshiptrader may update these terms
                to reflect operational or billing improvements; continued use of
                the platform constitutes acceptance of the updated terms.
              </p>
            </section>
          </article>
        </div>
      </Section>
    </div>
  );
}
