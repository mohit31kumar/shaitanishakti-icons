import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./test/site',testMatch:'**/*.spec.mjs',workers:1,
  use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',headless:true,
    launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}},
  webServer:{command:'node test/site/server.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:30000},
  reporter:'list'
});
