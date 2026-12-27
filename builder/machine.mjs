// The machine a build ran on, in a few lines for the Gantt chart's top right corner
// (gantt.mjs, renderGantt's `machine`), so that a chart from CI can be judged against
// the runner it was made on: CI's machines come in tiers that differ in speed.
//
//   machineLines(probe)   the lines; `probe` stands in for the system in the tests
//
// Node gives the CPU's model, its count and a speed on every platform (os.cpus). What
// the speed is differs: on Windows the rated speed, from the registry; on Linux the
// first CPU's current speed from cpufreq, which on a machine that changes its speed is
// no measure of it, and 0 where there is no cpufreq. So on Linux the rated maximum is
// read from cpufreq where the kernel has it. A virtual machine, as a CI runner is, has
// none: there the clock its hypervisor states (`cpu MHz` in /proc/cpuinfo, about the
// CPU's base clock on Azure) is shown, and the CPUs' flags say that the machine is
// virtual. The maximum is not to be had there: AMD's CPUs give no frequency through
// CPUID, and the firmware's tables (dmidecode) need root. So whoever starts the build
// may give it: TBDOCS_CPU_MAX_MHZ, which CI's workflows set from `sudo dmidecode`
// (.github/actions/cpu-max), is shown as the maximum where cpufreq gives none. Windows
// says nothing more without starting a program, which the build does not do for a chart.
//
// Nothing that names the machine or its user goes into the lines: the chart is
// published.

import { readFileSync } from "node:fs";
import os from "node:os";

const readOr = (file, fallback = null) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return fallback;
  }
};

/** The system as machineLines reads it. */
export const SYSTEM = {
  platform: process.platform,
  arch: process.arch,
  cpus: () => os.cpus(),
  parallelism: () => os.availableParallelism(),
  totalmem: () => os.totalmem(),
  release: () => os.release(),
  node: process.versions.node,
  read: readOr,
  env: process.env,
};

// Two places: runners of one CPU's model can differ by a tenth of a gigahertz.
const ghz = (mhz) => `${(mhz / 1000).toFixed(2)} GHz`;

const NONE = { maxMHz: null, statedMHz: null, virtual: false, board: null };

/**
 * Linux: the rated maximum speed in MHz (cpufreq), where the kernel gives one; the speed
 * /proc/cpuinfo states for the first CPU; and whether the CPUs run under a hypervisor
 * (its `hypervisor` flag). An ARM machine's /proc/cpuinfo has no model name, so Node's
 * model is empty there: the device tree's model, where there is one, names the machine
 * instead.
 */
function linuxDetails(read) {
  const max = Number(read("/sys/devices/system/cpu/cpu0/cpufreq/cpuinfo_max_freq"));
  const cpuinfo = read("/proc/cpuinfo", "");
  const flags = /^flags\s*:(.*)$/m.exec(cpuinfo)?.[1].split(/\s+/) ?? [];
  const stated = Number(/^cpu MHz\s*:\s*([\d.]+)/m.exec(cpuinfo)?.[1]);
  const board = read("/sys/firmware/devicetree/base/model")?.replace(/\0/g, "").trim() || null;
  return {
    maxMHz: max > 0 ? max / 1000 : null,
    statedMHz: stated > 0 ? stated : null,
    virtual: flags.includes("hypervisor"),
    board,
  };
}

/**
 * @param {typeof SYSTEM} [probe]
 * @returns {string[]} the CPU's model; how many logical CPUs, how fast and how much memory;
 *   the system and Node
 */
export function machineLines(probe = SYSTEM) {
  const cpus = probe.cpus();
  const details = probe.platform === "linux" ? linuxDetails(probe.read) : NONE;
  const model = (cpus[0]?.model ?? "").replace(/\s+/g, " ").trim() || details.board || "an unnamed CPU";
  const speed = cpus[0]?.speed > 0 ? cpus[0].speed : null;
  const given = Number(probe.env?.TBDOCS_CPU_MAX_MHZ);
  const at = [];
  // On Linux the rated maximum, where cpufreq gives it; a virtual machine has none, and
  // there the clock the hypervisor states, which Node no longer reads, and the maximum
  // the build was given (TBDOCS_CPU_MAX_MHZ, from the firmware's table on CI).
  if (details.maxMHz) at.push(`up to ${ghz(details.maxMHz)}`);
  else {
    if (details.virtual && details.statedMHz) at.push(`at ${ghz(details.statedMHz)}`);
    else if (speed) at.push(`at ${ghz(speed)}`);
    else if (details.statedMHz) at.push(`at ${ghz(details.statedMHz)}`);
    if (given > 0) at.push(`up to ${ghz(given)}`);
  }
  const count = `${probe.parallelism()} logical CPUs${at.length ? ` ${at.join(" ")}` : ""}`;
  const memory = `${(probe.totalmem() / 2 ** 30).toFixed(0)} GB`;
  const second = [count, memory, ...(details.virtual ? ["virtual"] : [])].join(", ");
  const system = { win32: "Windows", linux: "Linux", darwin: "macOS" }[probe.platform] ?? probe.platform;
  return [model, second, `${system} ${probe.release()} ${probe.arch}, Node ${probe.node}`];
}
