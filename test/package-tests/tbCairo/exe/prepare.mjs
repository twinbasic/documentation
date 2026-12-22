// What tbCairo's exe cases need before they run, for one architecture: the Cairo DLLs, which the
// package does not ship. tbrun copies them into the exe's folder (`beside`), where the package's
// Declares find cairo-2.dll and cairo-script-interpreter-2.dll on their first call, and where those
// two find the DLLs they need, as in a program that ships Cairo beside its exe.
//
// The DLLs come from ../dlls (find.mjs says where; build.mjs builds them). TBCAIRO_BIN names their
// folder to the cases.
//
// package_tests.mjs imports this module and awaits its default export with the architecture
// (win32 or win64): `env` is added to the exe's environment, and `beside` given to tbrun --beside.
import { cairoBin, cairoDlls } from "../dlls/find.mjs";

export default async function prepare(arch) {
  return { env: { TBCAIRO_BIN: cairoBin(arch) }, beside: cairoDlls(arch) };
}
