'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const query = $('#query'), people = $('#people'), lead = $('#lead');
const hero = [...lead.children], all = [...hero, ...people.children];
const detail = $('#detail'), sharing = $('#sharing');
const normal = input => input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const names = new Intl.Collator('en',{sensitivity:'base'});
let browsing = location.hash === '#directory', results = all;
let selected, pageHash='', restoreFocus;
const nameOf = article => article.querySelector('.person').textContent;
const company = article => article.querySelector('.company')?.textContent || 'zzzz';
function display(){
  const search = normal(query.value);
  const full = !!search || browsing;
  const terms = search.split(/\s+/);
  const order = $('#order').value;
  const ordered = all.filter(item => full || !hero.includes(item)).filter(item => {
    const words = normal(item.dataset.terms);
    return terms.every(term => words.includes(term));
  }).sort((a,b) => {
    if(order==='followers'){
      const delta=Number(b.dataset.followers||-1)-Number(a.dataset.followers||-1);
      if(delta) return delta;
    }
    if(order==='company'){
      const first = names.compare(company(a),company(b));
      if(first) return first;
    }
    return (order==='za'?-1:1)*names.compare(nameOf(a),nameOf(b));
  });
  if (!full) lead.replaceChildren(...hero);
  else lead.replaceChildren();
  lead.hidden = full;
  people.replaceChildren(...ordered);
  results = full ? ordered : [...hero,...ordered];
  const quantity = ordered.length+' '+(ordered.length===1?'person':'people');
  $('#count').textContent=quantity;
  $('#dir-title').textContent=search?'Search results':full?'All profiles':'More profiles';
  $('#heading').hidden=full;
  document.body.classList.toggle('browsing',full);
  $('.all-link').textContent=full?'Back':'Search';
  $('.all-link').setAttribute('aria-label',full?'Back to featured profiles':'Search all 86 profiles');
  $('.all-link').href=full?'#browse':'#directory';
  $('.blank').hidden=!!ordered.length;
  $('.clear').hidden=!query.value;
  $('#announce').textContent=search?quantity+' found':(full?'All 86 profiles':'2 featured and 84 more profiles');
}
function browse(full){
  browsing=full;query.value='';display();
  history.replaceState(null,'',full?'#directory':'#browse');
  const target = full ? $('#directory') : $('#browse');
  target.focus({preventScroll:true});
  target.scrollIntoView();
}
$('.all-link').addEventListener('click',event=>{
  event.preventDefault();browse(!document.body.classList.contains('browsing'));
  if(browsing) query.focus({preventScroll:true});
});
query.addEventListener('input',display);
$('#order').addEventListener('change',display);
for (const button of $$('.clear,.reset')) button.onclick=()=>{query.value='';display();query.focus()};
for (const target of ['grid','list']) $('#'+target).onclick=()=>{
  people.classList.toggle('compact',target==='list');
  $('#grid').setAttribute('aria-pressed',target==='grid');
  $('#list').setAttribute('aria-pressed',target==='list');
};
function show(card,write=true){
  selected=card;
  const portrait=card.querySelector('.photo').cloneNode(true);
  portrait.querySelector('.plus').remove();
  const image=portrait.querySelector('img');
  if (image) image.loading='eager';
  const heading=document.createElement('h2');
  heading.id='pname';heading.textContent=nameOf(card);
  const row=document.createElement('div');row.className='person-head';
  row.dataset.key=card.dataset.key;
  row.append(portrait,heading);
  $('#content').replaceChildren(row,card.querySelector('.record').cloneNode(true));
  if(write) history.replaceState(null,'','#profile/'+card.dataset.key);
  const at=results.indexOf(card);
  $('.prev').disabled=at<=0;
  $('.next').disabled=at<0 || at===results.length-1;
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
  detail.querySelector('.dismiss').focus({preventScroll:true});
  $('#announce').textContent='Profile for '+nameOf(card);
}
for(const card of all){
  card.querySelector('summary').onclick=event=>{
    if(typeof detail.showModal!=='function')return;
    event.preventDefault();
    restoreFocus=event.currentTarget;
    pageHash=location.hash;
    show(card);
  };
}
$('.prev').onclick=()=>show(results[results.indexOf(selected)-1]);
$('.next').onclick=()=>show(results[results.indexOf(selected)+1]);
function dismiss(dialog){
  dialog.close();
  if(dialog!==detail)return;
  if(location.hash.startsWith('#profile/')) history.replaceState(null,'',pageHash||location.pathname+location.search);
  if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});
  restoreFocus=undefined;
  $('#content').replaceChildren();
}
for (const dialog of $$('dialog')){
  dialog.querySelector('.dismiss').onclick=()=>dismiss(dialog);
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss(dialog)});
  dialog.addEventListener('click',ev=>{
    if(ev.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dismiss(dialog);
  });
}
for(const about of $$('.about'))about.onclick=()=>{$('#info').showModal();$('#info').scrollTop=0};
function share(profile){
  const local=location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  const link=new URL(location.href);link.search='';link.hash=profile?'profile/'+selected.dataset.key:'';
  $('#share-heading').textContent=profile?'Share this profile':'Share this list';
  $('#share-text').textContent=local?'This is a local preview. Public links will be available after publication.':profile?nameOf(selected):'Early Minecraft Server Founders';
  $('#url').hidden=$('#copy').hidden=local;
  $('#url').value=local?'':link.href;
  $('#copy-status').textContent='';
  sharing.showModal();
}
$('.share').onclick=()=>share(false);
$('.copy').onclick=()=>share(true);
$('#copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('#url').value);
    $('#copy-status').textContent='Link copied';
  }catch{
    $('#url').select();$('#copy-status').textContent='Select Copy from your browser menu.';
  }
};
function route(){
  const token=location.hash.slice(9);
  const match=location.hash.startsWith('#profile/') && all.find(c=>c.dataset.key===token);
  if(match){
    if(!results.includes(match)){query.value='';display()}
    show(match,false);
  }else if (detail.open)dismiss(detail);
  if(location.hash==='#directory')browse(true);
}
display();route();
window.addEventListener('hashchange',route);
