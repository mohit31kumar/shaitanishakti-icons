const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
let catalog = [], selected = null, activeTag = '', timer;
const size = $('size'), color = $('color');
const defaultColor = value => value === 'dark' ? '#dcecdf' : '#1e3932';
function theme(value) {
  const previous = document.documentElement.dataset.theme || 'light';
  if (color.value === defaultColor(previous)) color.value = defaultColor(value);
  document.documentElement.dataset.theme = value;
  $('theme').textContent = value === 'dark' ? '☀' : '☾';
  $('theme').setAttribute('aria-label', 'Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' theme');
  try { localStorage.setItem('icons-theme',value); } catch {}
  renderDetail();
}
let initial = 'light'; try { initial = localStorage.getItem('icons-theme') || 'light'; } catch {}
theme(initial === 'dark' ? 'dark' : 'light');
$('theme').addEventListener('click',()=>theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
function svg(avatar, extent, hue) {
  const el = document.createElementNS(NS,'svg');
  for (const [k,v] of Object.entries({xmlns:NS,viewBox:avatar.viewBox,fill:'currentColor',width:extent,height:extent, 'aria-hidden':'true'})) el.setAttribute(k,v);
  el.style.color = hue;
  for (const path of avatar.paths) {
    const p = document.createElementNS(NS,'path');
    p.setAttribute('d',path.d); if (path.fillRule) p.setAttribute('fill-rule',path.fillRule);
    el.append(p);
  }
  return el;
}
function showToast(message) { $('toast').textContent=message; $('toast').hidden=false; clearTimeout(timer); timer=setTimeout(()=>$('toast').hidden=true,2400); }
async function copy(value) {
  try { await navigator.clipboard.writeText(value); showToast('Copied to clipboard'); }
  catch { const ta=document.createElement('textarea'); ta.value=value; ta.style.position='fixed'; ta.style.opacity='0'; document.body.append(ta); ta.select(); try { showToast(document.execCommand('copy')?'Copied to clipboard':'Copy not available'); } finally { ta.remove(); } }
}
const reactSnippet = () => selected ? "import { " + selected.component + " } from '@shaitanishakti/icons';\n\n<" + selected.component + " size={" + size.value + "} color=\"" + color.value + "\" />" : '';
function exportSvg() {
  const node = svg(selected,size.value,color.value);
  node.removeAttribute('style');
  node.setAttribute('fill',color.value);
  node.removeAttribute('aria-hidden');
  const title = document.createElementNS(NS,'title'); title.textContent=selected.name;
  node.prepend(title);
  const desc = document.createElementNS(NS,'desc');
  desc.textContent = 'Artwork credit: ' + selected.credit + ' (https://github.com/' + selected.github + '). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Color and size modified.';
  node.append(desc);
  return new XMLSerializer().serializeToString(node);
}
function renderDetail() {
  if(!selected) return;
  $('detail-name').textContent=selected.name;
  $('profile-link').href='https://github.com/'+selected.github;
  $('preview').replaceChildren(svg(selected,size.value,color.value));
  $('size-value').textContent=size.value+' px';
  $('color-value').textContent=color.value;
  $('react-code').textContent=reactSnippet();
  const link=document.createElement('a'); link.href='https://creativecommons.org/licenses/by/4.0/'; link.textContent='CC BY 4.0';
  $('credit').replaceChildren(document.createTextNode('Artwork by '+selected.credit+' · '),link,document.createTextNode(selected.aiAssisted?' · AI-assisted':''));
}
function renderTags() {
  const tags=['',...new Set(catalog.flatMap(avatar=>avatar.tags))];
  $('tags').replaceChildren(...tags.map(tag=>{const b=document.createElement('button'); b.className='tag'+(tag===activeTag?' active':''); b.textContent=tag||'All'; b.setAttribute('aria-pressed',String(tag===activeTag)); b.addEventListener('click',()=>{activeTag=tag;renderTags();renderList()}); return b}));
}
function renderList() {
  const query=$('search').value.trim().toLowerCase();
  $('clear').hidden=!query;
  const filtered=catalog.filter(a=>(!activeTag||a.tags.includes(activeTag))&&[a.name,a.github,a.slug,...a.tags].join(' ').toLowerCase().includes(query));
  $('catalog-count').textContent=filtered.length+' / '+catalog.length+' '+(catalog.length===1?'avatar':'avatars');
  if (!filtered.length) { const p=document.createElement('p');p.className='empty';p.textContent='No matching avatars. Try a different search.';$('avatar-list').replaceChildren(p);return; }
  if (!filtered.includes(selected)) { selected=filtered[0];renderDetail(); }
  $('avatar-list').replaceChildren(...filtered.map(a=>{
    const b=document.createElement('button');b.className='avatar-card'+(a===selected?' active':'');b.setAttribute('aria-pressed',String(a===selected));b.setAttribute('aria-label','Preview '+a.name);
    const thumb=document.createElement('span');thumb.className='avatar-thumb';thumb.append(svg(a,86,'inherit'));
    const name=document.createElement('strong');name.textContent=a.name;const user=document.createElement('small');user.textContent='@'+a.github;
    b.append(thumb,name,user);b.addEventListener('click',()=>{selected=a;renderDetail();renderList()});return b;
  }));
}
$('search').addEventListener('input',renderList);
$('clear').addEventListener('click',()=>{$('search').value='';renderList();$('search').focus()});
size.addEventListener('input',renderDetail); color.addEventListener('input',renderDetail);
$('reset').addEventListener('click',()=>{size.value='128';color.value=defaultColor(document.documentElement.dataset.theme);renderDetail()});
$('install').addEventListener('click',()=>copy('npm install @shaitanishakti/icons'));
$('copy-react').addEventListener('click',()=>{if(selected)copy(reactSnippet())});
$('copy-svg').addEventListener('click',()=>{if(selected)copy(exportSvg())});
$('download').addEventListener('click',()=>{if(!selected)return;const url=URL.createObjectURL(new Blob([exportSvg()],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=selected.slug+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)});
for(const id of ['copy-react','copy-svg','download'])$(id).disabled=true;
try {
  const response=await fetch('./catalog.json');
  if(!response.ok) throw Error('Catalog not available');
  catalog=await response.json();
  selected=catalog[0];
  if(!selected) throw Error('Catalog empty');
  for(const id of ['copy-react','copy-svg','download'])$(id).disabled=false;
  renderTags();renderList();renderDetail();
} catch (error) {
  $('avatar-list').textContent='Unable to load avatars. Please reload or browse the GitHub repository.';
  $('catalog-count').textContent='Catalog unavailable';
}
