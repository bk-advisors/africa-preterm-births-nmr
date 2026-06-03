// Scene 7 : closing narration over a faded Africa map.

import {
  africaProjection, clearGroups, clearNarration, drawBasemap,
  hideCallout, setSection, showModeSwitch,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE, SDG_NMR_TARGET } from "../main.js";

export default async function finalText({ state, groups, signal }) {
  clearGroups(groups, ["map"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const totalBirths2020 = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const totalBirths2010 = d3.sum(state.countries, (c) => c.ptb_count_2010);
  const extraPerYear = totalBirths2020 - totalBirths2010;

  setSection({
    hero: `Five things to carry forward.`,
    title: "Africa's lost decade on preterm births",
    body: `
      <ol style="padding-left: 18px; margin: 0 0 12px;">
        <li style="margin-bottom:6px;"><strong>A decade of attention did not change the rate.</strong>
          Across all <strong>54</strong> African countries, none meaningfully
          reduced its preterm birth rate between 2010 and 2020.</li>
        <li style="margin-bottom:6px;"><strong>The burden grew anyway.</strong>
          About <span style="color:#bc4749;">${d3.format(",")(Math.round(extraPerYear / 1000) * 1000)}</span>
          additional preterm babies a year, the arithmetic result of a larger
          birth cohort and an unchanged rate.</li>
        <li style="margin-bottom:6px;"><strong>Care after birth has improved.</strong>
          49 of 54 countries reduced their neonatal mortality rate. Babies who
          arrive early are now more likely to survive than they were a decade
          ago.</li>
        <li style="margin-bottom:6px;"><strong>Prevention has not.</strong>
          The upstream drivers (gaps in antenatal care, infection burden,
          maternal undernutrition) have not been addressed at scale.</li>
        <li style="margin-bottom:6px;"><strong>The data itself is part of the gap.</strong>
          Zero of 33 highest-quality data sources in the Lancet paper came
          from Sub-Saharan Africa. Better routine data is a precondition for
          the action and accountability everything else on this list depends on.</li>
      </ol>
      <br/>
      <em style="color:#888;">Source: Ohuma et al., <strong>The Lancet</strong> 2023; UN IGME
      neonatal mortality estimates via WHO GHO (WHOSIS_000003).</em>
    `,
  });

  if (signal.aborted) return;

  const projection = africaProjection(state.basemap, WIDTH, HEIGHT);
  drawBasemap(groups.map, state.basemap, projection, {
    fill: "#f0eee8", stroke: "#d8d4c8", opacity: 0.55, fadeMs: 1200,
  });

  // Closing quote : verbatim from Ohuma et al., The Lancet 2023.
  // Same styling + animation pattern as the opening quote so the open and
  // close book-end each other typographically.
  // IMPORTANT: clearGroups schedules a 250ms fade-out + child removal on the
  // overlay group; interrupt first so the scheduled removal never fires.
  groups.overlay.interrupt();
  groups.overlay.style("opacity", 1).selectAll("*").remove();

  const lines = [
    "“Countries need to prioritise programmatic investments",
    "to prevent preterm birth and to ensure evidence-based",
    "quality care when preterm birth occurs.”",
  ];
  const lineH = 32;
  const startY = HEIGHT / 2 - lineH;

  lines.forEach((text, i) => {
    groups.overlay.append("text")
      .attr("x", WIDTH / 2).attr("y", startY + i * lineH)
      .attr("text-anchor", "middle")
      .style("font", "300 24px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
      .text(text)
      .style("opacity", 0)
      .transition().delay(500 + i * 500).duration(800).style("opacity", 0.92);
  });

  groups.overlay.append("text")
    .attr("x", WIDTH / 2).attr("y", startY + lines.length * lineH + 18)
    .attr("text-anchor", "middle")
    .style("font", "italic 13px 'Open Sans',system-ui,sans-serif").style("fill", "#606060")
    .text("Ohuma et al., The Lancet 2023")
    .style("opacity", 0)
    .transition().delay(500 + lines.length * 500).duration(800).style("opacity", 0.85);
}
