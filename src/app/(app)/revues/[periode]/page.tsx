import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { REVIEWS } from "@/lib/navigation";
import { PERIOD_BY_SLUG } from "@/lib/periods";
import { PeriodReview } from "./period-review";

export function generateStaticParams() {
  return REVIEWS.filter((r) => r.period !== "quotidienne").map((r) => ({ periode: r.period }));
}

function findReview(periode: string) {
  return REVIEWS.find((r) => r.period === periode && r.period !== "quotidienne");
}

export async function generateMetadata({ params }: PageProps<"/revues/[periode]">): Promise<Metadata> {
  return { title: findReview((await params).periode)?.title };
}

async function Content({ slug, searchParams }: { slug: string; searchParams: PageProps<"/revues/[periode]">["searchParams"] }) {
  const review = findReview(slug);
  const period = review ? PERIOD_BY_SLUG[review.period] : undefined;
  if (!review || !period) notFound();
  const previous = (await searchParams).precedente === "1";
  return <PeriodReview period={period} slug={slug} previous={previous} />;
}

export default async function ReviewPage({ params, searchParams }: PageProps<"/revues/[periode]">) {
  const slug = (await params).periode;
  const review = findReview(slug);
  if (!review) notFound();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">{review.title}</h1>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Content slug={slug} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
