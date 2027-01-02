import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { DeployDrishti, DeployDrishtiMark } from '@shaitanishakti/icons';
import { DeployDrishti as direct } from '@shaitanishakti/icons/brands/deploy-drishti';
const require=createRequire(import.meta.url);

test('DeployDrishti exports paired independently recolorable brand artworks',()=>{
  assert.equal(DeployDrishti,direct);
  const render=(component,props)=>renderToStaticMarkup(createElement(component,props));
  const props={width:240,symbolColor:'#e2a0ae',signalColor:'#78d5a6',deployColor:'#ffffff',drishtiColor:'#dddddd',textColor:'#f6eeee'};
  const logo=render(DeployDrishti,props);
  assert.equal(logo,render(require('@shaitanishakti/icons').DeployDrishti,props));
  assert.match(logo,/aria-label="DeployDrishti"/);
  assert.match(logo,/fill="#e2a0ae"/);
  assert.match(logo,/fill="#78d5a6"/);
  assert.equal((logo.match(/fill="#f6eeee"/g)||[]).length,2);
  assert.doesNotMatch(logo, /fill="#(?:ffffff|dddddd)"/);
  const mark=render(DeployDrishtiMark,{size:32,symbolColor:'#e2a0ae',signalColor:'#78d5a6'});
  assert.match(mark,/width="32"/);
  assert.match(mark,/height="32"/);
  assert.match(mark,/fill="#e2a0ae"/);
  assert.match(mark,/fill="#78d5a6"/);
  for(const slug of ['deploy-drishti','deploy-drishti-mark']){
    const src=readFileSync(require.resolve('@shaitanishakti/icons/brands/'+slug+'.svg'),'utf8');
    assert.match(src,/DeployDrishti brand permission/);
    assert.match(src,/--shaitanishakti-/);
  }
});
