import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { REVIEWS } from "@/lib/navigation";
import { ComingSoon } from "../../coming-soon";

export function generateStaticParams() {
  return REVIEWS.map((r) => ({ periode: r.period }));
}

function findReview(periode: string) {
  return REVIEWS.find((r) => r.period === periode);
}

export async function generateMetadata({ params }: PageProps<"/revues/[periode]">): Promise<Metadata> {
  return { title: findReview((await params).periode)?.title };
}

export default async function ReviewPage({ params }: PageProps<"/revues/[periode]">) {
  const review = findReview((await params).periode);
  if (!review) notFound();
  const increment = review.period === "quotidienne" ? "G1" : "G3";
  return (
    <ComingSoon
      title={review.title}
      description="Bilan guidé de la période : ce qui a été fait, vos notes par domaine, vos leçons et vos priorités."
      increment={increment}
    />
  );
}
