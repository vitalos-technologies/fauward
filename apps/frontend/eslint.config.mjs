import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    files: ["**/*.{ts,tsx}"],
    // New in the rules that come with Next.js 16. The code from before that breaks them shows as warnings.
    rules: { "react-hooks/set-state-in-effect": "warn", "react-hooks/use-memo": "warn" },
  },
  globalIgnores([".next/**", ".open-next/**", ".wrangler/**", "next-env.d.ts"]),
]);
