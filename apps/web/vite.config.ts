import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // 开发时直接吃 shared 包 TS 源，避免 CJS/ESM 互操作问题；
      // 后端(NestJS, CommonJS)仍走编译产物 dist。
      "@litflow/shared": fileURLToPath(new URL("../../packages/shared/src/index.ts", import.meta.url)),
    },
  },
  server: { port: 5173 },
});
