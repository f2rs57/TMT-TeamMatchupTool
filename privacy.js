/* A32 — standalone privacy page; no analytics or account creation. */
(()=>{'use strict';const link=document.getElementById('tmtPrivacyLink');if(!link)return;const labels={fr:'Confidentialité',en:'Privacy',de:'Datenschutz',it:'Privacy',es:'Privacidad',pl:'Prywatność'},lang=window.TMTI18n?.lang||document.documentElement.lang;const code=Object.hasOwn(labels,lang)?lang:'en';link.textContent=labels[code];link.href='./privacy.html?lang='+code;link.rel='noopener noreferrer';link.removeAttribute('aria-haspopup');link.hidden=false;
// Preserve active tournament/demo work in the existing tab.
link.addEventListener('click',()=>{link.target=(location.hash||document.getElementById('app')?.hidden===false)?'_blank':'_self';});
})();