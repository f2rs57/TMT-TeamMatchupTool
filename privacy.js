/* A24.07.10 — general privacy information. */
(()=>{'use strict';
const copy = {
  "fr": [
    "Confidentialité",
    "TMT est un outil communautaire gratuit, conçu pour faciliter la préparation des tournois par équipes.",
    "Les données enregistrées sont utilisées pour assurer le fonctionnement de l’outil, notamment le partage des listes d’armée, des estimations et des appariements.",
    "Aucun traceur publicitaire n’est utilisé et aucune donnée n’est vendue à des fins commerciales.",
    "Pour toute question concernant vos données ou pour exercer vos droits, vous pouvez contacter l’administration de TMT.",
    "Contact :",
    "Fermer"
  ],
  "en": [
    "Privacy",
    "TMT is a free community tool designed to make it easier to prepare for team tournaments.",
    "Stored data is used to operate the tool, including sharing army lists, match estimates and pairings.",
    "No advertising trackers are used, and no data is sold for commercial purposes.",
    "If you have questions about your data or wish to exercise your rights, you can contact the TMT administration.",
    "Contact:",
    "Close"
  ],
  "de": [
    "Datenschutz",
    "TMT ist ein kostenloses Community-Tool, das die Vorbereitung auf Teamturniere erleichtern soll.",
    "Die gespeicherten Daten dienen dem Betrieb des Tools, insbesondere dem Teilen von Armeelisten, Matchup-Einschätzungen und Paarungen.",
    "Es werden keine Werbetracker eingesetzt und keine Daten zu kommerziellen Zwecken verkauft.",
    "Bei Fragen zu Ihren Daten oder zur Ausübung Ihrer Rechte können Sie sich an die TMT-Administration wenden.",
    "Kontakt:",
    "Schließen"
  ],
  "it": [
    "Privacy",
    "TMT è uno strumento gratuito della comunità, pensato per facilitare la preparazione dei tornei a squadre.",
    "I dati registrati sono utilizzati per garantire il funzionamento dello strumento, in particolare la condivisione delle liste degli eserciti, delle stime degli incontri e degli abbinamenti.",
    "Non vengono utilizzati tracker pubblicitari e nessun dato viene venduto a fini commerciali.",
    "Per qualsiasi domanda sui vostri dati o per esercitare i vostri diritti, potete contattare l’amministrazione di TMT.",
    "Contatto:",
    "Chiudi"
  ],
  "es": [
    "Privacidad",
    "TMT es una herramienta comunitaria gratuita, diseñada para facilitar la preparación de torneos por equipos.",
    "Los datos registrados se utilizan para garantizar el funcionamiento de la herramienta, en particular para compartir listas de ejército, estimaciones de enfrentamientos y emparejamientos.",
    "No se utilizan rastreadores publicitarios ni se venden datos con fines comerciales.",
    "Si tiene alguna pregunta sobre sus datos o desea ejercer sus derechos, puede ponerse en contacto con la administración de TMT.",
    "Contacto:",
    "Cerrar"
  ]
};
const link=document.getElementById('tmtPrivacyLink'), dialog=document.getElementById('tmtPrivacyDialog');
if(!link||!dialog||typeof dialog.showModal!=='function')return;
const lang=window.TMTI18n?.lang||document.documentElement.lang;
const t=copy[lang]||copy.fr;
link.textContent=t[0];
document.getElementById('tmtPrivacyTitle').textContent=t[0];
const body=document.getElementById('tmtPrivacyBody');
for(let i=1;i<=4;i++){const p=document.createElement('p');p.textContent=t[i];body.append(p);}
document.querySelector('#tmtPrivacyContact span').textContent=t[5];
document.getElementById('tmtPrivacyClose').textContent=t[6];
link.addEventListener('click',event=>{event.preventDefault();if(!dialog.open)dialog.showModal();});
dialog.addEventListener('close',()=>{link.focus({preventScroll:true});});
link.hidden=false;
})();
