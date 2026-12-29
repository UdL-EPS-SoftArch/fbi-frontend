import { When, Then, DataTable } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const APP = 'http://localhost:3000';

When('I log out', async function () {
  await this.page.getByRole('button', { name: 'Log out', exact: true }).click();
  // The logout is a full page load, which ends on the home page.
  await expect(this.page).toHaveURL(`${APP}/`);
});

When('I press the browser Back button', async function () {
  await this.page.goBack();
});

Then('these pages should be answered with {string}:', async function (directive: string, table: DataTable) {
  for (const [path] of table.raw()) {
    const response = await this.page.context().request.get(`${APP}${path.trim()}`, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['cache-control'], path).toContain(directive);
  }
});

// A real browser may keep a page it left in memory and show it again; the test browser never does,
// so the event it would send is sent by hand.
When("the browser restores the page from its memory", async function () {
  // The page only listens for the event once React has started, which can be after its "load" event.
  // This button appears at that moment: it is never in the HTML sent by the server.
  await expect(this.page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
  await this.page.evaluate(() => {
    (window as unknown as { restoredMarker: boolean }).restoredMarker = true;
  });
  await Promise.all([
    this.page.waitForEvent('load'),
    this.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))),
  ]);
});

Then('the page should be loaded again', async function () {
  expect(await this.page.evaluate(() => (window as unknown as { restoredMarker?: boolean }).restoredMarker)).toBeUndefined();
});
