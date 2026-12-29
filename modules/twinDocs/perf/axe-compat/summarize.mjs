// Shared by the collectors: one audit's axe results reduced to per-rule
// counts, so that runs under different hosts can be compared rule by rule.
//
// For each rule: the number of nodes in passes, violations and incomplete, and
// whether it was inapplicable. Targets are kept for violations and incomplete.

export function summarize(results) {
  const rules = {};
  const get = (id) => (rules[id] ??= { pass: 0, viol: 0, inc: 0, inapplicable: false });
  for (const g of results.passes) get(g.id).pass += g.nodes.length;
  for (const g of results.violations) get(g.id).viol += g.nodes.length;
  for (const g of results.incomplete) get(g.id).inc += g.nodes.length;
  for (const g of results.inapplicable) get(g.id).inapplicable = true;
  const targets = {};
  for (const [kind, groups] of [
    ["viol", results.violations],
    ["inc", results.incomplete],
  ]) {
    for (const g of groups) targets[`${kind}:${g.id}`] = g.nodes.map((n) => n.target.join(" > "));
  }
  return { rules, targets };
}
