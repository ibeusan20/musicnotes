import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/musicnotes/",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "notation-fonts",
              test: /[\\/]node_modules[\\/]vexflow[\\/]build[\\/]esm[\\/]src[\\/]fonts[\\/]/,
              priority: 2,
            },
            {
              name: "notation",
              test: /[\\/]node_modules[\\/]vexflow[\\/]/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "html", "json-summary"],
    },
  },
});
