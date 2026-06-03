// Scene 0 — opening. Faded Africa basemap behind a single-sentence hook
// that frames the "lost decade" finding.

import {
  africaProjection, clearGroups, clearNarration, drawBasemap,
  hideCallout, setSection, showModeSwitch,
} from "../helpers.js";
import { WIDTH, HEIGHT, SDG_NMR_TARGET } from "../main.js";

export default async function lostDecadeIntro({ state, groups, signal }) {
  clearGroups(groups, ["map"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  // Two key bookends of the story.
  const ranked = state.countries.slice().sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020);
  const worst = ranked[0];                         // Malawi
  const best  = ranked[ranked.length - 1];         // Mali (lowest rate)
  const ratio = (worst.ptb_rate_2020 / best.ptb_rate_2020).toFixed(1);

  const total = state.countries.length;
  const flat = state.countries.filter((c) => c.ptb_direction === "flat").length;
  const totalBirths2020 = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const totalBirths2010 = d3.sum(state.countries, (c) => c.ptb_count_2010);
  const extra = totalBirths2020 - totalBirths2010;

  setSection({
    hero: `A baby born in <span style="color:#bc4749;">${worst.name}</span> is <strong>${ratio}× more likely</strong> to arrive too early than one born in <span style="color:#005CB9;">${best.name}</span>.`,
    title: "Africa's lost decade on preterm births",
    body: `
      Between <strong>2010</strong> and <strong>2020</strong>, not a single one
      of Africa's <strong>${total}</strong> countries measurably reduced its
      preterm birth rate. <strong>${flat}</strong> stayed flat; the rest
      worsened.
      <br/><br/>
      Yet the number of African babies born too early <em>grew</em> by
      <strong>${d3.format(",")(Math.round(extra / 1000) * 1000)}</strong> per year —
      from <strong>${(totalBirths2010 / 1e6).toFixed(2)}M</strong> to
      <strong>${(totalBirths2020 / 1e6).toFixed(2)}M</strong>. Same rate, bigger
      denominator, more loss.
      <br/><br/>
      Neonatal mortality fell faster — but only a handful of countries meet the
      <strong>SDG 3.2 target</strong> (≤${SDG_NMR_TARGET} neonatal deaths per
      1,000 livebirths).
      <br/><br/>
      <em style="color:#888;">Click <strong>Continue</strong> to see the map, or
      jump to ranking, trends, the paradox, or the gap using the dots below.</em>
    `,
  });

  if (signal.aborted) return;

  const projection = africaProjection(state.basemap, WIDTH, HEIGHT);
  drawBasemap(groups.map, state.basemap, projection, {
    fill: "#f0eee8", stroke: "#d8d4c8", opacity: 0.55, fadeMs: 1200,
  });
}
