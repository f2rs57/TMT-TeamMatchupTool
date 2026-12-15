/* Read-only native A15 strategy presentation. No app, session, engine, or server. */
(()=>{'use strict';
const root=document.getElementById('pairingDialog');
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
const group=el('div','p-strategies');group.setAttribute('role','radiogroup');group.setAttribute('aria-label',TMTI18n.t("Stratégie d’appariement"));
const options=[['global',TMTI18n.t("Défensive"),TMTI18n.t("Sécurise le score collectif et limite les risques.")],['balanced',TMTI18n.t("Équilibrée"),TMTI18n.t("Favorise le score collectif et les gros scores, avec un risque maîtrisé.")],['high',TMTI18n.t("Offensive"),TMTI18n.t("Recherche les gros scores et accepte davantage de risques.")]];
for(const [v,t,desc] of options){
 const wrap=el('div','a14-strategy-wrap'),l=el('label'),r=el('input');r.type='radio';r.name='pairing-strategy';r.value=v;r.checked=v==='balanced';r.tabIndex=-1;
 const art=el('span','p-strategy-art');window.TMTStrategyArt?.mount(art,v);
 const copy=el('span','p-strategy-copy');copy.append(el('span','p-strategy-name',t),el('small','p-strategy-detail',desc));if(v==='balanced')copy.append(el('em','p-strategy-credit','(Gregus approved)'));
 const info=el('button','a14-strategy-info');info.type='button';info.innerHTML='<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path class="a14-seal-face" d="M32 3 Q39 2 44 8 Q53 8 55 17 Q63 23 59 32 Q63 42 55 48 Q53 57 43 57 Q35 64 27 59 Q17 62 12 53 Q3 49 6 39 Q0 31 6 23 Q5 13 15 10 Q22 2 32 3Z" fill="#983C2D" fill-opacity=".75" stroke="#753024" stroke-opacity=".75" stroke-width="1.5"/><circle cx="32" cy="32" r="21.5" stroke="#753024" stroke-width="1.4" fill="none"/><circle cx="32" cy="32" r="19" stroke="#F5DEB3" stroke-width=".7" fill="none"/><path transform="translate(32 32) scale(.80) translate(-32 -32)" d="M30 26L37 25L33 41H37V44H25V41H28L31 29H27V27Z M35 14L39 18L35 22L31 18Z" fill="#F5DEB3"/></svg>';info.tabIndex=-1;info.setAttribute('aria-hidden','true');
 l.append(r,art,copy);wrap.append(l,info);group.append(wrap);
}
root.append(group);root.inert=true;
if(window.parent!==window){
 const imgs=[...group.querySelectorAll('.a15-host img.art')];
 if(imgs.length===3)Promise.all(imgs.map(img=>img.decode())).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(imgs.every(img=>img.complete&&img.naturalWidth>0)&&group.getBoundingClientRect().height>0)window.parent.postMessage({type:'TMT_STRATEGY_PREVIEW_READY'},'*');}))).catch(()=>{});
}
})();
