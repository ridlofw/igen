"use client";

import type { PosterTemplate } from "@/lib/poster";
import { PosterProduct } from "./PosterProduct";
import { PosterPromo } from "./PosterPromo";
import { PosterQuote } from "./PosterQuote";
import type { PosterProps } from "./shared";

export function PosterView({ template, ...props }: PosterProps & { template: PosterTemplate }) {
  if (template === "promo") return <PosterPromo {...props} />;
  if (template === "quote") return <PosterQuote {...props} />;
  return <PosterProduct {...props} />;
}
