'use strict';
// The controls under a finger. On a touch screen, or in a narrow window, the land fills the screen: one button opens a sheet that holds every control, from the bottom on an upright screen and from the right on a wide one.
// Only the places of things change here; view.js still does what each control does, found by its id.
{
const $=i=>document.getElementById(i),el=(tag,id,text)=>{const e=document.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e},body=document.body,panel=$('panel'),head=panel.querySelector('header'),views=$('views'),pad=$('pad');
const small=matchMedia('(pointer:coarse),(max-width:700px)'),menu=el('button','menu','Menu'),close=el('button','close','Close'),tab=el('button','t-views','Views'),row=el('div','acts'),tip=el('div','tip'),said=el('p'),done=el('button','','Done'),ACTS=['play','sound','nighteye'];
menu.setAttribute('aria-controls','panel');tip.setAttribute('role','status');tip.hidden=true;tip.append(said,done);body.append(menu,tip);
const open=on=>{body.classList.toggle('open',on);menu.setAttribute('aria-expanded',on);if(on){hint('');close.focus({preventScroll:true})}},touch=()=>body.classList.contains('touch');
menu.onclick=()=>open(true);close.onclick=()=>open(false);addEventListener('keydown',e=>{if(e.key==='Escape'&&touch())open(false)});

// views get a tab of their own
const SETS=['set','world','garden'],TABS=['t-day','t-world','t-garden'],toViews=()=>{$('t-day').click();for(const s of SETS)$(s).hidden=true;for(const t of TABS)$(t).setAttribute('aria-pressed',false);tab.setAttribute('aria-pressed',true);views.hidden=false;panel.scrollTop=0};
tab.onclick=toViews;$('tabs').addEventListener('click',e=>{if(touch()&&TABS.includes(e.target.id)&&e.isTrusted){views.hidden=true;tab.setAttribute('aria-pressed',false);panel.scrollTop=0}});
views.addEventListener('click',e=>{if(touch()&&e.target.closest('button')&&e.target.id!=='leaves')open(false)});

// a tool in the hand: the sheet goes, and what the tool does and did is said at the top
let hold=0;const tool=()=>document.querySelector('#tools button[aria-pressed=true]'),hint=(t,ms)=>{clearTimeout(hold);said.textContent=t;tip.hidden=!t;done.hidden=!tool();if(t&&ms)hold=setTimeout(()=>{if(!tool())tip.hidden=true},ms)};
$('tools').addEventListener('click',()=>{if(!touch())return;const t=tool();if(t){open(false);hint(t.textContent+'. '+$('told').textContent)}else hint('')});
new MutationObserver(()=>{if(touch()&&tool())hint(tool().textContent+'. '+$('told').textContent)}).observe($('told'),{childList:true,characterData:true,subtree:true});
done.onclick=()=>{tool()?.click();hint('')};
// once the land is there, how to walk
const load=$('load');new MutationObserver(()=>{if(load.hidden&&touch()&&!pad.hidden)hint('Left thumb walks, farther out runs. Drag anywhere else to look.',12000)}).observe(load,{attributes:true,attributeFilter:['hidden']});
pad.addEventListener('pointerdown',()=>{if(!tool())hint('')});

// the sheet follows a finger down (or right, on a wide screen) and closes past 70 dots
{let at=null;const wide=()=>innerWidth>innerHeight,by=e=>Math.max(0,wide()?e.clientX-at[0]:e.clientY-at[1]);head.addEventListener('pointerdown',e=>{if(touch()&&!e.target.closest('button')){at=[e.clientX,e.clientY];head.setPointerCapture(e.pointerId)}});
 head.addEventListener('pointermove',e=>{if(at){panel.style.transition='none';panel.style.transform=wide()?`translateX(${by(e)}px)`:`translateY(${by(e)}px)`}});for(const t of['pointerup','pointercancel'])head.addEventListener(t,e=>{if(!at)return;const d=by(e);at=null;panel.style.transition=panel.style.transform='';if(d>70)open(false)})}

// no page zoom or scroll under the fingers (Safari sends its own pinch events)
for(const t of['gesturestart','gesturechange'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(touch()&&!panel.contains(e.target))e.preventDefault()},{passive:false});

const nav=views.nextSibling,place=()=>{const on=small.matches;if(on===touch()&&place.ran)return;place.ran=true;body.classList.toggle('touch',on);open(false);
 if(on){head.append(close);row.append(...ACTS.map($));$('set').prepend(row);$('tabs').prepend(tab);panel.insertBefore(views,$('set'));panel.classList.remove('shut');for(const s of SETS)$(s).hidden=true;for(const t of TABS)$(t).setAttribute('aria-pressed',false);tab.setAttribute('aria-pressed',true);views.hidden=false}
 else if(row.isConnected){for(const i of['sound','nighteye','play'])head.insertBefore($(i),$('fold'));row.remove();close.remove();tab.remove();body.insertBefore(views,nav);views.hidden=false;$('t-day').onclick?.();$('set').hidden=false;$('t-day').setAttribute('aria-pressed',true);hint('')}};
place();small.addEventListener('change',place);
}
