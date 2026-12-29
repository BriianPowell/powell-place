import { expect, type Locator, type Page, test } from '@playwright/test'

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected the desktop element to be visible')
  return box
}

async function drag(
  page: Page,
  shortcut: Locator,
  points: Array<{ x: number; y: number }>
) {
  const { x, y } = await boxOf(shortcut)
  await page.mouse.move(x + 14, y + 14)
  await page.mouse.down()
  for (const point of points) {
    await page.mouse.move(point.x, point.y, { steps: 10 })
  }
  await page.mouse.up()
}

test('shortcuts snap back over the browser but can cross it to reach wallpaper', async ({
  page,
}) => {
  await page.goto('/about')
  const browser = page.getByRole('application')
  const explorer = page.getByRole('button', {
    name: 'Internet Explorer',
    exact: true,
  })
  const properties = page.getByRole('button', { name: 'Display Properties' })
  await expect(explorer).toBeVisible()
  await expect(properties).toBeVisible()

  const windowBox = await boxOf(browser)
  const inside = {
    x: windowBox.x + windowBox.width / 2,
    y: windowBox.y + windowBox.height / 2,
  }
  const explorerStart = await boxOf(explorer)
  const propertiesStart = await boxOf(properties)

  await drag(page, explorer, [inside])
  await expect.poll(() => boxOf(explorer)).toEqual(explorerStart)
  await drag(page, properties, [inside])
  await expect.poll(() => boxOf(properties)).toEqual(propertiesStart)
  await expect(
    page.getByRole('dialog', { name: 'Display Properties' })
  ).toBeHidden()

  // The pointer crosses the browser, then releases on the wallpaper to its right.
  const wallpaper = { x: 1360, y: 40 }
  await drag(page, explorer, [inside, wallpaper])
  await expect
    .poll(() => boxOf(explorer))
    .toMatchObject({ x: wallpaper.x - 14, y: wallpaper.y - 14 })
  const moved = await boxOf(explorer)

  await drag(page, explorer, [inside])
  await expect.poll(() => boxOf(explorer)).toEqual(moved)
})

test('Close removes the browser from the taskbar and Explorer reopens it', async ({
  page,
}) => {
  await page.goto('/about')
  const browser = page.getByRole('application')
  const taskbar = page.getByRole('contentinfo', { name: 'Taskbar' })
  const taskbarBrowser = taskbar.getByRole('button', {
    name: /(?:Show|Restore) browser/,
  })
  const explorer = page.getByRole('button', {
    name: 'Internet Explorer',
    exact: true,
  })

  await browser.getByRole('button', { name: 'Minimize to taskbar' }).click()
  await expect(browser).toBeHidden()
  await expect(taskbarBrowser).toBeVisible()
  await taskbarBrowser.click()

  await browser.getByRole('button', { name: 'Maximize browser window' }).click()
  await expect(explorer).toBeHidden()
  await browser
    .getByRole('button', { name: 'Close browser window' })
    .press('Enter')
  await expect(browser).toBeHidden()
  await expect(taskbarBrowser).toHaveCount(0)
  await expect(explorer).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(browser).toBeFocused()
  await expect(taskbarBrowser).toBeVisible()
  await expect(page).toHaveURL(/\/about$/)
})

test('the taskbar shortcut restores or reopens Internet Explorer', async ({
  page,
}) => {
  await page.goto('/about')
  const browser = page.getByRole('application')
  const taskbar = page.getByRole('contentinfo', { name: 'Taskbar' })
  const start = taskbar.getByRole('button', { name: /^Start/ })
  const launch = taskbar.getByRole('button', { name: 'Open Internet Explorer' })
  const runningApp = taskbar.getByRole('button', {
    name: /(?:Show|Restore) browser/,
  })
  await expect(launch).toBeVisible()
  expect((await boxOf(start)).x).toBeLessThan((await boxOf(launch)).x)
  expect((await boxOf(launch)).x).toBeLessThan((await boxOf(runningApp)).x)

  await browser.getByRole('button', { name: 'Minimize to taskbar' }).click()
  await expect(browser).toBeHidden()
  await launch.click()
  await expect(browser).toBeVisible()

  await browser.getByRole('button', { name: 'Close browser window' }).click()
  await expect(runningApp).toHaveCount(0)
  await launch.press('Enter')
  await expect(browser).toBeVisible()
  await expect(runningApp).toBeVisible()
  await expect(page).toHaveURL(/\/about$/)
})

test('Display Properties uses the browser title bar and close-button sizing', async ({
  page,
}) => {
  await page.goto('/about')
  await page
    .getByRole('button', { name: 'Display Properties', exact: true })
    .click()

  const browser = page.getByRole('application')
  const dialog = page.getByRole('dialog', { name: 'Display Properties' })
  const browserBar = browser.locator('.win98-titlebar')
  const dialogBar = dialog.locator('.win98-titlebar')
  const browserClose = browser.getByRole('button', {
    name: 'Close browser window',
  })
  const dialogClose = dialog.getByRole('button', {
    name: 'Close Display Properties',
  })

  for (const property of ['height', 'padding', 'font-size', 'line-height']) {
    const expected = await browserBar.evaluate(
      (bar, name) => getComputedStyle(bar).getPropertyValue(name),
      property
    )
    await expect(dialogBar).toHaveCSS(property, expected)
  }
  for (const property of ['width', 'height', 'border-color', 'box-shadow']) {
    const expected = await browserClose.evaluate(
      (button, name) => getComputedStyle(button).getPropertyValue(name),
      property
    )
    await expect(dialogClose).toHaveCSS(property, expected)
  }
  const maskOf = (button: Locator) =>
    button.evaluate(
      (element) => getComputedStyle(element, '::before').maskImage
    )
  const browserGlyph = await maskOf(browserClose)
  expect(browserGlyph).toContain('data:image/svg+xml')
  expect(await maskOf(dialogClose)).toBe(browserGlyph)
})

test('the Explorer icon stays transparent in light and dark mode', async ({
  page,
}) => {
  await page.goto('/about')
  const icon = page
    .getByRole('button', { name: 'Internet Explorer', exact: true })
    .locator('img')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect(icon).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(icon).toHaveCSS('box-shadow', 'none')
  }
})

test('the Explorer icon keeps a transparent outline in forced dark colors', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Verify Chromium forced-color emulation'
  )
  await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' })
  await page.goto('/about')

  const shortcut = page.getByRole('button', {
    name: 'Internet Explorer',
    exact: true,
  })
  const icon = shortcut.locator('img')
  await expect(icon).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(icon).toHaveCSS('filter', /drop-shadow/)
  await expect(shortcut).toHaveCSS('forced-color-adjust', 'auto')
})
