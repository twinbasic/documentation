// Compare a Node host's per-rule results with Chromium's, audit by audit.
// usage: node compare.mjs chromium.json host.json [--rule id] [--detail]
//
// Per rule, summed over the audits both runs have, it prints Chromium's and
// the host's node counts as pass/viol/inc, and classifies the rule:
//   same      identical counts in every audit
//   close     same groups, node counts within 10 % in every audit
//   differs   anything else
import { readFileSync } from "node:fs";

const [aFile, bFile, ...rest] = process.argv.slice(2);
const A = JSON.parse(readFileSync(aFile, "utf8"));
const B = JSON.parse(readFileSync(bFile, "utf8"));
const onlyRule = rest.includes("--rule") ? rest[rest.indexOf("--rule") + 1] : null;
const detail = rest.includes("--detail");

const byLabel = new Map(A.map((r) => [r.label, r]));
const pairs = B.filter((r) => byLabel.has(r.label)).map((r) => [byLabel.get(r.label), r]);
console.log(`${pairs.length} audits in common`);

const ruleIds = new Set();
for (const [a, b] of pairs) for (const id of [...Object.keys(a.rules), ...Object.keys(b.rules)]) ruleIds.add(id);

const zero = { pass: 0, viol: 0, inc: 0, inapplicable: true };
const fmt = (r) => (r.inapplicable && !r.pass && !r.viol && !r.inc ? "n/a" : `${r.pass}/${r.viol}/${r.inc}`);
const rows = [];
for (const id of [...ruleIds].sort()) {
  if (onlyRule && id !== onlyRule) continue;
  let cls = "same";
  const sa = { pass: 0, viol: 0, inc: 0 };
  const sb = { pass: 0, viol: 0, inc: 0 };
  const lines = [];
  for (const [a, b] of pairs) {
    const ra = a.rules[id] ?? zero;
    const rb = b.rules[id] ?? zero;
    for (const k of ["pass", "viol", "inc"]) {
      sa[k] += ra[k];
      sb[k] += rb[k];
    }
    const eq = ra.pass === rb.pass && ra.viol === rb.viol && ra.inc === rb.inc;
    if (eq) continue;
    const near = ["pass", "viol", "inc"].every(
      (k) => (ra[k] === 0) === (rb[k] === 0) && Math.abs(ra[k] - rb[k]) <= 0.1 * Math.max(ra[k], rb[k]),
    );
    if (!near) cls = "differs";
    else if (cls === "same") cls = "close";
    lines.push(`    ${a.label}: chromium ${fmt(ra)}  host ${fmt(rb)}`);
  }
  rows.push({ id, cls, sa, sb });
  if (detail || onlyRule) for (const l of lines) console.log(`${id}${l}`);
}
const tot = (s) => `${s.pass}/${s.viol}/${s.inc}`;
for (const cls of ["same", "close", "differs"]) {
  const rs = rows.filter((r) => r.cls === cls);
  console.log(`\n== ${cls} (${rs.length}) ==   [pass/viol/inc summed: chromium -> host]`);
  for (const r of rs) console.log(`  ${r.id.padEnd(30)} ${tot(r.sa).padStart(14)} -> ${tot(r.sb)}`);
}
const ms = (xs) => (xs.reduce((s, x) => s + x, 0) / 1000).toFixed(1);
console.log(`\naxe.run time: chromium ${ms(pairs.map(([a]) => a.ms))} s, host ${ms(pairs.map(([, b]) => b.ms))} s`);
const errs = new Set(pairs.flatMap(([, b]) => b.errors ?? []));
if (errs.size) console.log(`host errors:\n  ${[...errs].join("\n  ")}`);
