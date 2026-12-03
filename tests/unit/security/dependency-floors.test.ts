// Fix for security-check SEC-01 (standard rule 16). Reads package-lock.json
// only. Every installed copy of a package flagged high or critical is at or
// above its first fixed version. Versions are literals (standard rule 12).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const LOCK = path.resolve(import.meta.dirname, "../../../package-lock.json");

const FLOORS: [string, string][] = [
  ["cross-spawn", "7.1.0"],
  ["undici", "8.12.2"],
];

function below(version: string, floor: string): boolean {
  const [a1, a2, a3] = version.split("-")[0].split(".").map(Number);
  const [b1, b2, b3] = floor.split(".").map(Number);
  if (a1 !== b1) return a1 < b1;
  if (a2 !== b2) return a2 < b2;
  return a3 < b3;
}

function installed(name: string): { where: string; version: string }[] {
  const lock = JSON.parse(readFileSync(LOCK, "utf8")) as { packages: Record<string, { version?: string }> };
  return Object.entries(lock.packages)
    .filter(([where]) => where === `node_modules/${name}` || where.endsWith(`/node_modules/${name}`))
    .map(([where, meta]) => ({ where, version: meta.version ?? "" }));
}

describe("SEC-01 dependency floors", () => {
  it.each(FLOORS)("%s is installed at or above %s", (name, floor) => {
    const copies = installed(name);
    expect(copies.length).toBeGreaterThan(0);
    expect(copies.filter((c) => below(c.version, floor))).toEqual([]);
  });
});
