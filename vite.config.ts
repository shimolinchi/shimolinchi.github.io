import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Keep the source models available to the offline tools. Only the current
// release's public URLs go into Pages and the Sites fallback snapshot.
const publicFiles = [
  "workspace.svg",
  "workspace.webp",
  "rui-wang-cv-zh.pdf",
  "models/workspace-4k.webp",
  "models/v3/lab-credits.txt",
  "models/v3/screen.webp",
  "models/v3/shenzhen.webp",
];

function portfolioAssets(): Plugin {
  return {
    name: "portfolio-assets",
    enforce: "pre",
    // Our hosts send GLBs uncompressed. Package the existing Meshopt data
    // losslessly in independent, cacheable modules without a new URL type.
    load(id) {
      if (!id.endsWith(".glb?packed")) return;
      const path = id.slice(0, -"?packed".length);
      this.addWatchFile(path);
      const data = gzipSync(readFileSync(path), { level: 9 }).toString("base64");
      return 'export default "' + data + '"';
    },
    generateBundle() {
      for (const fileName of publicFiles) {
        this.emitFile({ type: "asset", fileName, source: readFileSync("public/" + fileName) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), portfolioAssets()],
  base: "/",
  build: {
    copyPublicDir: false,
    // The homepage proxy serves scripts and models but no standalone .bin or .txt.
    assetsInlineLimit: (file) => file.endsWith("/lab/studio.bin") ? true : undefined,
    rollupOptions: {
      output: {
        banner: (chunk) => chunk.name === "Workspace"
          ? "/*!\n" + readFileSync("public/models/v3/lab-credits.txt", "utf8") + "*/"
          : "",
      },
    },
  },
});
