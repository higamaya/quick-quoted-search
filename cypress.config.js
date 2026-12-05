const { defineConfig } = require("cypress");

module.exports = defineConfig({
  projectId: "dvbeep",
  chromeWebSecurity: false,
  numTestsKeptInMemory: 100,
  e2e: {
    setupNodeEvents(on, config) {
      require("@cypress/code-coverage/task")(on, config);
      on("file:preprocessor", require("@cypress/code-coverage/use-babelrc"));
      on("before:browser:launch", (browser = {}, launchOptions) => {
        if (browser.family === "chromium") {
          if (process.platform === "darwin") {
            launchOptions.args.push("--disable-gpu");
            launchOptions.args.push("--no-sandbox");
          }
        }
        return launchOptions;
      });
      return config;
    },
    env: {
      codeCoverage: {
        exclude: ["cypress/**/*.js"],
      },
    },
  },
});
