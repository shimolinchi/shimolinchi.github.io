// npm run resume with local Chrome. CHROME_PATH overrides the default binary.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "vite";

const chrome = process.env.CHROME_PATH || (process.platform === "darwin"
  ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  : "google-chrome");
const dir = mkdtempSync(join(tmpdir(), "resume-"));
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
try {
  const { renderResume, filename } = await vite.ssrLoadModule("/tools/resume.tsx");
  const input = join(dir, "resume.html");
  // Local Noto subsets preserve searchable Han characters without system CJK fonts.
  writeFileSync(input, renderResume(import.meta.resolve("@fontsource-variable/noto-sans-sc/index.css")));
  execFileSync(chrome, [
    "--headless", "--disable-background-networking", "--no-first-run", "--no-pdf-header-footer",
    "--user-data-dir=" + join(dir, "profile"),
    "--print-to-pdf=" + resolve("public", filename),
    pathToFileURL(input).href,
  ], { stdio: "inherit", timeout: 60000 });
} finally {
  await vite.close();
  rmSync(dir, { recursive: true, force: true });
}
