import { notFound } from "next/navigation";
import { STRATEGIES } from "@/lib/data";
import StrategyDetailClient from "@/components/StrategyDetailClient";

export function generateStaticParams() {
  return STRATEGIES.map((strategy) => ({ slug: strategy.slug }));
}

export default async function StrategyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const strategy = STRATEGIES.find((s) => s.slug === slug);

  if (!strategy) {
    notFound();
  }

  return <StrategyDetailClient strategy={strategy} />;
}
