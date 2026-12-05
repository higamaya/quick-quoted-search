const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { Browser, detectBrowserPlatform, computeExecutablePath, install } = require("@puppeteer/browsers");
const { execFileSync } = require("child_process");

const CHROME_BUILD_ID = "157.0.8103.78";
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
      const appIndex = executablePath.indexOf(".app");
      const targetPath = appIndex !== -1 ? executablePath.slice(0, appIndex + 4) : executablePath;

      try {
        execFileSync("xattr", ["-cr", targetPath], { stdio: "inherit" });
        const remaining = execFileSync("xattr", ["-lr", targetPath], {
          encoding: "utf8",
        }).trim();
        console.log(remaining ? `Remaining xattr:\n${remaining}` : `Quarantine/xattr cleared for: ${targetPath}`);
      } catch (err) {
        console.log(`xattr check note: ${err.message}`);
      }
    }
  }

  return executablePath;
}

async function main() {
  const executablePath = await ensureChrome();

  // 第1引数に 'open' または 'run' を指定（省略時は 'run'）
  const rawArgs = process.argv.slice(2);
  const mode = rawArgs[0] === "open" || rawArgs[0] === "run" ? rawArgs[0] : "run";
  const restArgs = rawArgs[0] === "open" || rawArgs[0] === "run" ? rawArgs.slice(1) : rawArgs;

  const cypressArgs = ["cypress", mode, "--e2e", "--browser", executablePath, ...restArgs];

  console.log(`Using browser: ${executablePath}`);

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
