const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

'use strict';

// Concept/demo content. Replace with the restaurant's verified menu before launch.
const initialDishes = window.DENIZ_SAMPLE_MENU;
let dishes = DenizData.live ? [] : initialDishes;
const categories = {
  wrap:{fr:'SANDWICHS & DÜRÜMS',en:'WRAPS & SANDWICHES'},
  plate:{fr:'GRILLADES',en:'GRILL PLATES'},
  veggie:{fr:'VÉGÉTARIEN',en:'VEGETARIAN'},
  sweet:{fr:'DOUCEURS',en:'SWEETS'}, drink:{fr:'BOISSONS',en:'DRINKS'}
};
let lang = 'fr';
let category = 'all';
let search = '';
const q = selector => document.querySelector(selector);
const menuGrid = q('#menuGrid');
const menuEmpty = q('#menuEmpty');
const filterTabs = q('#filterTabs');
const menuSearch = q('#menuSearch');
const dishModal = q('#dishModal');

function renderMenu(){
  const filtered = dishes.filter(d =>
    (category==='all' || d.category===category) &&
    (d.name[lang]+' '+d.description[lang]+' '+categories[d.category][lang]).toLocaleLowerCase(lang).includes(search)
  );
  menuGrid.innerHTML = filtered.map(d => `
    <article class="dish-card">
      <div class="dish-image"><img loading="lazy" src="${esc(d.image)}" alt="${esc(d.name[lang])} — photographie d'illustration" style="object-position:${esc(d.position)}" referrerpolicy="no-referrer"></div>
      <div class="dish-badge">${esc(d.tag?.[lang]||'DENIZ')}</div>
      <div class="dish-body">
        <div class="dish-topline">${categories[d.category][lang]}</div>
        <h3 class="dish-title">${esc(d.name[lang])}</h3>
        <p class="dish-description">${esc(d.description[lang])}</p>
        <div class="dish-footer">
          <span class="dish-hint">${Number(d.price).toFixed(2)+' CHF'}</span>
          <button class="dish-detail" type="button" data-dish-id="${esc(d.id)}" aria-label="${lang==='fr'?'Voir les détails de ':'View details for '}${esc(d.name[lang])}">${lang==='fr'?'DÉCOUVRIR':'DETAILS'} <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </article>`).join('');
  menuEmpty.hidden = filtered.length !== 0;
  menuGrid.querySelectorAll('[data-dish-id]').forEach(button => button.addEventListener('click', () => openDish(button.dataset.dishId)));
}
function changeLanguage(){
  lang = lang==='fr'?'en':'fr';
  document.documentElement.lang=lang;
  document.title=lang==='fr'?'Deniz Kebab — Le feu, le goût':'Deniz Kebab — Fire made food';
  document.querySelectorAll('[data-fr][data-en]').forEach(el => {el.innerHTML=el.getAttribute('data-'+lang);});
  const switcher=q('#languageToggle');
  switcher.innerHTML=lang.toUpperCase()+' <span class="chevron">⌄</span>';
  switcher.setAttribute('aria-label',lang==='fr'?'Switch language to English':'Changer la langue en français');
  menuSearch.placeholder=lang==='fr'?'Rechercher un plat...':'Search dishes...';
  menuSearch.setAttribute('aria-label',lang==='fr'?'Rechercher dans la carte':'Search the menu');
  q('#mobileToggle').setAttribute('aria-label',lang==='fr'?'Ouvrir le menu':'Open menu');
  q('#modalClose').setAttribute('aria-label',lang==='fr'?'Fermer':'Close');
  q('#modalWarning').textContent=lang==='fr'?'Illustration uniquement. Ingrédients et allergènes à confirmer auprès du restaurant.':'Concept preview only. Confirm ingredients and allergens with the restaurant.';
  renderMenu();
}
function openDish(id){
  const d=dishes.find(d=>d.id===id);
  if(!d)return;
  q('#modalImage').src=d.image.replace('w=900','w=1200');
  q('#modalImage').alt=d.name[lang]+' — '+(lang==='fr'?'photo illustrative':'illustrative photo');
  q('#modalTitle').textContent=d.name[lang];
  q('#modalCategory').textContent=categories[d.category][lang];
  q('#modalDescription').textContent=d.description[lang];
  if(typeof dishModal.showModal==='function')dishModal.showModal();
  else dishModal.setAttribute('open','');
}
q('#languageToggle').addEventListener('click',changeLanguage);
filterTabs.addEventListener('click',e=>{
  const button=e.target.closest('[data-category]'); if(!button)return;
  category=button.dataset.category;
  filterTabs.querySelectorAll('[data-category]').forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));});
  renderMenu();
});
menuSearch.addEventListener('input',e=>{search=e.target.value.trim().toLocaleLowerCase(lang);renderMenu();});
q('#modalClose').addEventListener('click',()=>dishModal.close());
q('#modalDone').addEventListener('click',()=>dishModal.close());
dishModal.addEventListener('click',e=>{if(e.target===dishModal)dishModal.close();});
const mobileToggle=q('#mobileToggle'),mobileNav=q('#mobileNav');
mobileToggle.addEventListener('click',()=>{
  const open=mobileToggle.getAttribute('aria-expanded')!=='true';
  mobileToggle.setAttribute('aria-expanded',String(open));mobileNav.hidden=!open;
});
mobileNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mobileToggle.setAttribute('aria-expanded','false');mobileNav.hidden=true;}));
renderMenu();
DenizData.menu().then(rows=>{dishes=rows;renderMenu()}).catch(()=>{if(DenizData.live){dishes=[];renderMenu();menuEmpty.textContent='Menu indisponible / Menu unavailable';}});
