import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SECTIONS, findSection } from "@/lib/sections";
import { Suspense } from "react";
import { DOMAINS } from "@/lib/navigation";
import { ComingSoon } from "../coming-soon";
import { DomainPage } from "./domain-page";

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ section: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const section = findSection((await params).section);
  return { title: section?.title };
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const slug = (await params).section;
  const domain = DOMAINS.find((d) => d.href === `/${slug}`);
  if (domain) {
    return (
      <Suspense fallback={<div className="h-[600px]" aria-busy="true" />}>
        <DomainPage domain={domain} />
      </Suspense>
    );
  }
  const section = findSection(slug);
  if (!section) notFound();
  return <ComingSoon title={section.title} description={section.description} increment={section.increment} />;
}
