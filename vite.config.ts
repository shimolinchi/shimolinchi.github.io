import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 用户站点 shimolinchi.github.io 部署在根路径，base 用 "/"
export default defineConfig({
  plugins: [react()],
  base: "/",
  build: {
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
