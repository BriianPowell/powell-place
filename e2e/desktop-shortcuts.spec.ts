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
  const explorer = page.getByRole('button', { name: 'Internet Explorer' })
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

test('the Explorer image keeps its backdrop in forced dark colors', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Verify Chromium forced-color emulation'
  )
  await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' })
  await page.goto('/about')

  const shortcut = page.getByRole('button', { name: 'Internet Explorer' })
  await expect(shortcut.locator('img')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)'
  )
  await expect(shortcut).toHaveCSS('forced-color-adjust', 'auto')
})
