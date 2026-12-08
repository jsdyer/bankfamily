export const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
export function find(rows, aliases, q, group) {
  const term = fold(q);
  return rows
    .filter((r) => !group || r.group === group)
    .map((r) => ({
      ...r,
      brands: aliases.names[r.name] || [],
      short: aliases.shortcuts[r.name] || [],
    }))
    .filter((r) =>
      [r.name, r.trade, ...r.brands, ...r.short].some((n) =>
        fold(n).includes(term),
      ),
    );
}
