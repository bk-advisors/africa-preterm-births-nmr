// Scene 7 — closing narration over a faded Africa map.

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
        <li style="margin-bottom:6px;"><strong>A decade of attention produced no measurable change.</strong> Across all
          <strong>54</strong> African countries, none reduced preterm birth rates between 2010 and 2020.</li>
        <li style="margin-bottom:6px;"><strong>The burden grew anyway.</strong>
          <span style="color:#bc4749;">+${d3.format(",")(Math.round(extraPerYear / 1000) * 1000)}</span>
          additional preterm babies per year, driven by fertility, not policy failure alone.</li>
        <li style="margin-bottom:6px;"><strong>NMR is winning the treatment battle.</strong>
          49 of 54 countries improved on neonatal mortality — care for babies who arrive early is getting better.</li>
        <li style="margin-bottom:6px;"><strong>Prevention is losing.</strong>
          Same antenatal care gaps, same infection burden, same maternal undernutrition.
          The upstream causes haven't been touched at scale.</li>
        <li style="margin-bottom:6px;"><strong>What the data can't see yet.</strong>
          Zero of 33 highest-quality data sources in the Lancet paper came from Sub-Saharan Africa.
          Fix the counting, and you can fix the rest.</li>
      </ol>
      <br/>
      <em style="color:#888;">Source: Ohuma et al., <strong>The Lancet</strong> 2023; UN IGME
      neonatal mortality estimates via WHO GHO (WHOSIS_000003).
      <br/><br/>
      A plain-English explainer of the paper is available in
      <a href="narrative/preterm-births-explainer.docx" style="color:#005CB9;">narrative/</a>.</em>
    `,
  });

  if (signal.aborted) return;

  const projection = africaProjection(state.basemap, WIDTH, HEIGHT);
  drawBasemap(groups.map, state.basemap, projection, {
    fill: "#f0eee8", stroke: "#d8d4c8", opacity: 0.55, fadeMs: 1200,
  });

  // Center quote.
  groups.overlay.style("opacity", 1).selectAll("*").remove();
  groups.overlay.append("text")
    .attr("x", WIDTH / 2).attr("y", HEIGHT / 2 - 20)
    .attr("text-anchor", "middle")
    .style("font", "300 32px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`"The cake comes out of the oven when it comes out.`)
    .style("opacity", 0).transition().delay(400).duration(800).style("opacity", 0.92);
  groups.overlay.append("text")
    .attr("x", WIDTH / 2).attr("y", HEIGHT / 2 + 18)
    .attr("text-anchor", "middle")
    .style("font", "300 32px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`The kitchen we deliver it into is what decides whether it survives."`)
    .style("opacity", 0).transition().delay(1100).duration(800).style("opacity", 0.92);
}
