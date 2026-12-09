/* A24 RC6 — PROD interim information: collection suspended. No tracking or network calls. */
(()=>{'use strict';
const copy = {
  "fr": [
    "Confidentialité",
    "Statistiques de fréquentation",
    "Collecte suspendue",
    "Le suivi statistique est actuellement désactivé. Son activation est conditionnée à la finalisation de l’information relative à la confidentialité.",
    "Le mécanisme prévu utilise temporairement un identifiant pseudonymisé, le contexte d’utilisation et l’heure du dernier signal pour dédupliquer les présences. Une présence expirera après trois minutes ; la purge sera programmée toutes les cinq minutes.",
    "Les relevés agrégés seront effectués toutes les cinq minutes et conservés pendant 24 mois, sans historique individuel de fréquentation ni stockage d’adresse IP par ce module. Aucun traceur publicitaire externe ne sera utilisé.",
    "Les statistiques sont réservées à l’administration TMT. Cette information provisoire concerne uniquement le module statistique ; elle ne décrit pas l’ensemble des traitements de TMT.",
    "Contact — Administration TMT (Bref le Pépin) :",
    "Fermer"
  ],
  "en": [
    "Privacy",
    "Usage statistics",
    "Collection suspended",
    "Usage measurement is currently disabled. Activation is subject to completion of the privacy information.",
    "The planned mechanism temporarily uses a pseudonymised identifier, usage context and the last signal time to deduplicate presence. Presence will expire after three minutes; deletion will be scheduled every five minutes.",
    "Aggregated measurements will be taken every five minutes and retained for 24 months, without individual usage history or IP address storage by this module. No external advertising trackers will be used.",
    "Statistics are restricted to TMT administration. This interim information covers only the statistics module; it does not describe all TMT data processing.",
    "Contact — TMT administration (Bref le Pépin):",
    "Close"
  ],
  "de": [
    "Datenschutz",
    "Nutzungsstatistik",
    "Erfassung ausgesetzt",
    "Die Nutzungsstatistik ist derzeit deaktiviert. Die Aktivierung setzt die Fertigstellung der Datenschutzinformationen voraus.",
    "Zur Vermeidung von Doppelzählungen wird das geplante Verfahren vorübergehend eine pseudonymisierte Kennung, den Nutzungskontext und den Zeitpunkt des letzten Signals verwenden. Die Anwesenheit endet nach drei Minuten; die Löschung ist alle fünf Minuten vorgesehen.",
    "Aggregierte Messungen erfolgen künftig alle fünf Minuten und werden 24 Monate aufbewahrt, ohne individuellen Nutzungsverlauf oder Speicherung von IP-Adressen durch dieses Modul. Externe Werbetracker werden nicht verwendet.",
    "Die Statistiken sind ausschließlich der TMT-Administration zugänglich. Diese vorläufige Information betrifft nur das Statistikmodul und beschreibt nicht alle Datenverarbeitungen von TMT.",
    "Kontakt — TMT-Administration (Bref le Pépin):",
    "Schließen"
  ],
  "it": [
    "Privacy",
    "Statistiche di utilizzo",
    "Raccolta sospesa",
    "La raccolta delle statistiche è attualmente disattivata. L’attivazione è subordinata al completamento delle informazioni sulla privacy.",
    "Il meccanismo previsto utilizzerà temporaneamente un identificatore pseudonimizzato, il contesto di utilizzo e l’ora dell’ultimo segnale per evitare duplicati. La presenza scadrà dopo tre minuti; la cancellazione sarà programmata ogni cinque minuti.",
    "Le rilevazioni aggregate saranno effettuate ogni cinque minuti e conservate per 24 mesi, senza cronologia individuale né memorizzazione di indirizzi IP da parte di questo modulo. Non verranno utilizzati tracker pubblicitari esterni.",
    "Le statistiche sono riservate all’amministrazione di TMT. Questa informazione provvisoria riguarda solo il modulo statistico e non descrive tutti i trattamenti di dati di TMT.",
    "Contatto — Amministrazione TMT (Bref le Pépin):",
    "Chiudi"
  ],
  "es": [
    "Privacidad",
    "Estadísticas de uso",
    "Recogida suspendida",
    "La medición de uso está actualmente desactivada. Su activación está condicionada a la finalización de la información de privacidad.",
    "El mecanismo previsto utilizará temporalmente un identificador seudonimizado, el contexto de uso y la hora de la última señal para evitar duplicados. La presencia caducará tras tres minutos; la eliminación se programará cada cinco minutos.",
    "Las mediciones agregadas se realizarán cada cinco minutos y se conservarán durante 24 meses, sin historial individual ni almacenamiento de direcciones IP por este módulo. No se utilizarán rastreadores publicitarios externos.",
    "Las estadísticas están reservadas a la administración de TMT. Esta información provisional se refiere solo al módulo estadístico y no describe todos los tratamientos de datos de TMT.",
    "Contacto — Administración TMT (Bref le Pépin):",
    "Cerrar"
  ]
};
const link=document.getElementById('tmtPrivacyLink'), dialog=document.getElementById('tmtPrivacyDialog');
if(!link||!dialog||typeof dialog.showModal!=='function')return;
const lang=window.TMTI18n?.lang||document.documentElement.lang;
const t=copy[lang]||copy.fr;
link.textContent=t[0];
document.getElementById('tmtPrivacyTitle').textContent=t[1];
const body=document.getElementById('tmtPrivacyBody');
for(let i=2;i<=6;i++){const p=document.createElement('p');if(i===2)p.className='tmt-privacy-test';p.textContent=t[i];body.append(p);}
document.querySelector('#tmtPrivacyContact span').textContent=t[7];
document.getElementById('tmtPrivacyClose').textContent=t[8];
link.addEventListener('click',event=>{event.preventDefault();if(!dialog.open)dialog.showModal();});
dialog.addEventListener('close',()=>{link.focus({preventScroll:true});});
link.hidden=false;
})();
