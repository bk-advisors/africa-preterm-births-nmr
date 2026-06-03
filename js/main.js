// Africa's lost decade on preterm births — D3 narrative engine.
// Cloned from africa-mmr-2030; adapted for PTB+NMR 2010→2020 retrospective.

import { countries } from "../data/countries.js";
import { ptbSeries } from "../data/ptb_series.js";

import { setActiveCircle, setMode } from "./helpers.js";

import lostDecadeIntro       from "./scenes/lostDecadeIntro.js";
import baselineChoropleth    from "./scenes/baselineChoropleth.js";
import topByPtb              from "./scenes/topByPtb.js";
import trendSmallMultiples   from "./scenes/trendSmallMultiples.js";
import fertilityParadox      from "./scenes/fertilityParadox.js";
import ptbVsNmr              from "./scenes/ptbVsNmr.js";
import excessBabies          from "./scenes/excessBabies.js";
import finalText             from "./scenes/finalText.js";

export const WIDTH  = 1000;
export const HEIGHT = 710;

export const fmt = {
  comma:    d3.format(",.0f"),
  one:      d3.format(".1f"),
  pct:      d3.format(".1f"),
  si:       d3.format(".2s"),
};

export const SDG_NMR_TARGET = 12;        // SDG 3.2 — NMR ≤ 12 per 1,000 livebirths
export const HIC_REFERENCE_RATE = 8.0;   // counterfactual: ~ high-income average PTB rate (~8%)
export const BASE_YEAR   = 2010;
export const TARGET_YEAR = 2020;

// Year-by-year time series, keyed by ISO3 → [{year, rate, lo, hi}]
export const seriesByIso = (() => {
  const out = new Map();
  for (const r of ptbSeries) {
    if (!out.has(r.iso3)) out.set(r.iso3, []);
    out.get(r.iso3).push({ year: r.year, rate: r.rate, lo: r.lo, hi: r.hi });
  }
  for (const arr of out.values()) arr.sort((a, b) => a.year - b.year);
  return out;
})();

export const state = {
  counter: 0,
  rVar:    "ptb",     // ptb | nmr | count — drives the paradox scene
  countries,
  basemap: null,
};

// URL params: ?country=NGA highlights a country; ?step=N opens a specific scene.
const params = new URLSearchParams(window.location.search);
state.deepCountry = (params.get("country") || "").toUpperCase() || null;
state.deepStep = (() => {
  const n = parseInt(params.get("step"), 10);
  return Number.isInteger(n) && n >= 0 ? n : null;
})();

const svg = d3.select("#chart").append("svg")
  .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
  .attr("preserveAspectRatio", "xMidYMid meet");

export const groups = {
  svg,
  map:        svg.append("g").attr("class", "map"),
  choropleth: svg.append("g").attr("class", "choropleth"),
  bars:       svg.append("g").attr("class", "bars"),
  multiples:  svg.append("g").attr("class", "multiples"),
  paradox:    svg.append("g").attr("class", "paradox"),
  scatter:    svg.append("g").attr("class", "scatter"),
  tower:      svg.append("g").attr("class", "tower"),
  overlay:    svg.append("g").attr("class", "overlay"),
};

const scenes = [
  lostDecadeIntro, baselineChoropleth, topByPtb, trendSmallMultiples,
  fertilityParadox, ptbVsNmr, excessBabies, finalText,
];

const LAST = scenes.length - 1;
const STEP_HAS_MODE = new Set([4]);  // only the fertility-paradox scene exposes the mode switch

let currentController = null;

function abortCurrentScene() {
  if (currentController) {
    currentController.abort();
    svg.selectAll("*").interrupt();
  }
  currentController = new AbortController();
  return currentController.signal;
}

async function order() {
  if (state.counter < 0)    state.counter = 0;
  if (state.counter > LAST) state.counter = LAST;

  setActiveCircle(state.counter);
  updateNavButtons();

  const signal = abortCurrentScene();
  const scene  = scenes[state.counter];
  try {
    await scene({ state, groups, fmt, signal });
  } catch (err) {
    if (err?.name !== "AbortError") {
      console.error(`Scene ${state.counter} (${scene.name}) failed:`, err);
    }
  }
}

function updateNavButtons() {
  d3.select("#clickerBack")
    .classed("inactiveButton", state.counter === 0)
    .classed("activeButton",   state.counter > 0);
  d3.select("#clickerFront")
    .classed("inactiveButton", state.counter === LAST)
    .classed("activeButton",   state.counter < LAST);
}

d3.select("#clickerFront").on("click", () => {
  if (state.counter < LAST) { state.counter += 1; order(); }
});

d3.select("#clickerBack").on("click", () => {
  if (state.counter > 0) { state.counter -= 1; order(); }
});

d3.selectAll(".circleBase[data-step]").on("click", function () {
  const target = Number(this.dataset.step);
  if (Number.isFinite(target) && target !== state.counter) {
    state.counter = target;
    order();
  }
});

d3.selectAll(".mode-btn").on("click", function () {
  const mode = this.dataset.mode;
  setMode(mode);
  state.rVar = mode;
  if (STEP_HAS_MODE.has(state.counter)) order();
});

document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea, [contenteditable]")) return;
  if (e.key === "ArrowRight" && state.counter < LAST) {
    state.counter += 1; order(); e.preventDefault();
  } else if (e.key === "ArrowLeft" && state.counter > 0) {
    state.counter -= 1; order(); e.preventDefault();
  } else if (e.key === "1" || e.key === "2" || e.key === "3") {
    const mode = { "1": "ptb", "2": "nmr", "3": "count" }[e.key];
    setMode(mode);
    state.rVar = mode;
    if (STEP_HAS_MODE.has(state.counter)) order();
    e.preventDefault();
  }
});

async function boot() {
  state.basemap = await d3.json("data/africa_countries.geojson");

  if (state.deepStep != null && state.deepStep <= LAST) {
    state.counter = state.deepStep;
  } else if (state.deepCountry && state.countries.some((c) => c.iso3 === state.deepCountry)) {
    state.counter = 5;
  }
  order();
}

boot();
