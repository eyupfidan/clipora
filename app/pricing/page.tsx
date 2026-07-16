import type { Metadata } from "next";
import { PricingPage } from "@/components/public/PricingPage";
import { JsonLd } from "@/components/seo/JsonLd";
import { createPublicPageMetadata } from "@/lib/seo/site";
import { getPricingStructuredData } from "@/lib/seo/structured-data";

export const metadata: Metadata = createPublicPageMetadata({
  title: "Clipora Pricing – Free self-hosting or €2.99 managed",
  description: "Self-host the complete Clipora note app for free, or choose managed hosting for €2.99 per month. No feature paywalls.",
  path: "/pricing",
  keywords: ["Clipora pricing", "free self-hosted notes", "managed notes hosting", "Docker note app pricing"]
});

export default function Pricing() {
  return <><JsonLd data={getPricingStructuredData()} /><PricingPage /></>;
}
