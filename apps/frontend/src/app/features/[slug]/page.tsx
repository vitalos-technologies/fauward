import type { Metadata } from "next";
import { notFound } from "next/navigation";

import CTABanner from "@/components/marketing/CTABanner";
import StructuredData from "@/components/seo/StructuredData";
import { MARKETING_FEATURES } from "@/lib/marketing-data";
import { buildBreadcrumbSchema, buildMetadata } from "@/lib/seo";

import FeatureDetailContent from "./FeatureDetailContent";

type FeaturePageProps = {
  params: Promise<{ slug: string }>;
};

function getFeature(slug: string) {
  return MARKETING_FEATURES.find((feature) => feature.slug === slug);
}

export function generateStaticParams() {
  return MARKETING_FEATURES.map((feature) => ({ slug: feature.slug }));
}

export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
  const { slug } = await params;
  const feature = getFeature(slug);
  if (!feature) {
    return buildMetadata({
      title: "Feature not found",
      description: "This Fauward feature page is unavailable.",
      path: `/features/${slug}`,
    });
  }

  return buildMetadata({
    title: `${feature.title} for logistics operations`,
    description: feature.pageDescription,
    path: `/features/${feature.slug}`,
  });
}

export default async function FeatureDetailPage({ params }: FeaturePageProps) {
  const { slug } = await params;
  const feature = getFeature(slug);

  if (!feature) {
    notFound();
  }

  return (
    <>
      <StructuredData
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Features", path: "/features" },
          { name: feature.title, path: `/features/${feature.slug}` },
        ])}
      />

      <FeatureDetailContent feature={feature} />

      <CTABanner />
    </>
  );
}
