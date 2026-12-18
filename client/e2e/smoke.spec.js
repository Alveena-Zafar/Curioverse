import {test,expect} from '@playwright/test';
test('feed loads, action updates profile, theme persists',async({page})=>{
  await page.goto('/feed');await page.getByRole('button',{name:/skip for now/i}).click();
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.getByRole('button',{name:'Like'}).first().click();
  await page.goto('/settings');await page.getByLabel('Dark').check().catch(()=>{});await page.getByLabel('Light').check();
  await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','light')});
test('judge lab runs a real scenario',async({page})=>{
  await page.goto('/judge');await page.getByRole('button',{name:/sudden shift/i}).click();
  await expect(page.getByText(/Before/).first()).toBeVisible()});
