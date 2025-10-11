import { test } from '@playwright/test';

test('viteで作っているreactアプリのテストをplaywrightで', async ({ page }) => {
  await page.goto('http://localhost:5173/');

  // Click the get started link.
  await page.getByRole('button', { name: 'タスクを追加する' }).click();

});