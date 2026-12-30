import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('avatar and brand filtering, labels, theming and no stale preview',async({page})=>{
  await page.goto('/');
  await expect(page.locator('#catalog-count')).toHaveText('4 / 4 icons');
  await page.getByRole('button',{name:'Avatars',exact:true}).click();
  await expect(page.locator('#avatar-list button')).toHaveCount(3);
  await expect(page.locator('#avatar-controls')).toBeVisible();
  await page.getByRole('button',{name:'Brands',exact:true}).click();
  await expect(page.locator('#avatar-list button')).toHaveCount(1);
  await expect(page.locator('#detail-name')).toHaveText('Synthetic mark');
  await expect(page.locator('#brand-controls')).toBeVisible();
  await expect(page.locator('#usage')).toContainText('Synthetic test artwork');
  await page.getByRole('button',{name:'Dark',exact:true}).click();
  await expect(page.locator('#preview')).toHaveAttribute('data-background','dark');
  await page.getByRole('button',{name:'Switch to dark theme'}).click();
  await expect(page.locator('#preview')).toHaveAttribute('data-background','dark');
  await page.getByRole('searchbox',{name:'Search icons'}).fill('no-result');
  await expect(page.locator('#detail-name')).toHaveText('No matching icon');
  await expect(page.getByRole('button',{name:'Download SVG'})).toBeDisabled();
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await expect(page.locator('#detail-name')).toHaveText('Synthetic mark');
});

test('brand colors, grouping, resize, SVG download, JSX copy and reset',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/');
  await page.getByRole('button',{name:'Brands',exact:true}).click();
  await expect(page.locator('#brand-width')).toHaveValue('161');
  await expect(page.locator('#brand-height')).toHaveValue('48');
  const primary=page.getByRole('textbox',{name:'Primary hex'});
  await primary.fill('#00ff00');await primary.press('Tab');
  await expect(page.locator('#preview svg g').first()).toHaveAttribute('fill','#00ff00');
  await page.getByRole('checkbox',{name:'Override text colors'}).check();
  const grouped=page.getByRole('textbox',{name:'text colors hex'});
  await grouped.fill('#ffffff');await grouped.press('Tab');
  await expect(page.getByRole('textbox',{name:'First hex'})).toBeDisabled();
  await expect(page.locator('#preview svg path').nth(3)).toHaveAttribute('fill','#ffffff');
  await expect(page.locator('#preview svg path').nth(4)).toHaveAttribute('fill','#ffffff');
  await expect(page.locator('#preview svg path').nth(1)).toHaveAttribute('fill','#001932');
  await page.locator('#brand-width').fill('322');await page.locator('#brand-width').press('Tab');
  await expect(page.locator('#brand-height')).toHaveValue('96');
  await expect(page.locator('#react-code')).toContainText('width={322}');
  await expect(page.locator('#react-code')).toContainText('textColor="#ffffff"');
  await page.getByRole('button',{name:'Copy JSX'}).click();
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toContain('textColor="#ffffff"');
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download SVG'}).click()]);
  const svg=await readFile(await download.path(),'utf8');
  expect(svg).toContain('width="322"');expect(svg).toContain('height="96"');expect(svg).toContain('fill="#ffffff"');expect(svg).toContain('TEST-FIXTURE');expect(svg).not.toContain('var(');
  await page.getByRole('checkbox',{name:'Preserve aspect ratio'}).uncheck();
  await page.locator('#brand-height').fill('100');await page.locator('#brand-height').press('Tab');
  await expect(page.locator('#react-code')).toContainText('height={100}');
  await expect(page.locator('#preview svg')).toHaveAttribute('preserveAspectRatio','xMidYMid meet');
  await page.getByRole('button',{name:'Reset',exact:true}).click();
  await expect(page.locator('#brand-width')).toHaveValue('161');await expect(primary).toHaveValue('#336699');
  await expect(page.getByRole('checkbox',{name:'Override text colors'})).not.toBeChecked();
});
test('standalone generated SVG CSS variables resolve grouped colors in the browser',async({page})=>{
  await page.goto('/');
  const markup=await page.evaluate(async()=>await (await fetch('/brands/synthetic-mark.svg')).text());
  // Trusted build fixture only, used to test inline SVG CSS inheritance, not gallery rendering.
  await page.setContent('<div id="fixture" style="--shaitanishakti-synthetic-mark-primary-color:#abcdef;--shaitanishakti-synthetic-mark-first-color:#123456;--shaitanishakti-synthetic-mark-text-color:#ffffff">'+markup+'</div>');
  expect(await page.locator('#fixture svg g').first().evaluate(el=>getComputedStyle(el).fill)).toBe('rgb(171, 205, 239)');
  expect(await page.locator('#fixture svg path').nth(3).evaluate(el=>getComputedStyle(el).fill)).toBe('rgb(255, 255, 255)');
  expect(await page.locator('#fixture svg path').nth(1).evaluate(el=>getComputedStyle(el).fill)).toBe('rgb(0, 25, 50)');
});

test('default generated brand pixels match the original fixture and mobile gallery fits',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto('/');
  await page.getByRole('button',{name:'Brands',exact:true}).click();
  await expect(page.locator('#detail-name')).toHaveText('Synthetic mark');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const source=await readFile('test/fixtures/brands/synthetic-mark.svg','utf8');
  const generated=await page.evaluate(async()=>await (await fetch('/brands/synthetic-mark.svg')).text());
  const frame=markup=>'<style>body{margin:0;background:white}svg{width:322px;height:96px;display:block}</style>'+markup;
  await page.setContent(frame(source));
  const original=await page.locator('svg').screenshot();
  await page.setContent(frame(generated));
  const output=await page.locator('svg').screenshot();
  expect(output.equals(original)).toBe(true);
});
