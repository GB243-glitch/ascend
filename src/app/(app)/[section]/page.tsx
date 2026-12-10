import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SECTIONS, findSection } from "@/lib/sections";
import { ComingSoon } from "../coming-soon";

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ section: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const section = findSection((await params).section);
  return { title: section?.title };
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const section = findSection((await params).section);
  if (!section) notFound();
  return <ComingSoon title={section.title} description={section.description} increment={section.increment} />;
}
