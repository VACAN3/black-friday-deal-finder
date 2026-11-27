// DealHound front end: renders the deal wall, filters, sorts and the
// cross-store comparison. All data comes from deals.js — nothing is
// fetched from the network.

import { DEALS, CHECKED_LABEL } from "./deals.js";

const CALL_LABEL = {
  "new-low": "New low",
  great: "Great price",
  good: "Good price",
  routine: "Routine sale",
};
// Lower rank = better deal, used by the default "best deal first" sort.
const CALL_RANK = { "new-low": 0, great: 1, good: 2, routine: 3 };

const wall = document.getElementById("deal-wall");
const emptyNote = document.getElementById("empty");
const countLine = document.getElementById("count");
const searchInput = document.getElementById("search");
const storeSelect = document.getElementById("store-filter");
const discountSelect = document.getElementById("discount-filter");
const sortSelect = document.getElementById("sort");
const newLowsOnly = document.getElementById("new-lows-only");
const chipsBox = document.getElementById("category-chips");
const modal = document.getElementById("compare-modal");
const modalTitle = document.getElementById("compare-title");
const modalSub = document.getElementById("compare-sub");
const modalBody = document.getElementById("compare-body");

const money = (n) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const discountPct = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;

// Group rows by product name so the same item at several stores can be
// compared. The key is the product string itself: rows that share it are
// the same product at different stores.
const byProduct = new Map();
for (const deal of DEALS) {
  if (!byProduct.has(deal.product)) byProduct.set(deal.product, []);
  byProduct.get(deal.product).push(deal);
}

const CATEGORIES = [...new Set(DEALS.map((d) => d.category))].sort();
const STORES = [...new Set(DEALS.map((d) => d.store))].sort();

const state = {
  query: "",
  category: "All",
  store: "All",
  minDiscount: 0,
  sort: "best",
  newLowsOnly: false,
};

function renderStats() {
  const total = DEALS.length;
  const newLows = DEALS.filter((d) => d.call === "new-low").length;
  const avgOff = Math.round(
    DEALS.reduce((sum, d) => sum + discountPct(d), 0) / total,
  );
  const biggestSave = Math.max(...DEALS.map(saved));
  const stats = document.getElementById("stats");
  stats.innerHTML = [
    ["Deals checked", total],
    ["New lows", newLows],
    ["Average discount", avgOff + "%"],
    ["Biggest saving", money(biggestSave)],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
}

function renderStoreOptions() {
  storeSelect.innerHTML =
    `<option value="All">All stores</option>` +
    STORES.map((s) => `<option value="${s}">${s}</option>`).join("");
}

function renderChips() {
  const all = ["All", ...CATEGORIES];
  chipsBox.innerHTML = all
    .map(
      (c) =>
        `<button type="button" class="chip" data-category="${c}" aria-pressed="${c === state.category}">${c}</button>`,
    )
    .join("");
  chipsBox.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.category;
      syncHash();
      renderChips();
      renderWall();
    });
  });
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  return DEALS.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountPct(d) < state.minDiscount) return false;
    if (state.newLowsOnly && d.call !== "new-low") return false;
    if (
      q &&
      !(d.product + " " + d.store + " " + d.category).toLowerCase().includes(q)
    )
      return false;
    return true;
  });
}

function sortedDeals(list) {
  const copy = [...list];
  if (state.sort === "discount") copy.sort((a, b) => discountPct(b) - discountPct(a));
  else if (state.sort === "price") copy.sort((a, b) => a.price - b.price);
  else if (state.sort === "saving") copy.sort((a, b) => saved(b) - saved(a));
  else
    copy.sort(
      (a, b) =>
        CALL_RANK[a.call] - CALL_RANK[b.call] ||
        discountPct(b) - discountPct(a),
    );
  return copy;
}

function cardHtml(deal) {
  const others = byProduct.get(deal.product).filter((d) => d.id !== deal.id);
  const cheapestOther = others.length
    ? others.reduce((best, d) => (d.price < best.price ? d : best), others[0])
    : null;
  const compareLine = others.length
    ? `<p class="compare-line">Also at ${others.map((d) => `${d.store} ${money(d.price)}`).join(", ")} — <button type="button" data-compare="${deal.product}">compare stores</button></p>`
    : "";
  return `<article class="card">
    <div class="card-top"><span class="store">${deal.store}</span><span class="category">${deal.category}</span></div>
    <h3>${deal.product}</h3>
    <div class="price-row">
      <span class="price">${money(deal.price)}</span>
      <span class="was">${money(deal.was)}</span>
      <span class="off">-${discountPct(deal)}%</span>
    </div>
    <p class="save">You save ${money(saved(deal))}${cheapestOther && cheapestOther.price < deal.price ? ` — ${cheapestOther.store} has it for ${money(cheapestOther.price)}` : ""}</p>
    <div class="call-row"><span class="call call-${deal.call}">${CALL_LABEL[deal.call]}</span></div>
    <p class="evidence">${deal.evidence}</p>
    ${compareLine}
    <p class="checked">Checked ${CHECKED_LABEL} &middot; Source: ${deal.source}</p>
    <div class="card-actions">
      <a class="shop-link" href="${deal.url}" target="_blank" rel="noopener">View at ${deal.store} &nearr;</a>
    </div>
  </article>`;
}

function renderWall() {
  const list = sortedDeals(filteredDeals());
  wall.innerHTML = list.map(cardHtml).join("");
  emptyNote.hidden = list.length > 0;
  countLine.textContent =
    list.length === DEALS.length
      ? `Showing all ${DEALS.length} deals, checked ${CHECKED_LABEL}.`
      : `Showing ${list.length} of ${DEALS.length} deals.`;
  wall.querySelectorAll("[data-compare]").forEach((btn) => {
    btn.addEventListener("click", () => openCompare(btn.dataset.compare));
  });
}

// ---------- Cross-store comparison ----------

function openCompare(product) {
  const rows = [...byProduct.get(product)].sort((a, b) => a.price - b.price);
  const best = rows[0];
  modalTitle.textContent = product;
  modalSub.textContent = `${rows.length} stores checked — best price highlighted.`;
  modalBody.innerHTML = rows
    .map(
      (d) => `<tr class="${d === best ? "best" : ""}">
        <td>${d.store}${d === best ? ' <span class="best-tag">Best</span>' : ""}</td>
        <td>${money(d.price)}</td>
        <td>${money(d.was)}</td>
        <td>-${discountPct(d)}%</td>
        <td><a href="${d.url}" target="_blank" rel="noopener">Shop &nearr;</a></td>
      </tr>`,
    )
    .join("");
  modal.hidden = false;
  document.getElementById("compare-close").focus();
}

function closeCompare() {
  modal.hidden = true;
  if (location.hash.startsWith("#/compare/")) history.replaceState(null, "", "#/");
}

// ---------- Hash routes: #/ , #/category/<name>, #/compare/<product> ----------

function syncHash() {
  const parts = [];
  if (state.category !== "All") parts.push("category/" + encodeURIComponent(state.category));
  history.replaceState(null, "", parts.length ? "#/" + parts.join("/") : "#/");
}

function readHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [kind, value] = hash.split("/");
  if (kind === "category" && value) {
    const name = decodeURIComponent(value);
    if (CATEGORIES.includes(name)) state.category = name;
  } else if (kind === "compare" && value) {
    const product = decodeURIComponent(value);
    if (byProduct.has(product)) openCompare(product);
  }
}

window.addEventListener("hashchange", readHash);
document.getElementById("compare-close").addEventListener("click", closeCompare);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeCompare();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeCompare();
});

// ---------- Wire up controls ----------

searchInput.addEventListener("input", () => {
  state.query = searchInput.value;
  renderWall();
});
storeSelect.addEventListener("change", () => {
  state.store = storeSelect.value;
  renderWall();
});
discountSelect.addEventListener("change", () => {
  state.minDiscount = Number(discountSelect.value);
  renderWall();
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  renderWall();
});
newLowsOnly.addEventListener("change", () => {
  state.newLowsOnly = newLowsOnly.checked;
  renderWall();
});

// ---------- Boot ----------

renderStats();
renderStoreOptions();
readHash();
renderChips();
renderWall();
