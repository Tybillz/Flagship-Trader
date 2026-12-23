import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";

const TIMELINE_STEPS = [
  {
    number: "01",
    title: "Direct-Broker Capital Isolation",
    body: "You never deposit funds with Flagshiptrader. Your capital remains inside your own regulated brokerage account with full withdrawal control at all times.",
  },
  {
    number: "02",
    title: "Select a Strategy & Connect Your Terminal",
    body: "Sign in to the Member Area, choose a strategy from Systems, and submit your MT4/MT5 platform, broker server, account number, and risk multiplier.",
  },
  {
    number: "03",
    title: "Real-Time Trade Mirroring",
    body: "Approved strategies execute orders proportionally to your account equity with automated lot-size scaling and drawdown circuit breakers.",
  },
];

const PAUSE_RULES = [
  {
    title: "Voluntary pause & resume",
    body: "You may pause your subscription at any time from the Member Area and self-resume whenever your account meets the required credit buffer and has no active holds.",
  },
  {
    title: "Billing holds & buffer depletion",
    body: "Subscriptions paused under BILLING_HOLD or BUFFER_DEPLETED are locked from self-resume and automatically clear once your verified credit buffer meets the minimum tier requirement.",
  },
  {
    title: "Administrative holds",
    body: "An explicit ADMIN_HOLD requires manual administrator clearance and cannot be cleared by payment or buffer top-ups.",
  },
  {
    title: "Safe-pause behavior",
    body: "Whether triggered voluntarily or by a hold, pausing stops new trading cycles only once any currently active open position sequence closes cleanly.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A1633]">
      <PageHeader
        title="How Flagshiptrader works"
        description="From connecting your brokerage account to mirroring trades, pausing safely, and resuming when you are ready."
        actions={
          <ButtonLink href="/systems" variant="gold">
            Browse systems
          </ButtonLink>
        }
      />

      <Section>
        <h2 className="text-2xl font-bold tracking-tight text-[#0A1633] sm:text-3xl">
          From signup to copying
        </h2>
        <ol className="mt-8 border-l-2 border-[#1F5BFF] pl-6 sm:pl-8">
          {TIMELINE_STEPS.map((step, idx) => (
            <li
              key={step.number}
              className={`relative ${
                idx !== TIMELINE_STEPS.length - 1 ? "pb-10" : ""
              }`}
            >
              <span
                className="absolute -left-[33px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#1F5BFF] bg-[#FFFFFF] sm:-left-[41px]"
                aria-hidden="true"
              />
              <p className="font-mono text-xs font-semibold text-[#1644C4]">
                Step {step.number}
              </p>
              <h3 className="mt-1 text-xl font-bold text-[#0A1633]">
                {step.title}
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <h2 className="text-2xl font-bold tracking-tight text-[#0A1633] sm:text-3xl">
          What triggers a pause and how to resume
        </h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 border-t border-[#DCE3F0] pt-8 sm:grid-cols-2">
          {PAUSE_RULES.map((rule) => (
            <div key={rule.title}>
              <h3 className="text-lg font-bold text-[#0A1633]">{rule.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                {rule.body}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section bordered={false}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-[#1F5BFF] pl-6">
          <div>
            <h2 className="text-xl font-bold text-[#0A1633]">
              See the fee schedule and High-Water Mark examples
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              All VPS hosting fees, profit-share rules, calculator, and daily
              settlement ledger live on the Pricing page.
            </p>
          </div>
          <ButtonLink href="/pricing" variant="gold">
            View pricing
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </Section>
    </div>
  );
}
