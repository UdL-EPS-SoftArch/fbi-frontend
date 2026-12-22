import { Given, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';

const CONTROLS = 'button, [data-slot="button"], [data-slot="input"], [data-slot="card"]';

Given('I prefer reduced motion', async function () {
  await this.page.emulateMedia({ reducedMotion: 'reduce' });
});

Then('the page should use the dark arcade palette', async function () {
  await expect(this.page.locator('body')).toHaveCSS('background-color', 'rgb(11, 8, 32)');
  await expect(this.page.locator('body')).toHaveCSS('color', 'rgb(244, 241, 255)');
});

Then('headings and controls should use the pixel font', async function () {
  const pixel = /Press.?Start.?2P/i;
  await expect(this.page.locator('main').locator('h1, [data-slot="card-title"]').first()).toHaveCSS('font-family', pixel);
  await expect(this.page.locator('main button:not([role])').first()).toHaveCSS('font-family', pixel);
});

Then('body text should use the terminal font', async function () {
  await expect(this.page.locator('body')).toHaveCSS('font-family', /VT323/i);
});

Then('buttons, fields and cards should have square corners', async function () {
  await expect(this.page.locator('main [data-slot="input"]').first()).toBeVisible();
  const rounded = await this.page.locator(CONTROLS).evaluateAll((elements: Element[]) =>
    elements.filter((element) => getComputedStyle(element).borderRadius !== '0px').map((element) => element.outerHTML));
  expect(rounded).toEqual([]);
});

// WCAG 2.x: 4.5:1 for normal text, measured against the nearest painted background.
Then('all visible text should meet the AA contrast ratio', async function () {
  await expect(this.page.getByRole('link', { name: 'Login', exact: true })).toBeVisible();
  const failures = await this.page.evaluate(() => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    // Painting the colour converts any CSS colour syntax to RGBA.
    const rgba = (colour: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    const luminance = (colour: number[]) => {
      const [r, g, b] = colour.slice(0, 3).map((value) => {
        const channel = value / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const background = (element: Element | null): number[] => {
      if (!element) return rgba('#0b0820');
      const colour = rgba(getComputedStyle(element).backgroundColor);
      return colour[3] === 255 ? colour : background(element.parentElement);
    };

    return Array.from(document.querySelectorAll('header *, main *, footer *'))
      .filter((element) => Array.from(element.childNodes)
        .some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim()))
      .filter((element) => element.getClientRects().length > 0 && !element.closest(':disabled'))
      .map((element) => {
        const [light, dark] = [luminance(rgba(getComputedStyle(element).color)), luminance(background(element))]
          .sort((a, b) => b - a);
        return { text: element.textContent!.trim(), ratio: (light + 0.05) / (dark + 0.05) };
      })
      .filter(({ ratio }) => ratio < 4.5);
  });
  expect(failures).toEqual([]);
});

Then(/^the link "([^"]*)" should have dark text on the accent colour$/, async function (name: string) {
  // The site header's button: the home page has its own, highlighted, call to action.
  const link = this.page.getByRole('banner').getByRole('link', { name, exact: true });
  await expect(link).toHaveCSS('background-color', 'rgb(255, 61, 139)');
  await expect(link).toHaveCSS('color', 'rgb(26, 18, 69)');
});

Then('nothing on the page should be animated', async function () {
  await expect(this.page.locator('main button:not([role])').first()).toBeVisible();
  const moving = await this.page.locator('body *').evaluateAll((elements: Element[]) =>
    elements.filter((element) => {
      const style = getComputedStyle(element);
      return style.animationName !== 'none' || style.transitionDuration.split(', ').some((value) => value !== '0s');
    }).map((element) => element.tagName));
  expect(moving).toEqual([]);
});

Then('the page should not scroll horizontally', async function () {
  await expect(this.page.getByRole('heading').or(this.page.locator('[data-slot="card-title"]')).first()).toBeVisible();
  const overflow = await this.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
