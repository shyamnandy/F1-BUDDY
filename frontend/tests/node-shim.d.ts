// The two Node APIs tests/tokens.test.ts reads index.css with (the project has no @types/node).
declare module "node:fs" {
  export function readFileSync(path: string, encoding: "utf8"): string;
}
declare const process: { cwd(): string };
