"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "../../lib/content";
import type englishMap from "../../lib/research-map/en.json";
import { mountResearchMap } from "../../lib/research-map/map";

const imageBase = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/research-map/`;

export function ResearchMapCanvas({ locale, data }: { locale: Locale; data: typeof englishMap }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (container.current) return mountResearchMap(container.current, data, locale, imageBase);
  }, [data, locale]);

  return <div className="rmap" ref={container} />;
}
