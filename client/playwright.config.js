import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'e2e',use:{baseURL:process.env.BASE_URL||'http://localhost:5173'},
 webServer:process.env.BASE_URL?undefined:[{command:'npm --prefix ../server start',port:8080,reuseExistingServer:true},{command:'npm run dev',port:5173,reuseExistingServer:true}]});
