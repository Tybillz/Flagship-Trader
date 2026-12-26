import CopytradingBillingCards from "@/components/CopytradingBillingCards";
import HighWaterMarkBreakdown from "@/components/HighWaterMarkBreakdown";
import HighWaterMarkCalculator from "@/components/HighWaterMarkCalculator";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { DataTable } from "@/components/ui/Table";
import { ButtonLink } from "@/components/ui/Button";

const FEE_ROWS = [
  {
    item: "VPS hosting fee",
    amount: "$8 / month",
    detail:
      "Flat monthly fee per connected MT5 terminal. No separate 30-day platform access fee. Non-refundable once provisioned and active.",
  },
  {
    item: "Performance fee (High-Water Mark)",
    amount: "30% EOD",
    detail:
      "Clients retain 70% of net realized profits. The 30% fee is settled daily at end-of-day strictly on net-new gains above the prior High-Water Mark.",
  },
  {
    item: "Drawdown & recovery fee",
    amount: "$0.00",
    detail:
      "Whenever equity is at or below the High-Water Mark, no profit-share fee accrues or is deducted.",
  },
  {
    item: "Prepaid credit buffer",
    amount: "$10 per $500",
    detail:
      "Minimum prepaid buffer per $500 of trading account balance tier (e.g. $20 for $1,000, $40 for $2,000, $100 for $5,000). Reaching $0.00 pauses new cycles once any open sequence closes.",
  },
  {
    item: "Management & volume fees",
    amount: "0%",
    detail:
      "Your trading capital stays inside your own regulated brokerage account with zero withdrawal or transfer permissions.",
  },
];

export default function PricingPage() {
  return (
    <div id="pricing" className="bg-[#FFFFFF] text-[#0A1633]">
      <PageHeader
        title="Pricing & High-Water Mark"
        description="A flat VPS hosting fee paired with a 70/30 end-of-day High-Water Mark profit share. You pay performance fees only when your account crosses above its previous peak."
        actions={
          <ButtonLink href="/systems" variant="gold">
            Browse systems
          </ButtonLink>
        }
      />

      <Section>
        <h2 className="text-2xl font-bold tracking-tight text-[#0A1633] sm:text-3xl">
          Fee schedule
        </h2>
        <div className="mt-6 divide-y divide-[#DCE3F0] border-y border-[#DCE3F0] md:hidden">
          {FEE_ROWS.map((row) => (
            <div key={row.item} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-[#0A1633]">{row.item}</p>
                <p className="font-mono text-sm font-bold text-[#1644C4]">
                  {row.amount}
                </p>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                {row.detail}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 hidden md:block">
          <DataTable minWidth="600px">
            <thead>
              <tr className="border-b-2 border-[#0A1633]">
                <th className="w-1/3 py-4 pr-6 font-semibold text-[#0A1633]">
                  Fee item
                </th>
                <th className="w-1/5 py-4 pr-6 font-semibold text-[#0A1633]">
                  Amount
                </th>
                <th className="py-4 font-semibold text-[#0A1633]">
                  How it applies
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3F0]">
              {FEE_ROWS.map((row) => (
                <tr key={row.item} className="align-top">
                  <td className="py-4 pr-6 font-semibold text-[#0A1633]">
                    {row.item}
                  </td>
                  <td className="py-4 pr-6 font-mono font-bold text-[#1644C4]">
                    {row.amount}
                  </td>
                  <td className="py-4 text-sm leading-relaxed text-[#475569]">
                    {row.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      </Section>

      <Section>
        <CopytradingBillingCards />
      </Section>

      <Section>
        <HighWaterMarkCalculator />
      </Section>

      <Section bordered={false}>
        <HighWaterMarkBreakdown />
      </Section>
    </div>
  );
}
