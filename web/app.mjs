import { diaryLink } from "./explore.mjs";
import { find } from "./model.mjs";
import { $, el, link, read, count } from "./ui.mjs";
try {
  const [rows, aliases, s] = await Promise.all(
    ["./data/institutions.json", "./aliases.json", "./data/status.json"].map(
      read,
    ),
  );
  for (const v of new Set(rows.map((r) => r.group)))
    $("group").add(new Option(v, v));
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has("q")) $("q").value = p.get("q");
  $("group").value = p.get("group") || "";
  $("date").textContent =
    "OSFI file checked " +
    (s.checked_at || "offline sample") +
    ". Trade names reviewed " +
    aliases.reviewed +
    ".";
  let limit = 24;
  function draw() {
    const q = $("q").value,
      group = $("group").value,
      matches = find(rows, aliases, q, group);
    $("share").href = "#" + new URLSearchParams({ q, group });
    $("status").textContent =
      count(matches.length) +
      " matching " + (matches.length === 1 ? "record" : "records") + " across " +
      count(rows.length) +
      " federal entries. " +
      (!matches.length
        ? "Try the legal name or check the original lists."
        : "");
    $("results").replaceChildren();
    for (const r of matches.slice(0, limit)) {
      const card = el("article");
      card.append(
        el("span", r.group, "tag"),
        el("h2", r.name),
        el("p", r.industry),
      );
      if (r.trade) card.append(el("p", "Canadian trading name · " + r.trade));
      if (r.brands.length) {
        card.append(link("Selected names listed by CDIC", aliases.source));
        for (const brand of r.brands) {
          const b = el("button", brand, "light");
          b.onclick = () => choose(brand);
          card.append(b, " ");
        }
      }
      if (r.short.length)
        card.append(
          el("p", "Search shortcuts · " + r.short.join(", "), "fine"),
        );
      const a = el("p");
      a.append(
        link("OSFI source file", s.source),
        " · ",
        link("Compare complaints in OBSI Ledger", "/obsiledger/"),
        " · ",
        link(
          "Search contracts for this name",
          "/contractpatterns/#" + new URLSearchParams({ q: r.name }),
        ),
      );
      const diary = r.group === "Banks" && diaryLink(r.name);
      if (diary) a.append(" · ", diary);
      card.append(a);
      $("results").append(card);
    }
    $("more").hidden = matches.length <= limit;
  }
  function choose(v) {
    $("q").value = v;
    $("group").value = "";
    limit = 24;
    draw();
  }
  document
    .querySelectorAll("#local-panel section button")
    .forEach(
      (b) =>
        (b.onclick = () =>
          choose(b.textContent === "All names" ? "" : b.textContent)),
    );
  $("q").oninput = $("group").onchange = () => {
    limit = 24;
    draw();
  };
  $("more").onclick = () => {
    limit += 24;
    draw();
  };
  draw();
} catch {
  $("status").textContent =
    "Could not open the saved directory. Check the OSFI and CDIC links below.";
}
