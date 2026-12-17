import type { Locale } from "../../lib/content";
import englishMap from "../../lib/research-map/en.json";
import chineseMap from "../../lib/research-map/chn.json";
import { ResearchMapCanvas } from "./ResearchMapCanvas";
import "../../lib/research-map/map.css";

export function ResearchMap({ locale = "en" }: { locale?: Locale }) {
  return (
    <section className="research-map" aria-labelledby="research-map-title">
      <h2 id="research-map-title">{locale === "chn" ? "研究图谱" : "Research map"}</h2>
      <ResearchMapCanvas locale={locale} data={locale === "chn" ? chineseMap : englishMap} />
      <p className="research-map-credit" lang="en">
        {"Credit: Xu, Yiqing. 2026. "}
        <cite><a href="https://github.com/xuyiqing/research-map">Research Map</a></cite>
        . Computer software. GitHub.
      </p>
    </section>
  );
}
