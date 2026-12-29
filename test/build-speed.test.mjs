// Unit tests for the modules of scripts/build_speed.mjs that read what another
// part of the tooling writes: the build's Gantt chart (builder/gantt.mjs) and a
// V8 CPU profile.
//
// build_speed.mjs takes a build's times from its chart, since the build writes
// no timings file. A change to how the chart is drawn would not fail the tool:
// it would report other numbers, and a measurement that is wrong reads like one
// that is right. These draw a chart from timings of their own with the build's
// writer and read the same times back.
//
// Runs with a bare `node --test test/build-speed.test.mjs`: no build, no lanes.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { groupGanttTimings, renderGantt } from "../builder/gantt.mjs";
import { machineLines } from "../builder/machine.mjs";
import { chartLine, range, readChart } from "../scripts/build-speed/chart.mjs";
import { formatTrees, profileTrees } from "../scripts/build-speed/profile.mjs";

// The scheduler's timings are in milliseconds since the epoch; the chart's are
// seconds from the first start. A chart is 900 units wide, so a time read back
// from it is within a few hundredths of a second of the one drawn.
const T0 = 1_000_000;
const main = (start, end) => ({ start: T0 + start, end: T0 + end });
const lane = (n, start, end, ganttSection) => ({
  ...main(start, end),
  workerStart: T0 + start,
  workerEnd: T0 + end,
  lane: n,
  ganttSection,
});
const near = (actual, expected, what) =>
  assert.ok(Math.abs(actual - expected) <= 0.03, `${what}: ${actual} is not within 0.03 s of ${expected}`);

function chartOf(timings) {
  return renderGantt(groupGanttTimings(new Map(Object.entries(timings))));
}

const BUILD = {
  config: main(0, 10),
  markdownInit: main(100, 200),
  "renderEnvInit:0": lane(0, 400, 500, "Boot"),
  "renderEnvInit:1": lane(1, 450, 600, "Boot"),
  "render:0": lane(0, 500, 4000, "Render"),
  "render:1": lane(1, 600, 5000, "Render"),
  searchIndex: main(6000, 6500),
  // A plug-in's task: its timing names its section, as the scheduler gives it.
  addinProject: { ...main(7000, 7100), ganttSection: "Write" },
};

describe("readChart", () => {
  const chart = readChart(chartOf(BUILD));

  test("reads the first render, render's end and the chart's end", () => {
    near(chart.env, 0.4, "env");
    near(chart.render.start, 0.5, "the first render");
    near(chart.render.end, 5.0, "render's end");
    near(chart.end, 7.1, "the chart's end");
  });

  test("reads a main-thread task by its label, and gives null for a name the chart has not", () => {
    const bar = chart.task("searchIndex");
    near(bar.start, 6.0, "searchIndex starts");
    near(bar.end, 6.5, "searchIndex ends");
    near(chart.task("markdownInit").end, 0.2, "markdownInit ends");
    assert.equal(chart.task("linkJoin"), null);
  });

  test("reads a chart whose build took minutes", () => {
    const long = readChart(chartOf({ config: main(0, 10), "render:0": lane(0, 30_000, 240_000, "Render") }));
    assert.ok(Math.abs(long.render.start - 30) <= 0.5, `the first render: ${long.render.start}`);
    assert.ok(Math.abs(long.render.end - 240) <= 0.5, `render's end: ${long.render.end}`);
  });

  test("gives null for what a chart has no bar of, and refuses what is not a chart", () => {
    const bare = readChart(chartOf({ config: main(0, 10), searchIndex: main(1000, 2000) }));
    assert.equal(bare.env, null);
    assert.equal(bare.render.start, null);
    assert.throws(() => readChart("<svg></svg>"), /not a build's Gantt chart/);
  });

  test("chartLine names each figure, and a task the chart has not as unknown", () => {
    const line = chartLine(chart, ["searchIndex", "linkJoin"]);
    assert.match(
      line,
      /^first render 0\.5\d; render ends \d\.\d\d; ends 7\.\d\d; searchIndex [\d.]+ to [\d.]+; linkJoin \?$/,
    );
  });
});

describe("the machine's lines", () => {
  const GB = 2 ** 30;
  const probe = (over) => ({
    platform: "win32",
    arch: "x64",
    cpus: () => Array(16).fill({ model: "AMD Ryzen 7 8845HS  w/ Radeon 780M Graphics ", speed: 3793 }),
    parallelism: () => 16,
    totalmem: () => 64 * GB,
    release: () => "10.0.19045",
    node: "24.22.3",
    read: () => null,
    ...over,
  });
  const files =
    (map) =>
    (file, fallback = null) =>
      map[file] ?? fallback;

  test("Windows: the model, the count at the rated speed, the memory, the system", () => {
    assert.deepEqual(machineLines(probe()), [
      "AMD Ryzen 7 8845HS w/ Radeon 780M Graphics",
      "16 logical CPUs at 3.79 GHz, 64 GB",
      "Windows 10.0.19045 x64, Node 24.22.3",
    ]);
  });

  test("Linux: the rated maximum where cpufreq has it, else the stated clock; virtual from the flags", () => {
    // As on a CI runner: no cpufreq, so Node's speed is 0, and /proc/cpuinfo states a clock.
    const linux = {
      platform: "linux",
      cpus: () => Array(4).fill({ model: "AMD EPYC 9V74 80-Core Processor", speed: 0 }),
      parallelism: () => 4,
      totalmem: () => 16 * GB,
      release: () => "7.0.0-1024-azure",
    };
    const cpuinfo = (flags) =>
      `processor\t: 0\nmodel name\t: AMD EPYC 9V74 80-Core Processor\ncpu MHz\t\t: 2595.124\nflags\t\t: ${flags}\n`;
    const vm = machineLines(
      probe({ ...linux, read: files({ "/proc/cpuinfo": cpuinfo("fpu vme hypervisor lahf_lm") }) }),
    );
    assert.deepEqual(vm, [
      "AMD EPYC 9V74 80-Core Processor",
      "4 logical CPUs at 2.60 GHz, 16 GB, virtual",
      "Linux 7.0.0-1024-azure x64, Node 24.22.3",
    ]);
    const metal = machineLines(
      probe({
        ...linux,
        cpus: () => Array(4).fill({ model: "AMD EPYC 9V74 80-Core Processor", speed: 1500 }),
        read: files({
          "/sys/devices/system/cpu/cpu0/cpufreq/cpuinfo_max_freq": "4500000\n",
          "/proc/cpuinfo": cpuinfo("fpu vme lahf_lm"),
        }),
      }),
    );
    assert.equal(metal[1], "4 logical CPUs up to 4.50 GHz, 16 GB");
    // On CI the firmware's Max Speed is given (TBDOCS_CPU_MAX_MHZ), beside the stated clock.
    const given = machineLines(
      probe({
        ...linux,
        env: { TBDOCS_CPU_MAX_MHZ: "3700" },
        read: files({ "/proc/cpuinfo": cpuinfo("hypervisor") }),
      }),
    );
    assert.equal(given[1], "4 logical CPUs at 2.60 GHz up to 3.70 GHz, 16 GB, virtual");
    // A virtual machine states its clock, whatever its current speed says.
    const stated = machineLines(
      probe({
        ...linux,
        cpus: () => Array(4).fill({ model: "AMD EPYC 9V74 80-Core Processor", speed: 3243 }),
        read: files({ "/proc/cpuinfo": cpuinfo("hypervisor") }),
      }),
    );
    assert.equal(stated[1], "4 logical CPUs at 2.60 GHz, 16 GB, virtual");
  });

  test("an ARM Linux machine with no model name is named by its device tree", () => {
    const lines = machineLines(
      probe({
        platform: "linux",
        arch: "arm64",
        cpus: () => Array(4).fill({ model: "", speed: 0 }),
        parallelism: () => 4,
        read: files({ "/sys/firmware/devicetree/base/model": "Raspberry Pi 5 Model B Rev 1.0\0" }),
      }),
    );
    assert.equal(lines[0], "Raspberry Pi 5 Model B Rev 1.0");
    assert.equal(lines[1], "4 logical CPUs, 64 GB");
  });

  test("the chart sets them in its top right corner, on screen and on paper", () => {
    const grouped = groupGanttTimings(new Map(Object.entries(BUILD)));
    const lines = ["Some CPU", "8 logical CPUs at 3.0 GHz, 16 GB"];
    for (const paper of [false, true]) {
      const svg = renderGantt(grouped, { paper, machine: lines });
      // A late task's label is set to the left of its bar, also anchored at its end:
      // the corner's lines are those at the right margin.
      const texts = [...svg.matchAll(/<text x="892" y="([\d.]+)" text-anchor="end"[^>]*>([^<]*)<\/text>/g)].map((m) => [
        892,
        m[2],
        m[1],
      ]);
      assert.deepEqual(
        texts.map(([x, text]) => [x, text]),
        lines.map((l) => [892, l]),
      );
      // One under the other, under the axis.
      assert.ok(Number(texts[0][2]) > 28 && Number(texts[0][2]) < Number(texts[1][2]));
    }
    // A chart drawn without them has none, and reads as before.
    assert.doesNotMatch(chartOf(BUILD), /<text x="892"/);
  });
});

describe("range", () => {
  test("is the lowest and the highest, one value when they agree, and unknown for none", () => {
    assert.equal(range([0.84, 0.7, 0.91]), "0.70 to 0.91 s");
    assert.equal(range([0.701, 0.704]), "0.70 s");
    assert.equal(range([null, 1.5]), "1.50 s");
    assert.equal(range([null]), "?");
  });
});

describe("profileTrees", () => {
  const frame = (functionName, lineNumber) => ({ functionName, url: "file:///x/work.mjs", lineNumber });
  // (root) -> outer -> inner -> outer, and (root) -> other.
  const profile = {
    nodes: [
      { id: 1, callFrame: { functionName: "(root)", url: "", lineNumber: -1 }, children: [2, 5] },
      { id: 2, callFrame: frame("outer", 9), children: [3] },
      { id: 3, callFrame: frame("inner", 19), children: [4] },
      { id: 4, callFrame: frame("outer", 9) },
      { id: 5, callFrame: frame("other", 29) },
    ],
    samples: [2, 3, 4, 4, 5],
    timeDeltas: [500, 1000, 2000, 2000, 8000],
  };

  test("totals a function with what it calls, and counts one that calls itself once", () => {
    const trees = profileTrees(profile, ["outer"], 3);
    const outer = trees.get("outer");
    assert.equal(outer.t, 5500);
    const inner = outer.kids.get("inner work.mjs:20");
    assert.equal(inner.t, 5000);
    assert.equal(inner.kids.get("outer work.mjs:10").t, 4000);
  });

  test("keeps only as many levels of callees as it is asked for", () => {
    const outer = profileTrees(profile, ["outer"], 1).get("outer");
    assert.equal(outer.t, 5500);
    assert.equal(outer.kids.get("inner work.mjs:20").kids.size, 0);
  });

  test("prints callees by time, leaves out the small ones, and says which name had no sample", () => {
    const names = ["other", "outer", "absent"];
    const lines = formatTrees(profileTrees(profile, names, 3), names, 4.5);
    assert.deepEqual(
      lines.map((l) => l.trim()),
      [
        "8.0 ms  other",
        "5.5 ms  outer",
        "5.0 ms  inner work.mjs:20",
        "?      absent: no sample is under a function of this name",
      ],
    );
  });
});
