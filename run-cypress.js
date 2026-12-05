const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { Browser, detectBrowserPlatform, computeExecutablePath, install } = require("@puppeteer/browsers");
const { execFileSync } = require("child_process");

const CHROME_BUILD_ID = "117.0.5938.149";
const CACHE_DIR = path.resolve(__dirname, "chrome");

async function ensureChrome() {
  const platform = detectBrowserPlatform();
  if (!platform) {
    console.error(`未対応のOS/アーキテクチャです: ${process.platform} (${process.arch})`);
    process.exit(1);
  }

  const browserOptions = {
    browser: Browser.CHROME,
    buildId: CHROME_BUILD_ID,
    cacheDir: CACHE_DIR,
    platform,
  };

  let executablePath = computeExecutablePath(browserOptions);

  if (!fs.existsSync(executablePath)) {
    console.log(`Chrome for Testing (${CHROME_BUILD_ID} / ${platform}) をダウンロードしています...`);
    const installed = await install(browserOptions);
    executablePath = installed.executablePath;

    if (process.platform === "darwin") {
      try {
        execFileSync("xattr", ["-dr", "com.apple.quarantine", executablePath], { stdio: "ignore" });
      } catch (_) {
        // 失敗しても続行
      }
    }
  }

  return executablePath;
}

async function main() {
  const isMac = process.platform === "darwin";
  const browserArg = isMac ? "electron" : await ensureChrome();

  const rawArgs = process.argv.slice(2);
  const mode = rawArgs[0] === "open" || rawArgs[0] === "run" ? rawArgs[0] : "run";
  const restArgs = rawArgs[0] === "open" || rawArgs[0] === "run" ? rawArgs.slice(1) : rawArgs;

  const cypressArgs = ["cypress", mode, "--e2e", "--browser", browserArg, ...restArgs];

  console.log(`Using browser: ${browserArg}`);

  const result = spawnSync("npx", cypressArgs, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  process.exit(result.status ?? 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
