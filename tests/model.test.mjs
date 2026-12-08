import test from "node:test";
import assert from "node:assert/strict";
import { find } from "../web/model.mjs";
test("shared names retain separate institutions, and group filters narrow them", () => {
  const rows = ["One", "Two", "Three"].map((name, i) => ({
      name,
      trade: "",
      group: String(i),
    })),
    a = { names: { One: ["Café"], Three: ["Cafe"] }, shortcuts: {} };
  assert.equal(find(rows, a, "cafe", "").length, 2);
  assert.equal(find(rows, a, "café", "2")[0].name, "Three");
});
