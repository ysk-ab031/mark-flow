import { build, context, type BuildOptions, type Plugin } from "esbuild";
import { GasPlugin } from "esbuild-gas-plugin";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "fs";
import { resolve, join } from "path";
import { exec } from "markuplint";

// esbuild-gas-plugin uses an older esbuild version internally,
// causing type incompatibility. Cast to Plugin to resolve.
// esbuild-gas-pluginは内部で古いesbuildを使用しているため、
// 型の不一致が発生する。Pluginにキャストして解決。
const gasPlugin = GasPlugin as unknown as Plugin;

const isWatch = process.argv.includes("--watch");
const skipLint = process.argv.includes("--skip-lint");
const rootDir = resolve(import.meta.dir, "..");
const srcDir = resolve(rootDir, "src");
const staticDir = resolve(rootDir, "static");
const distDir = resolve(rootDir, "dist");

// Validate HTML files with markuplint
// markuplintでHTMLファイルを検証
async function validateHtml(): Promise<boolean> {
  if (skipLint) {
    console.log("Skipping HTML validation (--skip-lint)");
    return true;
  }

  const htmlFiles = readdirSync(staticDir).filter((f) => f.endsWith(".html"));

  if (htmlFiles.length === 0) {
    console.log("No HTML files to validate");
    return true;
  }

  console.log(`Validating ${htmlFiles.length} HTML file(s)...`);

  let hasErrors = false;

  for (const file of htmlFiles) {
    const filePath = join(staticDir, file);
    const source = readFileSync(filePath, "utf-8");

    const results = await exec({
      sourceCodes: source,
      names: filePath,
      locale: "ja",
      config: resolve(rootDir, ".markuplintrc.json"),
    });

    for (const result of results) {
      if (result.violations.length > 0) {
        hasErrors = true;
        console.error(`\n${file}:`);
        for (const violation of result.violations) {
          const severity = violation.severity === "error" ? "ERROR" : "WARNING";
          console.error(
            `  [${severity}] Line ${violation.line}:${violation.col} - ${violation.message} (${violation.ruleId})`
          );
        }
      }
    }
  }

  if (hasErrors) {
    console.error("\nHTML validation failed!");
    return false;
  }

  console.log("HTML validation passed!");
  return true;
}

// Clean dist directory
if (existsSync(distDir)) {
  rmSync(distDir, { recursive: true });
}
mkdirSync(distDir, { recursive: true });

// Copy static files to dist
if (existsSync(staticDir)) {
  cpSync(staticDir, distDir, { recursive: true });
  console.log("Copied static files to dist/");
}

const buildOptions: BuildOptions = {
  entryPoints: [resolve(srcDir, "main.ts")],
  bundle: true,
  outfile: resolve(distDir, "Code.js"),
  format: "iife",
  target: "es2020",
  charset: "utf8",
  plugins: [gasPlugin],
};

async function runBuild() {
  // Validate HTML first
  const isValid = await validateHtml();
  if (!isValid && !isWatch) {
    process.exit(1);
  }

  if (isWatch) {
    const ctx = await context(buildOptions);
    await ctx.watch();
    console.log("Watching for changes...");
  } else {
    await build(buildOptions);
    console.log("Build complete!");
  }
}

runBuild().catch((err) => {
  console.error(err);
  process.exit(1);
});
