// Scene 0 : opening. Faded Africa basemap behind a single-sentence hook
// that frames the "lost decade" finding.

import {
  africaProjection, clearGroups, clearNarration, drawBasemap,
  hideCallout, setSection, showModeSwitch,
} from "../helpers.js";
import { WIDTH, HEIGHT, SDG_NMR_TARGET, HIC_REFERENCE_RATE } from "../main.js";

export default async function lostDecadeIntro({ state, groups, signal }) {
  clearGroups(groups, ["map"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  // Anchor the hook to the same high-income reference line shown on every
  // downstream scene, not to a within-Africa min/max (which would compare
  // two struggling low-income countries and bury the global-inequality story).
  const ranked = state.countries.slice().sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020);
  const worst = ranked[0];                         // Malawi (highest African rate)
  const worstOneIn = Math.round(100 / worst.ptb_rate_2020);
  const hicOneIn   = Math.round(100 / HIC_REFERENCE_RATE);

  const total = state.countries.length;
  const flat = state.countries.filter((c) => c.ptb_direction === "flat").length;
  const totalBirths2020 = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const totalBirths2010 = d3.sum(state.countries, (c) => c.ptb_count_2010);
  const extra = totalBirths2020 - totalBirths2010;

  setSection({
    hero: `In <span style="color:#bc4749;">${worst.name}</span>, roughly <strong>1 in ${worstOneIn}</strong> babies arrives before week 37. In a high-income country, it's closer to <strong>1 in ${hicOneIn}</strong>.`,
    title: "Africa's lost decade on preterm births",
    body: `
      Between 2010 and 2020, none of Africa's <strong>${total}</strong>
      countries measurably reduced its preterm birth rate.
      <strong>${flat}</strong> stayed flat and the rest worsened.
      <br/><br/>
      Even so, the number of African babies born too early grew by about
      <strong>${d3.format(",")(Math.round(extra / 1000) * 1000)}</strong> a
      year (from <strong>${(totalBirths2010 / 1e6).toFixed(2)}M</strong> to
      <strong>${(totalBirths2020 / 1e6).toFixed(2)}M</strong>). The rate held
      steady; the birth cohort got bigger.
      <br/><br/>
      Neonatal mortality has fallen further than the preterm rate, though
      only a handful of countries currently meet the
      <strong>SDG 3.2 target</strong> of ${SDG_NMR_TARGET} or fewer neonatal
      deaths per 1,000 livebirths.
      <br/><br/>
      <em style="color:#888;">Click <strong>Continue</strong> to see the map,
      or use the dots below to jump straight to ranking, trends, the paradox,
      or the gap.</em>
    `,
  });

  if (signal.aborted) return;

  const projection = africaProjection(state.basemap, WIDTH, HEIGHT);
  drawBasemap(groups.map, state.basemap, projection, {
    fill: "#f0eee8", stroke: "#d8d4c8", opacity: 0.55, fadeMs: 1200,
  });

  // Centered opening quote over the faded map. Verbatim from Ohuma et al.,
  // Lancet 2023 : the paper this entire viz is built on. Pairs with the
  // closing "kitchen" line, both pointing at the same idea: outcome is
  // decided by setting, not by gestational age.
  // NOTE: we MUST interrupt overlay first because clearGroups schedules a
  // 250ms fade-out + child removal that would otherwise rip these out.
  groups.overlay.interrupt();
  groups.overlay.style("opacity", 1).selectAll("*").remove();

  const lines = [
    "“Neonates born at 26 weeks of gestation in resource-rich settings",
    "are more likely to survive than those born in contexts",
    "with poor access to care regardless of gestational age.”",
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

  // Attribution
  groups.overlay.append("text")
    .attr("x", WIDTH / 2).attr("y", startY + lines.length * lineH + 18)
    .attr("text-anchor", "middle")
    .style("font", "italic 13px 'Open Sans',system-ui,sans-serif").style("fill", "#606060")
    .text("Ohuma et al., The Lancet 2023")
    .style("opacity", 0)
    .transition().delay(500 + lines.length * 500).duration(800).style("opacity", 0.85);
}
