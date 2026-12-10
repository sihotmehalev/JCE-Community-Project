import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  envPrefix: "REACT_APP_",
  build: { outDir: "build" },
});
