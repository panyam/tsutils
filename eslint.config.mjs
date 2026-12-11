// eslint 9 flat config. It keeps the rules the old .eslintrc.json set: typescript-eslint's
// recommended set, prettier through eslint-plugin-prettier, and the same overrides.
import tseslint from "typescript-eslint";
import prettierRecommended from "eslint-plugin-prettier/recommended";

export default tseslint.config(
  { ignores: ["node_modules/", "dist/", "lib/", "coverage/"] },
  {
    files: ["src/**/*.ts"],
    extends: [...tseslint.configs.recommended, prettierRecommended],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "module",
    },
    rules: {
      "prettier/prettier": "error",
      "@typescript-eslint/no-var-requires": "off",
      "@typescript-eslint/no-use-before-define": "off",
      "@typescript-eslint/no-namespace": "off",
      // A base-class hook that ignores its argument names it with a leading underscore.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
);
