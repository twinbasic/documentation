// How many audits scripts/check_a11y.mjs runs at once, at most, and so how
// many lanes its unit holds when run_gates.mjs runs the gates under Drover:
// the owner's limit, 2026-12-25. On CI, which has no Drover, it runs one per
// logical processor instead. A module of its own so that run_gates.mjs can
// read it without loading puppeteer, which axe-scan.mjs does.
export const A11Y_WORKERS = 4;
