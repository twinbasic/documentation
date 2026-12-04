// Fix for copyevent-no-target-typeerror: the test of the event's target comes before its first use,
// as it did in BETA 1045, so an event raised with no target (the datasheet's requests, which
// pass their own argument) is copied rather than raising a TypeError. An event with a target is
// copied as BETA 1052 copies it.
// Written on BETA 1052; the local names are ours (scripts/ide-js/names.json), not twinBASIC's.
// Applied with `node scripts/ide_js.mjs patch bugs/copyevent-no-target-typeerror/fix.js --copy-to <dir>`.
function copyEvent(e) {
  let t = shallowclone(e);
  if (e.target && e.target.id === "") e.target.id = "uniqueId" + uniqueId++;
  if (e.target)
    t.target = {
      id: e.target.id,
      value: e.target.value,
      tagName: e.target.tagName,
      href: e.target.href,
    };
  return t;
}
