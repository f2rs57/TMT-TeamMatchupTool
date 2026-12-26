/* A27 / A28 — public catalogue and non-destructive guided tour. */
(()=>{'use strict';
const q=s=>document.querySelector(s), make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const words={
 try:['Essayer une démo','Try a demo','Eine Demo ausprobieren','Prova una demo','Prueba una demo','Wypróbuj demo'], intro:['Découvre les estimations et les appariements sans inscription.','Explore team pairing and matchup analysis. No account required.','Entdecke Einschätzungen und Paarungen ohne Registrierung.','Scopri stime e abbinamenti senza registrazione.','Explora las estimaciones y emparejamientos sin registrarte.','Poznaj oceny i parowanie bez rejestracji.'], launch:['Lancer la démo','Launch demo','Demo starten','Avvia demo','Iniciar demo','Uruchom demo'], choose:["Choisis le tournoi à tester","Choose the tournament to try","Wähle das Turnier zum Testen","Scegli il torneo da provare","Elige el torneo que quieres probar","Wybierz turniej do przetestowania"], players:['joueurs par équipe','players per team','Spieler pro Team','giocatori per squadra','jugadores por equipo','graczy w drużynie'], empty:['Aucune démonstration publique disponible.','No public demo available.','Keine öffentliche Demo verfügbar.','Nessuna demo pubblica disponibile.','No hay demos públicas disponibles.','Brak publicznych demonstracji.'], fail:['Catalogue indisponible. Réessaie.','Catalogue unavailable. Try again.','Katalog nicht verfügbar. Erneut versuchen.','Catalogo non disponibile. Riprova.','Catálogo no disponible. Reintenta.','Katalog niedostępny. Spróbuj ponownie.'], retry:['Réessayer','Retry','Erneut versuchen','Riprova','Reintentar','Ponów'], pub:['Publique','Public','Öffentlich','Pubblica','Pública','Publiczna'], priv:['Privée','Private','Privat','Privata','Privada','Prywatna'], confirm:['Publier ce modèle ? Ses noms et listes seront accessibles à tous.','Publish this template? Its names and army lists will be accessible to everyone.','Vorlage veröffentlichen? Namen und Armeelisten sind dann für alle zugänglich.','Pubblicare il modello? Nomi e liste saranno accessibili a tutti.','¿Publicar el modelo? Los nombres y listas serán accesibles a todos.','Opublikować szablon? Nazwy i rozpiski będą dostępne dla wszystkich.'], hide:['Retirer du catalogue ? Les liens directs existants resteront valables.','Remove from the catalogue? Existing direct links remain valid.','Aus dem Katalog entfernen? Bestehende Direktlinks bleiben gültig.','Rimuovere dal catalogo? I link diretti restano validi.','¿Quitar del catálogo? Los enlaces directos seguirán siendo válidos.','Usunąć z katalogu? Istniejące linki pozostaną ważne.'], idle:['sessions sans contact serveur depuis plus de 30 jours','sessions without server contact for over 30 days','Sitzungen ohne Serverkontakt seit über 30 Tagen','sessioni senza contatto col server da oltre 30 giorni','sesiones sin contacto con el servidor durante más de 30 días','sesji bez kontaktu z serwerem od ponad 30 dni'], tour:['Visite guidée','Guided tour','Geführte Tour','Visita guidata','Visita guiada','Samouczek'], skip:['Passer','Skip tour','Überspringen','Salta','Omitir','Pomiń'], back:['Précédent','Back','Zurück','Indietro','Atrás','Wstecz'], next:['Suivant','Next','Weiter','Avanti','Siguiente','Dalej'], finish:['Terminer','Finish','Fertig','Fine','Finalizar','Zakończ'], book:['Voir le livre','Open book','Buch öffnen','Apri il libro','Abrir el libro','Otwórz książkę'], wait:["Choisis librement tes joueurs, indique le choix adverse, puis valide dans l’interface.","Choose your players freely, enter the opponent’s choices, then confirm on the board.","Wähle deine Spieler frei, erfasse die gegnerische Wahl und bestätige im Spielfeld.","Scegli liberamente i giocatori, indica la scelta avversaria e conferma nell’interfaccia.","Elige libremente a tus jugadores, indica la elección rival y confirma en el tablero.","Wybierz dowolnych graczy, wskaż wybór przeciwnika i zatwierdź na planszy."], unavailable:['Cette zone n’est pas encore disponible. Termine la préparation de la ronde.','This area is not available yet. Complete round preparation.','Dieser Bereich ist noch nicht verfügbar. Schließe die Rundenvorbereitung ab.','Questa area non è ancora disponibile. Completa la preparazione del turno.','Esta zona aún no está disponible. Completa la preparación de la ronda.','Ten obszar nie jest jeszcze dostępny. Ukończ przygotowanie rundy.'],
};
const steps=[
[["Choisis le tournoi à tester","Choose the tournament to try","Wähle das Turnier zum Testen","Scegli il torneo da provare","Elige el torneo que quieres probar","Wybierz turniej do przetestowania"],["Choisis une taille d’équipe : 3, 6 ou 8 joueurs.","Choose a team size: 3, 6 or 8 players.","Wähle eine Teamgröße: 3, 6 oder 8 Spieler.","Scegli una dimensione della squadra: 3, 6 o 8 giocatori.","Elige un tamaño de equipo: 3, 6 u 8 jugadores.","Wybierz wielkość drużyny: 3, 6 lub 8 graczy."]],
[['Lance ta session','Launch your session','Starte deine Sitzung','Avvia la sessione','Inicia tu sesión','Rozpocznij sesję'],['Ta session est indépendante : tes modifications n’affectent pas le modèle ni les autres visiteurs.','Your session is independent: changes do not affect the template or other visitors.','Deine Sitzung ist unabhängig: Änderungen betreffen weder Vorlage noch andere Besucher.','La sessione è indipendente: le modifiche non toccano il modello né gli altri visitatori.','Tu sesión es independiente: los cambios no afectan al modelo ni a otros visitantes.','Twoja sesja jest niezależna: zmiany nie wpływają na szablon ani innych odwiedzających.']],
[['Prépare la ronde','Prepare the round','Runde vorbereiten','Prepara il turno','Prepara la ronda','Przygotuj rundę'],['Identifie l’équipe adverse, le déploiement et l’objectif principal. Clique sur « Valider la ronde » si nécessaire.','Identify the opposing team, deployment and primary objective. Click Validate round if needed.','Prüfe Gegnerteam, Aufstellung und Primärziel. Bestätige bei Bedarf die Runde.','Identifica squadra avversaria, schieramento e obiettivo primario. Convalida il turno se necessario.','Identifica rival, despliegue y objetivo primario. Valida la ronda si hace falta.','Sprawdź przeciwnika, rozstawienie i cel główny. Zatwierdź rundę w razie potrzeby.']],
[["Consulte les listes","Read the army lists","Armeelisten lesen","Consulta le liste","Consulta las listas","Przejrzyj rozpiski"],["Clique sur un adversaire dont l’estimation est manquante pour consulter sa liste d’armée.","Select an opponent with a missing estimate to read their army list.","Wähle einen Gegner ohne Einschätzung, um seine Armeeliste zu lesen.","Seleziona un avversario senza stima per leggere la sua lista.","Selecciona un rival sin estimación para consultar su lista.","Wybierz przeciwnika bez oceny, aby przeczytać jego rozpiskę."]],
[["Renseigne les estimations","Enter estimates","Einschätzungen eingeben","Inserisci le stime","Introduce estimaciones","Wprowadź oceny"],["Clique sur un bouton de score pour enregistrer ta fourchette de points. Coche ±5 si le matchup est explosif.","Click a score button to save your estimated points range. Tick ±5 for an explosive matchup.","Klicke auf eine Punktschaltfläche, um deine Spanne zu speichern. Markiere ±5 bei einem explosiven Matchup.","Clicca un pulsante di punteggio per salvare la stima. Seleziona ±5 per un incontro esplosivo.","Pulsa un botón de puntuación para guardar tu estimación. Marca ±5 si el cruce es explosivo.","Kliknij przycisk wyniku, aby zapisać przedział punktów. Zaznacz ±5 przy ryzykownym starciu."]],
[["Complète une estimation oubliée","Complete a missing teammate estimate","Fehlende Einschätzung ergänzen","Completa una stima mancante","Completa una estimación olvidada","Uzupełnij brakującą ocenę"],["Un coéquipier a oublié une estimation. Clique sur « Modifier les estimations », sélectionne ce joueur, puis le matchup manquant. Compare les listes et clique sur un score pour l’enregistrer.","A teammate missed an estimate. Open Edit estimates, select that player and the missing matchup. Compare army lists and click a score to save.","Ein Mitspieler hat eine Einschätzung vergessen. Öffne Einschätzungen bearbeiten, wähle den Spieler und das fehlende Matchup. Vergleiche die Listen und speichere einen Punktebereich.","Un compagno ha dimenticato una stima. Apri Modifica stime, seleziona il giocatore e l’incontro mancante. Confronta le liste e salva un punteggio.","Un compañero olvidó una estimación. Abre Modificar estimaciones, selecciona al jugador y el cruce pendiente. Compara las listas y pulsa una puntuación para guardar.","Członek drużyny zapomniał o ocenie. Otwórz Edytuj oceny, wybierz gracza i brakujące starcie. Porównaj rozpiski i zapisz wynik."]],
[["Signale un matchup explosif","Flag an explosive matchup","Explosives Matchup markieren","Segnala un incontro esplosivo","Marca un cruce explosivo","Oznacz ryzykowne starcie"],["Après discussion, un doute subsiste sur un autre matchup déjà estimé. Ouvre cette estimation, coche « Matchup explosif (±5 points) », puis clique sur le score existant pour enregistrer le risque sans changer la fourchette.","After discussion, another already rated matchup remains uncertain. Open that estimate, tick Explosive matchup (±5 points), then click its existing score to save the risk without changing the range.","Nach der Diskussion bleibt ein anderes bereits bewertetes Matchup unsicher. Öffne die Einschätzung, markiere Explosives Matchup (±5 Punkte) und klicke den bisherigen Punktebereich.","Dopo un confronto, resta un dubbio su un altro incontro già valutato. Apri la stima, seleziona Incontro esplosivo (±5 punti) e clicca il punteggio esistente senza cambiare l’intervallo.","Tras hablarlo, persisten dudas sobre otro cruce ya estimado. Abre la estimación, marca Cruce explosivo (±5 puntos) y pulsa la puntuación existente sin cambiar el intervalo.","Po dyskusji pozostają wątpliwości co do innego ocenionego starcia. Otwórz ocenę, zaznacz Ryzykowne starcie (±5 punktów) i kliknij dotychczasowy wynik, nie zmieniając przedziału."]],
[["Lis la matrice collective","Read the team matrix","Teammatrix lesen","Leggi la matrice","Lee la matriz colectiva","Odczytaj macierz drużyny"],["Lignes : ton équipe. Colonnes : les adversaires. Réfléchis soigneusement à chaque estimation : elles influencent l’ensemble de l’appariement.","Rows: your team. Columns: opponents. Think carefully about every estimate: they influence the entire pairing process.","Zeilen: dein Team. Spalten: Gegner. Überlege jede Einschätzung sorgfältig: Sie beeinflusst den gesamten Paarungsprozess.","Righe: la tua squadra. Colonne: avversari. Valuta ogni stima attentamente: influisce su tutti gli abbinamenti.","Filas: tu equipo. Columnas: rivales. Reflexiona sobre cada estimación: influye en todo el emparejamiento.","Wiersze: twoja drużyna. Kolumny: przeciwnicy. Przemyśl każdą ocenę: wpływa na cały proces parowania."]],
[["Choisis une stratégie","Choose a strategy","Strategie wählen","Scegli una strategia","Elige una estrategia","Wybierz strategię"],["Compare les trois stratégies. Survole une stratégie ou clique sur son sceau pour lire les explications. Les joueurs conseillés seront mis en évidence en doré. Tu restes libre de tes choix.","Compare the three strategies. Hover over a strategy or click its seal to read the explanation. Recommended players will be highlighted in gold. The choice remains yours.","Vergleiche die drei Strategien. Fahre mit der Maus darüber oder klicke auf das Siegel für Erklärungen. Empfohlene Spieler werden golden hervorgehoben. Du entscheidest frei.","Confronta le tre strategie. Passa il mouse o clicca sul sigillo per leggere le spiegazioni. I giocatori consigliati saranno evidenziati in oro. La scelta resta tua.","Compara las tres estrategias. Pasa el cursor o pulsa el sello para leer la explicación. Los jugadores recomendados se destacarán en dorado. Tú decides.","Porównaj trzy strategie. Najedź kursorem lub kliknij pieczęć, aby przeczytać wyjaśnienie. Zalecani gracze będą wyróżnieni na złoto. Wybór należy do ciebie."]],
[["Passe en plein écran","Switch to full screen","Zum Vollbild wechseln","Passa a schermo intero","Activa la pantalla completa","Włącz pełny ekran"],["Clique sur « Plein écran » pour agrandir la zone d’appariement et disposer d’un maximum de place pour les joueurs et la matrice.","Click Full screen to expand the pairing area and make more room for the players and matrix.","Klicke auf Vollbild, um den Paarungsbereich zu vergrößern und mehr Platz für Spieler und Matrix zu erhalten.","Clicca su Schermo intero per ampliare l’area di abbinamento e avere più spazio per giocatori e matrice.","Pulsa Pantalla completa para ampliar la zona de emparejamiento y disponer de más espacio para jugadores y matriz.","Kliknij Pełny ekran, aby powiększyć obszar parowania i zyskać więcej miejsca na graczy i macierz."]],
[["Repère les deux pools","Locate the two player pools","Die beiden Spielerpools erkennen","Individua i due pool","Localiza los dos grupos","Znajdź obie pule graczy"],["Les joueurs adverses sont dans le pool supérieur et ceux de ton équipe dans le pool inférieur. La zone centrale montre les défenseurs et attaquants proposés. La matrice aide à comparer les matchups.","Opponents are in the upper pool and your team in the lower pool. The central area shows defenders and offered attackers. The matrix helps you compare matchups.","Gegner stehen im oberen Pool, dein Team im unteren. Zentral stehen Verteidiger und angebotene Angreifer. Die Matrix hilft beim Vergleich.","Gli avversari sono nel pool superiore, la tua squadra in quello inferiore. Al centro ci sono difensori e attaccanti proposti. La matrice aiuta a confrontare gli incontri.","Los rivales están en el grupo superior y tu equipo en el inferior. En el centro aparecen defensores y atacantes propuestos. La matriz ayuda a comparar cruces.","Przeciwnicy są w górnej puli, twoja drużyna w dolnej. W centrum są obrońcy i zaproponowani atakujący. Macierz pomaga porównać starcia."]],
[["Choisis les défenseurs","Choose defenders","Verteidiger wählen","Scegli i difensori","Elige defensores","Wybierz obrońców"],["Choisis librement ton défenseur, puis indique le défenseur adverse. Clique sur « Valider les défenseurs » pour continuer.","Freely choose your defender, then enter the opposing defender. Click Confirm defenders to continue.","Wähle frei deinen Verteidiger und erfasse dann den Gegner. Bestätige die Verteidiger, um fortzufahren.","Scegli liberamente il difensore e indica quello avversario. Conferma i difensori per continuare.","Elige libremente tu defensor e indica el rival. Valida los defensores para continuar.","Wybierz dowolnego obrońcę i wskaż obrońcę przeciwnika. Zatwierdź obrońców, aby kontynuować."]],
[["Propose les attaquants","Offer attackers","Angreifer anbieten","Proponi gli attaccanti","Propón atacantes","Zaproponuj atakujących"],["Choisis librement tes deux attaquants et indique ceux de l’adversaire. Clique sur « Valider les attaquants ».","Freely choose two attackers and enter the opponent’s offers. Click Confirm attackers.","Wähle frei zwei Angreifer und erfasse die gegnerischen Angebote. Bestätige die Angreifer.","Scegli liberamente due attaccanti e indica quelli avversari. Conferma gli attaccanti.","Elige libremente dos atacantes e indica las propuestas rivales. Valida los atacantes.","Wybierz dowolnych dwóch atakujących i wskaż propozycje przeciwnika. Zatwierdź atakujących."]],
[["Où retenir les attaquants ?","Where to retain attackers?","Wo Angreifer auswählen?","Dove scegliere gli attaccanti?","¿Dónde elegir atacantes?","Gdzie wybrać atakujących?"],["Les deux attaquants proposés sont sur le tapis, face au défenseur. Clique sur la carte à retenir.","The two offered attackers are on the board opposite the defender. Click the card you want to retain.","Die beiden angebotenen Angreifer liegen dem Verteidiger gegenüber. Klicke auf die Karte, die du auswählen möchtest.","I due attaccanti proposti sono sul tavolo, di fronte al difensore. Clicca sulla carta da scegliere.","Los dos atacantes propuestos están sobre el tablero frente al defensor. Haz clic en la carta que quieras elegir.","Dwóch zaproponowanych atakujących jest na planszy naprzeciw obrońcy. Kliknij kartę, którą chcesz wybrać."]],
[["Repère les joueurs conseillés","Identify recommended players","Empfohlene Spieler erkennen","Individua i giocatori consigliati","Identifica los jugadores recomendados","Rozpoznaj zalecanych graczy"],["Les joueurs mis en évidence en doré sont conseillés par le moteur selon ta stratégie. Le même joueur peut être mis en évidence dans les deux zones. Ce sont des conseils : tu peux choisir un autre attaquant proposé.","Players highlighted in gold are recommended by the engine based on your strategy. The same player can be highlighted in both areas. These are suggestions: you can choose another offered attacker.","Golden hervorgehobene Spieler empfiehlt der Algorithmus anhand deiner Strategie. Derselbe Spieler kann in beiden Bereichen markiert sein. Du kannst einen anderen angebotenen Angreifer wählen.","I giocatori evidenziati in oro sono consigliati dal motore in base alla strategia. Lo stesso giocatore può essere evidenziato in entrambe le zone. Puoi scegliere un altro attaccante proposto.","Los jugadores destacados en dorado son recomendaciones del motor según tu estrategia. Un mismo jugador puede aparecer destacado en ambas zonas. Puedes elegir otro atacante propuesto.","Gracze wyróżnieni na złoto są zalecani przez silnik na podstawie strategii. Ten sam gracz może być wyróżniony w obu miejscach. Możesz wybrać innego zaproponowanego atakującego."]],
[["Accepte les attaquants","Accept attackers","Angreifer annehmen","Accetta gli attaccanti","Acepta atacantes","Zaakceptuj atakujących"],["Retiens librement un attaquant adverse et indique le choix de l’adversaire. Valide l’appariement, puis répète les cycles nécessaires.","Freely accept an opposing attacker and record the opponent’s choice. Confirm the pairing and repeat as needed.","Wähle frei einen gegnerischen Angreifer und erfasse die Gegenwahl. Bestätige die Paarung und wiederhole bei Bedarf.","Scegli liberamente un attaccante avversario e indica la scelta del rivale. Conferma l’abbinamento e ripeti se serve.","Elige libremente un atacante rival e indica la elección del adversario. Valida el emparejamiento y repite si hace falta.","Wybierz dowolnego atakującego przeciwnika i wskaż jego wybór. Zatwierdź parowanie i powtórz cykle."]],
[["La matrice s’actualise","The matrix updates","Die Matrix wird aktualisiert","La matrice si aggiorna","La matriz se actualiza","Macierz się aktualizuje"],["Après validation d’un appariement, les lignes et colonnes des joueurs déjà appariés sont estompées. Les matchs validés portent une coche ✓. Tu peux te concentrer sur les matchups encore possibles pour le prochain cycle.","After a pairing is confirmed, rows and columns of paired players are faded. Confirmed matchups have a ✓. Focus on the matchups still available for the next cycle.","Nach der Bestätigung werden Zeilen und Spalten bereits gepaarter Spieler abgeblendet. Bestätigte Paarungen tragen ein ✓. Konzentriere dich auf die noch möglichen Matchups.","Dopo la conferma, le righe e le colonne dei giocatori già abbinati si attenuano. Gli incontri confermati hanno un ✓. Concentrati sugli incontri ancora possibili.","Tras confirmar, las filas y columnas de los jugadores ya emparejados se atenúan. Los cruces confirmados llevan un ✓. Céntrate en los cruces aún posibles.","Po zatwierdzeniu wiersze i kolumny sparowanych graczy zostają przygaszone. Zatwierdzone starcia mają ✓. Skup się na pozostałych możliwych starciach."]],
[['Consulte le résultat','Review the results','Ergebnis prüfen','Consulta il risultato','Consulta el resultado','Sprawdź wynik'],['Lis les matchs confirmés et le total prévisionnel de l’équipe.','Review the confirmed matchups and estimated team total.','Prüfe bestätigte Paarungen und die geschätzte Teamsumme.','Leggi gli abbinamenti confermati e il totale stimato.','Revisa los cruces confirmados y el total estimado del equipo.','Sprawdź potwierdzone pary i przewidywaną sumę drużyny.']],
[['Continue avec le livre','Keep track with the book','Mit dem Buch fortfahren','Prosegui con il libro','Continúa con el libro','Kontynuuj z książką'],['Le livre indique ta progression. Clique sur l’étape en cours pour éclairer la zone à renseigner pendant cinq secondes.','The book tracks your progress. Select the current step to highlight the area where you need to act for five seconds.','Das Buch zeigt deinen Fortschritt. Wähle den aktuellen Schritt, um den Bereich fünf Sekunden hervorzuheben.','Il libro mostra i progressi. Seleziona il passo corrente per evidenziare l’area per cinque secondi.','El libro muestra tu progreso. Selecciona el paso actual para iluminar la zona durante cinco segundos.','Książka pokazuje postęp. Wybierz bieżący krok, aby podświetlić obszar na pięć sekund.']]
];
const stepOrder=playerDemo?[26,27]:[0,1,24,25,2,3,4,5,6,7,20,21,8,9,10,19,11,14,28,12,13,15,16,17,22,23,18];
const pairingGuideStep=i=>(i>=10&&i<=17)||i===19||i===28;
const boardGuideStep=i=>(i>=10&&i<=16)||i===19||i===28;
const matrixGuideStep=i=>i===16||i===19;
const stepNumber=i=>stepOrder.indexOf(i)+1;
steps[10][1]=["Pool rouge en haut : adversaires. Pool bleu en bas : ton équipe.","Red pool above: opponents. Blue pool below: your team.","Roter Pool oben: Gegner. Blauer Pool unten: dein Team.","Pool rosso in alto: avversari. Pool blu in basso: la tua squadra.","Grupo rojo arriba: rivales. Grupo azul abajo: tu equipo.","Czerwona pula u góry: przeciwnicy. Niebieska na dole: twoja drużyna."];
steps[14][1]=["La carte dorée indique le défenseur conseillé selon ta stratégie. Lis la recommandation et ses alternatives. Tu restes libre de choisir un autre joueur.","The gold card identifies the recommended defender for your strategy. Read the advice and alternatives. You remain free to choose another player.","Die goldene Karte zeigt den empfohlenen Verteidiger für deine Strategie. Lies Empfehlung und Alternativen. Du kannst einen anderen Spieler wählen.","La carta dorata indica il difensore consigliato per la strategia. Leggi il consiglio e le alternative. Puoi scegliere un altro giocatore.","La carta dorada señala el defensor recomendado según tu estrategia. Lee el consejo y las alternativas. Puedes elegir otro jugador.","Złota karta wskazuje zalecanego obrońcę zgodnie ze strategią. Przeczytaj wskazówkę i alternatywy. Możesz wybrać innego gracza."];
steps.push([["Lis la matrice d’appariement","Read the pairing matrix","Paarungsmatrix lesen","Leggi la matrice degli abbinamenti","Lee la matriz de emparejamientos","Odczytaj macierz parowania"],["Lignes : ton équipe. Colonnes : les adversaires. Chaque case indique une estimation. ★ dorée : estimation renseignée par le capitaine pour un coéquipier. ±5 rouge : matchup explosif (risque de variation de 5 points), pris en compte dans les recommandations. ✓ : appariement validé.","Rows: your team. Columns: opponents. Each cell shows an estimate. Gold ★: estimate entered by the captain for a teammate. Red ±5: explosive matchup (risk of a five-point swing), factored into recommendations. ✓: confirmed pairing.","Zeilen: dein Team. Spalten: Gegner. Jede Zelle enthält eine Einschätzung. Goldener ★: vom Kapitän für einen Mitspieler erfasst. Rotes ±5: explosives Matchup (Risiko einer Abweichung um fünf Punkte), bei Empfehlungen berücksichtigt. ✓: bestätigte Paarung.","Righe: la tua squadra. Colonne: avversari. Ogni casella mostra una stima. ★ dorata: stima inserita dal capitano per un compagno. ±5 rosso: incontro esplosivo (rischio di variazione di cinque punti), considerato nei consigli. ✓: abbinamento confermato.","Filas: tu equipo. Columnas: rivales. Cada casilla muestra una estimación. ★ dorada: estimación introducida por el capitán para un compañero. ±5 rojo: cruce explosivo (riesgo de variación de cinco puntos), tenido en cuenta en las recomendaciones. ✓: emparejamiento confirmado.","Wiersze: twoja drużyna. Kolumny: przeciwnicy. Każda komórka pokazuje ocenę. Złota ★: ocena wpisana przez kapitana za kolegę z drużyny. Czerwone ±5: ryzykowne starcie (możliwe odchylenie o pięć punktów), uwzględniane w zaleceniach. ✓: zatwierdzona para."]]);
steps[19][1]=["Lignes : ton équipe. Colonnes : les adversaires. Chaque case indique une estimation. ✓ : appariement validé.","Rows: your team. Columns: opponents. Each cell shows an estimate. ✓: confirmed pairing.","Zeilen: dein Team. Spalten: Gegner. Jede Zelle enthält eine Einschätzung. ✓: bestätigte Paarung.","Righe: la tua squadra. Colonne: avversari. Ogni casella mostra una stima. ✓: abbinamento confermato.","Filas: tu equipo. Columnas: rivales. Cada casilla muestra una estimación. ✓: emparejamiento confirmado.","Wiersze: twoja drużyna. Kolumny: przeciwnicy. Każda komórka pokazuje ocenę. ✓: zatwierdzona para."];
steps.push([["L’étoile du capitaine","The captain’s star","Der Kapitänsstern","La stella del capitano","La estrella del capitán","Gwiazdka kapitana"],["L’étoile dorée indique une estimation renseignée par le capitaine à la place d’un coéquipier.","The gold star marks an estimate entered by the captain on behalf of a teammate.","Der goldene Stern kennzeichnet eine vom Kapitän für einen Mitspieler eingetragene Einschätzung.","La stella dorata indica una stima inserita dal capitano per un compagno.","La estrella dorada indica una estimación introducida por el capitán en nombre de un compañero.","Złota gwiazdka oznacza ocenę wpisaną przez kapitana za członka drużyny."]],[["Le matchup explosif ±5","The explosive matchup ±5","Das explosive Matchup ±5","L’incontro esplosivo ±5","El cruce explosivo ±5","Ryzykowne starcie ±5"],["Le ±5 rouge signale une variation possible de cinq points. Le moteur tient compte de ce risque dans ses recommandations.","Red ±5 indicates a possible five-point swing. The engine considers this risk in its recommendations.","Das rote ±5 zeigt eine mögliche Abweichung um fünf Punkte. Die Empfehlungen berücksichtigen dieses Risiko.","Il ±5 rosso indica una possibile variazione di cinque punti. Il motore considera questo rischio nei consigli.","El ±5 rojo indica una posible variación de cinco puntos. El motor considera este riesgo en sus recomendaciones.","Czerwone ±5 oznacza możliwe odchylenie o pięć punktów. Silnik uwzględnia to ryzyko w zaleceniach."]]);
steps[11]=[["Choisis ton défenseur","Choose your defender","Wähle deinen Verteidiger","Scegli il tuo difensore","Elige a tu defensor","Wybierz swojego obrońcę"],["Clique sur une carte de ton équipe dans le pool bleu pour la placer en défense. Ensuite, clique sur « Suivant ».","Click a card from your team in the blue pool to assign your defender. Then click Next.","Klicke im blauen Pool auf eine Karte deines Teams, um sie als Verteidiger einzusetzen. Klicke dann auf Weiter.","Clicca su una carta della tua squadra nel pool blu per schierarla in difesa. Poi clicca su Avanti.","Pulsa una carta de tu equipo en el grupo azul para colocarla en defensa. Luego pulsa Siguiente.","Kliknij kartę swojej drużyny w niebieskiej puli, aby ustawić obrońcę. Następnie kliknij Dalej."]];
steps[14]=[["Repère les cartes suggérées","Spot the suggested cards","Erkenne die empfohlenen Karten","Individua le carte suggerite","Identifica las cartas sugeridas","Rozpoznaj sugerowane karty"],["Le contour doré signale les cartes suggérées selon ta stratégie. Lis le conseil sous le plateau, puis clique sur « Suivant ».","A gold outline marks cards suggested for your strategy. Read the advice below the board, then click Next.","Ein goldener Rahmen markiert die für deine Strategie empfohlenen Karten. Lies den Hinweis unter dem Spielfeld und klicke auf Weiter.","Il bordo dorato indica le carte suggerite per la tua strategia. Leggi il consiglio sotto il tabellone e clicca su Avanti.","El borde dorado señala las cartas sugeridas para tu estrategia. Lee el consejo bajo el tablero y pulsa Siguiente.","Złota ramka wskazuje karty sugerowane dla twojej strategii. Przeczytaj wskazówkę pod planszą i kliknij Dalej."]];
steps[28]=[["Renseigne le défenseur adverse","Enter your opponent’s defender","Erfasse den gegnerischen Verteidiger","Indica il difensore avversario","Introduce el defensor rival","Wskaż obrońcę przeciwnika"],["Dans le pool rouge, sélectionne la carte annoncée par ton adversaire, puis clique sur « Valider les défenseurs ».","In the red pool, select the card announced by your opponent, then click Confirm defenders.","Wähle im roten Pool die vom Gegner angesagte Karte und bestätige anschließend die Verteidiger.","Nel pool rosso seleziona la carta annunciata dall’avversario, poi conferma i difensori.","En el grupo rojo, selecciona la carta anunciada por tu rival y confirma los defensores.","W czerwonej puli wybierz kartę wskazaną przez przeciwnika, a następnie zatwierdź obrońców."]];
steps[12][1]=["Propose tes deux attaquants. Renseigne les deux attaquants annoncés par l’adversaire pour obtenir les conseils, puis valide.", "Offer your two attackers, then enter the two announced by your opponent to get advice and confirm.", "Biete zwei Angreifer an. Trage die beiden vom Gegner genannten Angreifer ein und bestätige.", "Proponi due attaccanti, inserisci quelli annunciati dall’avversario per ricevere consigli e conferma.", "Propón dos atacantes, introduce los dos anunciados por tu rival para recibir consejos y confirma.", "Zaproponuj dwóch atakujących, wpisz dwóch podanych przez przeciwnika i zatwierdź."];
steps[15][1]=["Retiens un des attaquants proposés par l’adversaire. Indique ensuite lequel de tes attaquants il a retenu, puis valide l’appariement.", "Retain one of the attackers offered by your opponent. Enter which of your attackers they retained, then confirm the pairing.", "Wähle einen angebotenen gegnerischen Angreifer. Trage anschließend die Wahl des Gegners ein und bestätige.", "Scegli uno degli attaccanti proposti dall’avversario. Inserisci quale dei tuoi ha scelto e conferma.", "Conserva uno de los atacantes propuestos por tu rival. Indica cuál de los tuyos ha elegido y confirma.", "Wybierz jednego z atakujących przeciwnika. Wpisz, którego z twoich wybrał, i zatwierdź."];
steps.push(...[[["Consulte l’historique", "Review the pairing history", "Paarungsverlauf ansehen", "Consulta la cronologia", "Consulta el historial", "Zobacz historię parowania"], ["Ouvre l’historique sous le résultat pour revoir les défenseurs, les attaquants et les duels dans l’ordre.", "Open the history below the results to review defenders, attackers and pairings in order.", "Öffne unter dem Ergebnis den Verlauf, um Verteidiger, Angreifer und Paarungen der Reihe nach zu sehen.", "Apri la cronologia sotto il risultato per rivedere difensori, attaccanti e abbinamenti in ordine.", "Abre el historial debajo del resultado para repasar defensores, atacantes y cruces en orden.", "Otwórz historię pod wynikiem, aby zobaczyć kolejno obrońców, atakujących i pary."]], [["Appariement en direct", "Live pairing", "Live-Paarung", "Abbinamento in diretta", "Emparejamiento en directo", "Parowanie na żywo"], ["Active « Appariement en direct » ici. Le losange s’allume en vert quand l’adversaire se connecte et que le direct est prêt. Chacun choisit ses cartes. Le serveur garde leur identité confidentielle jusqu’au verrouillage des deux équipes.", "Turn on Live pairing here. The diamond turns green when your opponent connects and live pairing is ready. Both teams choose their own cards. The server keeps their identities private until both teams lock in.", "Aktiviere hier die Live-Paarung. Die Raute leuchtet grün, sobald der Gegner verbunden ist. Beide Teams wählen ihre Karten. Der Server hält die Auswahl geheim, bis beide bestätigt haben.", "Attiva qui l’abbinamento in diretta. Il diamante diventa verde quando l’avversario si collega. Ogni squadra sceglie le proprie carte e il server le tiene segrete fino alla conferma di entrambe.", "Activa aquí el emparejamiento en directo. El rombo se ilumina en verde al conectarse tu rival. Cada equipo elige sus cartas y el servidor mantiene su identidad en secreto hasta que ambos confirmen.", "Włącz tu parowanie na żywo. Romb zaświeci się na zielono, gdy przeciwnik się połączy. Każda drużyna wybiera swoje karty, a serwer ukrywa ich tożsamość do chwili zatwierdzenia przez obie drużyny."]]]);
steps.push(...[[["Choisis ton profil de capitaine", "Choose your captain profile", "Wähle dein Kapitänsprofil", "Scegli il profilo di capitano", "Elige tu perfil de capitán", "Wybierz profil kapitana"], ["C’est l’écran ouvert par la clé d’accès que l’administrateur remet au capitaine. Clique sur ton emblème pour activer ton profil.", "The administrator’s captain access key opens this screen. Click your emblem to activate your profile.", "Der Zugangsschlüssel des Administrators führt hierher. Klicke auf dein Wappen, um dein Profil zu aktivieren.", "La chiave del capitano fornita dall’amministratore apre questa schermata. Tocca il tuo emblema per attivare il profilo.", "La clave de capitán del administrador abre esta pantalla. Pulsa tu emblema para activar el perfil.", "Klucz kapitana od administratora otwiera ten ekran. Kliknij swój emblemat, aby aktywować profil."]], [["Transmets la clé d’équipe", "Share the team access key", "Teile den Teamschlüssel", "Condividi la chiave della squadra", "Comparte la clave del equipo", "Przekaż klucz drużyny"], ["Dans Équipe, copie la clé d’accès commune. Chaque coéquipier l’utilise une seule fois pour activer son profil. Tu peux révoquer un accès joueur séparément. « Ouvrir la vue joueur » te montre leur parcours.", "In Team, copy the shared access key. Each teammate uses it once to activate their profile. You can revoke each player’s access separately. Open player view to see their steps.", "Kopiere unter Team den gemeinsamen Schlüssel. Jedes Mitglied aktiviert damit einmal sein Profil. Zugänge kannst du einzeln widerrufen. Öffne die Spieleransicht für den Ablauf.", "In Squadra, copia la chiave comune. Ogni compagno la usa una volta per attivarsi. Puoi revocare ogni accesso separatamente. Apri la vista giocatore per vedere il percorso.", "En Equipo, copia la clave común. Cada compañero la usa una vez para activar su perfil. Puedes revocar cada acceso por separado. Abre la vista de jugador para ver su recorrido.", "W zakładce Drużyna skopiuj wspólny klucz. Każdy zawodnik raz aktywuje profil. Dostęp można cofnąć osobno. Otwórz widok gracza, aby zobaczyć jego kroki."]], [["Active ton profil joueur", "Activate your player profile", "Aktiviere dein Spielerprofil", "Attiva il profilo giocatore", "Activa tu perfil de jugador", "Aktywuj profil gracza"], ["Tu arrives ici avec la clé d’accès commune du capitaine. Clique sur ton emblème. Dans cette démo, les profils déjà activés dans ce navigateur sont grisés.", "The captain’s shared key opens this screen. Click your emblem. In this demo, profiles already claimed in this browser are greyed out.", "Der gemeinsame Schlüssel des Kapitäns führt hierher. Klicke auf dein Wappen. In der Demo sind bereits belegte Profile in diesem Browser ausgegraut.", "La chiave comune del capitano apre questa schermata. Tocca il tuo emblema. Nella demo i profili già attivati in questo browser sono in grigio.", "La clave común del capitán abre esta pantalla. Pulsa tu emblema. En la demo los perfiles ya activados en este navegador se muestran en gris.", "Wspólny klucz kapitana prowadzi tutaj. Kliknij swój emblemat. W demo aktywowane już w tej przeglądarce profile są wyszarzone."]], [["Saisis tes estimations", "Enter your estimates", "Gib deine Schätzungen ein", "Inserisci le tue stime", "Introduce tus estimaciones", "Wpisz swoje oceny"], ["Ton profil est actif. Ouvre la fiche d’un adversaire pour saisir ton estimation. À ton retour, tu retrouves ton profil dans la même session.", "Your profile is active. Open an opponent’s card to enter your estimate. You’ll return to the same profile in this session.", "Dein Profil ist aktiv. Öffne die Karte eines Gegners für deine Schätzung. In derselben Sitzung findest du dein Profil wieder.", "Il profilo è attivo. Apri la scheda di un avversario per inserire la stima. Ritrovi il profilo nella stessa sessione.", "Tu perfil está activo. Abre la ficha de un rival para introducir una estimación. Al volver en la misma sesión, conservas tu perfil.", "Profil jest aktywny. Otwórz kartę przeciwnika, aby wpisać ocenę. W tej samej sesji wrócisz do swojego profilu."]]]);
const lang=['fr','en','de','it','es','pl'].indexOf(TMTI18n.lang), tr=a=>a[Math.max(0,lang)]??a[1], t=k=>tr(words[k]);
const b=(key,fn,cls='')=>{const e=make('button',cls,t(key));e.type='button';e.addEventListener('click',fn);
 if(key==='tour'){
  e.classList.add('r32-tour-button');
  const label=make('span','r32-tour-label',t(key));
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('class','r32-tour-icon');icon.setAttribute('viewBox','0 0 104 48');icon.setAttribute('width','52');icon.setAttribute('height','24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
  icon.innerHTML='<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path class="r32-tour-route" d="M13 34C31 49 43 23 62 22S80 32 86 23" stroke-dasharray="2 5"/><path d="m3 29 10 10m0-10-10 10M57 17l10 10m0-10-10 10"/><path d="M88 23V3M88 4Q95 1 101 5L95 9 101 13Q95 10 88 12Z" fill="#c6a56a"/><circle cx="88" cy="23" r="2" fill="currentColor"/></g>';
  e.replaceChildren(icon,label);
 }
 return e;};

/* A30 — public landing page. Illustrations never expose real invitation URLs. */
const homeWords={
 strategyPreview:["Sélection de la stratégie","Strategy selection","Strategieauswahl","Scelta della strategia","Selección de estrategia","Wybór strategii"],
 strategyPreviewDesc:["Compare les trois stratégies d’appariement et choisis celle adaptée à ton équipe.","Compare the three pairing strategies and choose the one that suits your team.","Vergleiche die drei Paarungsstrategien und wähle die passende für dein Team.","Confronta le tre strategie di abbinamento e scegli quella adatta alla tua squadra.","Compara las tres estrategias de emparejamiento y elige la más adecuada para tu equipo.","Porównaj trzy strategie parowania i wybierz odpowiednią dla swojej drużyny."],

 easeLead:["Une interface pensée pour une utilisation intuitive sur ordinateur et smartphone. Les joueurs et capitaines accèdent à leur espace via un lien, sans création de compte ni inscription. Seul l’administrateur doit s’authentifier.","Designed for intuitive use on desktop and mobile. Players and captains access their workspace through a link — no account creation or registration required. Only administrators need to sign in.","Für eine intuitive Nutzung am Computer und Smartphone entwickelt. Spieler und Kapitäne greifen über einen Link auf ihren Bereich zu – ohne Kontoerstellung oder Registrierung. Nur Administratoren müssen sich anmelden.","Progettato per un uso intuitivo su computer e smartphone. Giocatori e capitani accedono tramite un link, senza creare un account né registrarsi. Solo gli amministratori devono autenticarsi.","Diseñado para un uso intuitivo en ordenador y móvil. Los jugadores y capitanes acceden mediante un enlace, sin crear una cuenta ni registrarse. Solo los administradores deben iniciar sesión.","Zaprojektowany z myślą o intuicyjnej obsłudze na komputerze i telefonie. Gracze i kapitanowie uzyskują dostęp przez link, bez zakładania konta i rejestracji. Tylko administratorzy muszą się zalogować."],
 offlineLead:["Après le chargement initial des données, la saisie des estimations et le moteur d’appariement fonctionnent également hors ligne ; les estimations en attente sont synchronisées au retour de la connexion.","Once the data is loaded, estimates can be entered offline and the pairing engine works without an internet connection. Pending estimates sync when the connection returns.","Nach dem Laden der Daten können Einschätzungen offline erfasst werden; auch der Paarungsmotor funktioniert ohne Internet. Ausstehende Einschätzungen werden bei erneuter Verbindung synchronisiert.","Dopo il caricamento dei dati, le stime possono essere inserite offline e il motore di abbinamento funziona senza Internet. Le stime in attesa vengono sincronizzate al ritorno della connessione.","Tras cargar los datos, se pueden introducir estimaciones sin conexión y el motor de emparejamiento funciona sin Internet. Las estimaciones pendientes se sincronizan al recuperar la conexión.","Po wczytaniu danych można wpisywać oceny offline, a silnik parowania działa bez Internetu. Oczekujące oceny synchronizują się po powrocie połączenia."],
 strategyFlow:["Choix de la stratégie","Choose a strategy","Strategie wählen","Scelta della strategia","Elegir estrategia","Wybór strategii"],
 strategyFlowDesc:["Le capitaine choisit une stratégie : défensive, équilibrée ou offensive.","The captain chooses a strategy: defensive, balanced or offensive.","Der Kapitän wählt eine defensive, ausgewogene oder offensive Strategie.","Il capitano sceglie una strategia: difensiva, equilibrata o offensiva.","El capitán elige una estrategia: defensiva, equilibrada u ofensiva.","Kapitan wybiera strategię: defensywną, zrównoważoną lub ofensywną."],
 pairingFlow:["Appariement","Pairing","Paarung","Abbinamenti","Emparejamiento","Parowanie"],
 pairingFlowDesc:["L’assistant recommande les choix à chaque cycle, même hors ligne.","The assistant recommends choices at each pairing cycle, even offline.","Der Assistent empfiehlt Entscheidungen in jedem Paarungszyklus, auch offline.","L’assistente suggerisce le scelte a ogni ciclo di abbinamento, anche offline.","El asistente recomienda opciones en cada ciclo de emparejamiento, incluso sin conexión.","Asystent podpowiada decyzje w każdym cyklu parowania, również offline."],
 riskPreview:["Matchup explosif (±5 points)","Explosive matchup (±5 points)","Explosives Matchup (±5 Punkte)","Incontro esplosivo (±5 punti)","Cruce explosivo (±5 puntos)","Ryzykowne starcie (±5 punktów)"],

 htmlPreview:["Aperçu HTML · données fictives","HTML preview · fictional data","HTML-Vorschau · fiktive Daten","Anteprima HTML · dati fittizi","Vista HTML · datos ficticios","Podgląd HTML · fikcyjne dane"],
 enlarge:["Agrandir l’aperçu","Enlarge preview","Vorschau vergrößern","Ingrandisci anteprima","Ampliar vista","Powiększ podgląd"],
 closePreview:["Fermer","Close","Schließen","Chiudi","Cerrar","Zamknij"],
 ownTeam:["Notre équipe","Our team","Unser Team","La nostra squadra","Nuestro equipo","Nasza drużyna"],
 awayTeam:["Équipe adverse","Opposing team","Gegnerteam","Squadra avversaria","Equipo rival","Drużyna przeciwna"],
 phasePreview:["Choix des attaquants","Offer attackers","Angreifer anbieten","Proponi gli attaccanti","Proponer atacantes","Zaproponuj atakujących"],
 chooseAttackers:["Valider les attaquants","Confirm attackers","Angreifer bestätigen","Conferma gli attaccanti","Validar atacantes","Zatwierdź atakujących"],

 headline:["Une matrice interactive et synchronisée pour toute ton équipe.","One interactive, synchronised matrix for your whole team.","Eine interaktive, synchronisierte Matrix für dein gesamtes Team.","Una matrice interattiva e sincronizzata per tutta la tua squadra.","Una matriz interactiva y sincronizada para todo tu equipo.","Jedna interaktywna, zsynchronizowana macierz dla całej twojej drużyny."],
 lead:["Conçu spécialement pour les tournois par équipes du 9e Âge, TMT simplifie la préparation des appariements. Les listes d’armée et les estimations de chaque joueur sont centralisées dans une matrice collective pour le capitaine, qui peut compléter les estimations manquantes.","Built specifically for The 9th Age team tournaments, TMT makes pairing preparation simple and intuitive. It brings army lists and every player's matchup estimates together in a shared matrix for the captain, who can also fill in missing estimates.","Speziell für Teamturniere von The 9th Age entwickelt, vereinfacht TMT die Vorbereitung der Paarungen. Armeelisten und Matchup-Einschätzungen aller Spieler werden in einer gemeinsamen Matrix für den Kapitän gebündelt, der fehlende Einschätzungen ergänzen kann.","Progettato appositamente per i tornei a squadre di The 9th Age, TMT semplifica la preparazione degli abbinamenti. Riunisce liste e stime di ogni giocatore in una matrice condivisa per il capitano, che può anche completare le stime mancanti.","Diseñado específicamente para torneos por equipos de The 9th Age, TMT facilita la preparación de los emparejamientos. Reúne las listas de ejército y las estimaciones de cada jugador en una matriz compartida para el capitán, que también puede completar las estimaciones pendientes.","TMT został zaprojektowany specjalnie z myślą o turniejach drużynowych The 9th Age, aby ułatwić przygotowanie parowań. Zbiera rozpiski armii i oceny starć wszystkich graczy we wspólnej macierzy dla kapitana, który może też uzupełnić brakujące oceny."],
 how:["Comment fonctionne TMT ?","How does TMT work?","Wie funktioniert TMT?","Come funziona TMT?","¿Cómo funciona TMT?","Jak działa TMT?"],
 admin:["Administrateur","Administrator","Administrator","Amministratore","Administrador","Administrator"],
 adminDesc:["Crée le tournoi et les équipes.","Creates the tournament and teams.","Erstellt Turnier und Teams.","Crea il torneo e le squadre.","Crea el torneo y los equipos.","Tworzy turniej i drużyny."],
 captain:["Capitaine","Captain","Kapitän","Capitano","Capitán","Kapitan"],
 captainDesc:["Reçoit son lien personnel privé.","Receives a private personal link.","Erhält einen privaten persönlichen Link.","Riceve un link personale privato.","Recibe su enlace personal privado.","Otrzymuje prywatny link osobisty."],
 link:["Lien commun et estimations","Shared link and estimates","Teamlink und Einschätzungen","Link e stime","Enlace y estimaciones","Wspólny link i oceny"],
 linkDesc:["Le capitaine partage le lien ; les joueurs choisissent leur profil et saisissent leurs estimations.","The captain shares the link; players select their profile and enter estimates.","Der Kapitän teilt den Link; die Spieler wählen ihr Profil und geben ihre Einschätzungen ein.","Il capitano condivide il link; i giocatori scelgono il profilo e inseriscono le stime.","El capitán comparte el enlace; los jugadores eligen su perfil e introducen estimaciones.","Kapitan udostępnia link; gracze wybierają profil i wpisują oceny."],
 player:["Joueurs","Players","Spieler","Giocatori","Jugadores","Gracze"],
 playerDesc:["Choisissent leur profil et renseignent leurs estimations.","Choose their profile and enter estimates.","Wählen ihr Profil und erfassen Einschätzungen.","Scelgono il profilo e inseriscono le stime.","Eligen su perfil e introducen estimaciones.","Wybierają profil i wprowadzają oceny."],
 private:["Le lien du capitaine reste privé. Le lien commun est réservé à son équipe.","The captain's link stays private. The shared link is for their team only.","Der Kapitänslink bleibt privat. Der gemeinsame Link ist nur für das Team.","Il link del capitano resta privato. Quello condiviso è riservato alla squadra.","El enlace del capitán es privado. El enlace común es solo para su equipo.","Link kapitana pozostaje prywatny. Wspólny link jest tylko dla drużyny."],
 preview:["Découvre l’outil","Explore the tool","Entdecke das Tool","Scopri lo strumento","Descubre la herramienta","Poznaj narzędzie"],
 profile:["Choix du profil","Choose a profile","Profil auswählen","Scegli il profilo","Elige un perfil","Wybierz profil"],
 profileDesc:["Chaque joueur ouvre le lien de son équipe et sélectionne son profil.","Each player opens the team link and selects their profile.","Jeder Spieler öffnet den Teamlink und wählt sein Profil.","Ogni giocatore apre il link della squadra e sceglie il profilo.","Cada jugador abre el enlace del equipo y elige su perfil.","Każdy gracz otwiera link drużyny i wybiera profil."],
 estimates:["Listes et estimations","Lists and estimates","Listen und Einschätzungen","Liste e stime","Listas y estimaciones","Rozpiski i oceny"],
 estimatesDesc:["Consulte les listes, renseigne tes scores et signale les matchups explosifs.","Read army lists, enter scores and flag explosive matchups.","Lies Armeelisten, erfasse Punkte und markiere explosive Matchups.","Consulta le liste, inserisci i punteggi e segnala gli incontri esplosivi.","Consulta listas, introduce puntuaciones y marca cruces explosivos.","Czytaj rozpiski, wpisuj wyniki i oznaczaj ryzykowne starcia."],
 matrix:["Matrice collective","Team matrix","Teammatrix","Matrice della squadra","Matriz colectiva","Macierz drużyny"],
 matrixDesc:["Toutes les estimations dans une matrice partagée. Le capitaine peut compléter les valeurs manquantes.","All estimates in one shared matrix. The captain can fill in missing values.","Alle Einschätzungen in einer gemeinsamen Matrix. Der Kapitän kann fehlende Werte ergänzen.","Tutte le stime in una matrice condivisa. Il capitano può completare i valori mancanti.","Todas las estimaciones en una matriz compartida. El capitán puede completar los valores pendientes.","Wszystkie oceny we wspólnej macierzy. Kapitan może uzupełnić brakujące wartości."],
 pairing:["Assistant d’appariement","Pairing assistant","Paarungsassistent","Assistente abbinamenti","Asistente de emparejamiento","Asystent parowania"],
 pairingDesc:["Compare trois stratégies et suis les cycles d’appariement, avec des recommandations pour guider tes choix.","Compare three strategies and follow pairing cycles, with recommendations to guide your choices.","Vergleiche drei Strategien und folge den Paarungszyklen mit Empfehlungen für deine Entscheidungen.","Confronta tre strategie e segui i cicli con consigli per le tue scelte.","Compara tres estrategias y sigue los ciclos con recomendaciones para orientar tus decisiones.","Porównaj trzy strategie i przejdź przez cykle z rekomendacjami wspierającymi wybory."],
 illustration:["Illustration · données fictives","Illustration · fictional data","Illustration · fiktive Daten","Illustrazione · dati fittizi","Ilustración · datos ficticios","Ilustracja · fikcyjne dane"],
 screenshot:["Capture de TMT · données fictives","TMT screenshot · fictional data","TMT-Screenshot · fiktive Daten","Schermata TMT · dati fittizi","Captura de TMT · datos ficticios","Zrzut TMT · fikcyjne dane"],
 access:["Lien commun de l’équipe","Shared team link","Gemeinsamer Teamlink","Link della squadra","Enlace del equipo","Wspólny link drużyny"],
 chooseProfile:["Sélectionne ton profil","Select your profile","Wähle dein Profil","Seleziona il profilo","Elige tu perfil","Wybierz profil"],
 myEstimates:["Mes estimations","My estimates","Meine Einschätzungen","Le mie stime","Mis estimaciones","Moje oceny"],
 noAccount:["Joueurs et capitaines · sans inscription","Players and captains · no sign-up","Spieler und Kapitäne · ohne Registrierung","Giocatori e capitani · senza registrazione","Jugadores y capitanes · sin registro","Gracze i kapitanowie · bez rejestracji"],
 adminAccess:["Connexion administrateur","Administrator sign-in","Administrator-Anmeldung","Accesso amministratore","Acceso de administrador","Logowanie administratora"],
 returnHome:["Retour à l’accueil","Back to home","Zurück zur Startseite","Torna alla pagina iniziale","Volver al inicio","Powrót do strony głównej"],
};
const ht=k=>tr(homeWords[k]),homeURL=admin=>{const u=new URL(location.href);u.hash='';if(admin){u.searchParams.set('admin','1');u.searchParams.set('login','1');}else{u.searchParams.delete('admin');u.searchParams.delete('login');}return u.href;},adminMode=new URLSearchParams(location.search).get('admin')==='1';
function homeLink(text,href,cls){const a=make('a',cls,text);a.href=href;return a;}
function previewCard(key,desc,kind){const f=make('figure','a30-preview'),stage=make('div','a30-stage'),caption=make('figcaption','');caption.append(make('strong','a36-caption-title',ht(key)),make('p','a36-caption-description',ht(desc)),make('small','a36-caption-note',ht(kind)));f.append(stage,caption);return {f,stage};}

/* A30 — isolated, read-only HTML previews using the app's identities, emblems,
   score colours and component markup. No session, database data or event handlers. */
const previewOwn=['EOS','DE','DL','BH','HE','KOE'].map((code,i)=>previewPlayer(code,'A'+(i+1)));
const previewAway=['HE','ID','KOE','WDG','SA','VC'].map((code,i)=>previewPlayer(code,'B'+(i+1)));
function previewPlayer(code,nick){return {id:'preview-'+nick,name:nick,nickname:nick,faction:Object.keys(factionCodes).find(k=>factionCodes[k]===code)};}
const previewScores=[
 ['14-16','11-13','7-9','4-6','17-20','10'],
 ['7-9','17-20','14-16','10','4-6','11-13'],
 ['11-13','4-6','10','14-16','7-9','0-3'],
 ['0-3','7-9','17-20','11-13','14-16','4-6'],
 ['14-16','10','4-6','7-9','11-13','17-20'],
 ['10','14-16','11-13','17-20','0-3','7-9']
];
const pv=(tag,cls,txt)=>make(tag,cls,txt);
function pvProfile(){
 const box=pv('div','a34-profile'),grid=pv('div','players a34-profiles');
 for(const p of previewOwn){const item=pv('div','profile'),em=pv('div','emblem');em.append(iconFor(p));item.append(em,playerNameNode(p,'strong','',false),pv('small','',factionLabel(p.faction)));grid.append(item);}
 box.append(grid);return box;
}
function pvEstimates(){
 const box=pv('div','a34-estimates');const progress=pv('div','a36-estimate-progress','5/6');progress.setAttribute('role','progressbar');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','6');progress.setAttribute('aria-valuenow','5');progress.setAttribute('aria-label',ht('myEstimates')+' · 5/6');box.append(progress);
 for(let j=0;j<previewAway.length;j++){const p=previewAway[j],v=j===1?'':previewScores[0][j],row=pv('div','foe '+(v?'done':'todo')),identity=pv('span','');identity.append(playerNameNode(p,'strong','',false),pv('small','',factionLabel(p.faction)));row.append(emblem(p),identity,pv('span','mark '+(color(v)||''),v||'…'));box.append(row);}
 return box;
}
function pvIdentity(p){
 // person() supplies the same visual identity as the actual matrix; discard
 // the button and its handler/data attributes, so preview names cannot open real lists.
 const original=person(p),display=pv('div','person short-faction');display.dataset.faction=original.dataset.faction;display.style.setProperty('--faction-tint',factionTints[original.dataset.faction]||'#ede9df');display.append(...original.childNodes);return display;
}
function pvMatrix(){
 const box=pv('div','a34-matrix'),table=pv('table','a34-table'),head=pv('thead',''),row=pv('tr','');
 table.setAttribute('aria-label',ht('matrix')+' · 6 × 6');
 row.append(pv('th','a34-corner',''));
 for(const p of previewAway){const th=pv('th','');th.scope='col';th.append(pvIdentity(p));row.append(th);}
 head.append(row);table.append(head);const tbody=pv('tbody','');
 for(let i=0;i<previewOwn.length;i++){const tr=pv('tr',''),th=pv('th','');th.scope='row';th.append(pvIdentity(previewOwn[i]));tr.append(th);for(const [k,v] of previewScores[i].entries()){const td=pv('td',color(v),v);if(i===0&&k===3){td.classList.add('a14-risk-cell','a38-risk-preview');const flag=pv('span','a14-risk-label','±5');flag.title=ht('riskPreview');td.title=ht('riskPreview');td.setAttribute('aria-label',v+' · '+ht('riskPreview'));td.append(flag);}tr.append(td);}tbody.append(tr);}
 table.append(tbody);box.append(pv('div','a34-matrix-context',ht('ownTeam')+' / '+ht('awayTeam')),table);return box;
}
/* Same strategy names, descriptions, medallions and seal as the native
   pairing selector. A read-only presentation; no state or click handlers. */
// Sandboxed opaque-origin frames cannot rely on the parent service worker.
 // Never add allow-same-origin just to make a decorative preview available offline.
function pvOfflineNotice(key){
 const box=pv('div','a34-offline-preview');
 box.setAttribute('role','status');
 box.append(pv('strong','',ht(key)),pv('p','',tr([
  'Aperçu disponible à la reconnexion. Les données de tournoi déjà chargées restent utilisables hors ligne.',
  'Preview available when reconnected. Previously loaded tournament data remains available offline.',
  'Vorschau nach Wiederverbindung verfügbar. Bereits geladene Turnierdaten bleiben offline nutzbar.',
  'Anteprima disponibile al ripristino della connessione. I dati del torneo già caricati restano disponibili offline.',
  'Vista previa disponible al reconectar. Los datos del torneo ya cargados siguen disponibles sin conexión.',
  'Podgląd dostępny po odzyskaniu połączenia. Wczytane dane turnieju pozostają dostępne offline.'
 ])));
 return box;
}
function stagePreviewFrame(frame,url,lazy=false){
 if(!geckoPreviewLayout){frame.src=url;return;}
 frame.style.setProperty('display','none','important');
 const start=()=>{
  if(!frame.isConnected)return;
  frame.setAttribute('loading','eager');
  frame.addEventListener('load',()=>{
   frame.style.removeProperty('display');
   refitPreviews();
  },{once:true});
  frame.src=url;
 };
 if(!lazy){frame.addEventListener('load',()=>{frame.style.removeProperty('display');refitPreviews();},{once:true});frame.src=url;return;}
 requestAnimationFrame(()=>{
  if(!frame.isConnected)return;
  const canvas=frame.parentElement;
  if(!canvas||typeof IntersectionObserver!=='function'){start();return;}
  const io=new IntersectionObserver(entries=>{
   if(!frame.isConnected){io.disconnect();return;}
   if(entries.some(e=>e.isIntersecting)){io.disconnect();start();}
  },{rootMargin:'300px'});
  io.observe(canvas);
 });
}
function pvStrategy(){
 if(!navigator.onLine)return pvOfflineNotice('strategyPreview');
 const shell=pv('div','r29-strategy-shell'),fallback=pv('div','r29-strategy-fallback');
 const choices=[['global','Défensive','Sécurise le score collectif et limite les risques.'],['balanced','Équilibrée','Favorise le score collectif et les gros scores, avec un risque maîtrisé.'],['high','Offensive','Recherche les gros scores et accepte davantage de risques.']];
 for(const [key,name,detail] of choices){
  const row=pv('div','r29-strategy-row'),art=pv('span','r30-strategy-art');art.setAttribute('aria-hidden','true');window.TMTStrategyArt?.mount(art,key);
  const text=pv('span','r30-strategy-text');text.append(pv('strong','',TMTI18n.t(name)),pv('small','',TMTI18n.t(detail)));
  row.dataset.strategy=key;row.append(art,text);fallback.append(row);
 }
 const frame=pv('iframe','a42-real-strategy');
 frame.title=ht('strategyPreview')+' · '+ht('htmlPreview');
 frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('referrerpolicy','no-referrer');frame.setAttribute('loading','eager');frame.setAttribute('tabindex','-1');frame.setAttribute('aria-hidden','true');
 shell.append(fallback,frame);
 const ready=e=>{if(e.source!==frame.contentWindow||e.data?.type!=='TMT_STRATEGY_PREVIEW_READY')return;shell.dataset.ready='true';window.removeEventListener('message',ready);};
 window.addEventListener('message',ready);setTimeout(()=>window.removeEventListener('message',ready),30000);
 stagePreviewFrame(frame,'./strategy-preview.html?v='+encodeURIComponent(document.querySelector('meta[name="tmt-release"]')?.content||'')+'&lang='+encodeURIComponent(TMTI18n.lang));
 return shell;
}
function pvPairing(enlarged=false){
 const shell=pv('div','tmt-pairing-preview'),poster=pv('img','tmt-pairing-poster');
 const lang=['fr','en','de','it','es','pl'].includes(TMTI18n.lang)?TMTI18n.lang:'en';
 poster.src='./pairing-board-'+lang+'.webp';
 poster.alt=ht('pairing')+' · '+ht('htmlPreview');
 poster.width=1080;
 poster.height=742;
 poster.decoding='async';
 shell.append(poster);
 if(!navigator.onLine)return shell;

 const frame=pv('iframe','a35-real-pairing');
 frame.title=poster.alt;
 frame.loading=enlarged?'eager':'lazy';
 frame.setAttribute('sandbox','allow-scripts');
 frame.setAttribute('referrerpolicy','no-referrer');
 frame.setAttribute('tabindex','-1');
 frame.setAttribute('aria-hidden','true');
 frame.addEventListener('load',()=>shell.classList.add('is-ready'),{once:true});
 const params=new URLSearchParams({v:document.querySelector('meta[name="tmt-release"]')?.content||'',lang});
 frame.src='./pairing-preview.html?'+params;
 shell.append(frame);
 return shell;
}
let previewDialog=null,previewZoomStage=null,previewHeading=null,previewFocus=null;
function fitPreview(stage){
 const canvas=stage.firstElementChild;if(!canvas)return;const rect=stage.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const width=canvas.offsetWidth||540,height=canvas.offsetHeight||408;
 canvas.style.setProperty('--a34-scale',String(Math.min(rect.width/width,rect.height/height)));
}
// Gecko can flush a loading sandboxed iframe from a parent ResizeObserver (Mozilla 2087325).
// The gallery has fixed-aspect stages; on Firefox refit on the relevant layout events.
const geckoPreviewLayout=/Firefox\//.test(navigator.userAgent);
const previewObserver=!geckoPreviewLayout&&typeof ResizeObserver==='function'?new ResizeObserver(entries=>entries.forEach(e=>fitPreview(e.target))):null;
function watchPreview(stage){previewObserver?.observe(stage);requestAnimationFrame(()=>fitPreview(stage));}
function openPreview(key,build,trigger){
 if(!previewDialog){
  previewDialog=pv('dialog','a34-dialog');previewHeading=pv('h3','a34-dialog-title');previewHeading.id='a34-preview-title';previewDialog.setAttribute('aria-labelledby',previewHeading.id);
  const close=pv('button','a34-close',ht('closePreview'));close.type='button';close.onclick=()=>previewDialog.close();
  const bar=pv('div','a34-dialog-head');bar.append(previewHeading,close);previewZoomStage=pv('div','a34-stage a34-zoom-stage');previewDialog.append(bar,previewZoomStage,pv('p','a34-dialog-note',ht('htmlPreview')));document.body.append(previewDialog);
  previewDialog.addEventListener('close',()=>{previewZoomStage.replaceChildren();previewFocus?.focus({preventScroll:true});});watchPreview(previewZoomStage);
 }
 previewFocus=trigger;previewHeading.textContent=ht(key);previewDialog.classList.toggle('a35-pairing-dialog',build===pvPairing);previewDialog.classList.toggle('a42-strategy-dialog',build===pvStrategy);previewZoomStage.replaceChildren(pvCanvas(build,true));previewDialog.showModal();requestAnimationFrame(()=>fitPreview(previewZoomStage));
}
function pvCanvas(build,enlarged=false){const canvas=pv('div','a34-canvas'+(build===pvPairing?' a35-pairing-canvas':build===pvStrategy?' a41-strategy-canvas':''));canvas.append(build(enlarged));return canvas;}
function htmlPreviewCard(key,desc,build){
 const {f,stage}=previewCard(key,desc,'htmlPreview');f.dataset.preview=key;stage.classList.add('a34-stage');if(build===pvStrategy){f.classList.add('a41-strategy-card');stage.classList.add('a41-strategy-stage');}if(build===pvPairing){f.classList.add('a39-pairing-wide');stage.classList.add('a39-pairing-stage');}stage.append(pvCanvas(build));watchPreview(stage);
 const enlarge=pv('button','a34-enlarge',ht('enlarge'));enlarge.type='button';enlarge.setAttribute('aria-label',ht('enlarge')+' : '+ht(key));enlarge.onclick=()=>openPreview(key,build,enlarge);f.querySelector('figcaption').append(enlarge);return f;
}
let previewFitFrame=0;
function refitPreviews(){if(previewFitFrame)return;previewFitFrame=requestAnimationFrame(()=>{previewFitFrame=0;document.querySelectorAll('.a34-stage').forEach(fitPreview);});}
window.addEventListener('resize',refitPreviews);
if(geckoPreviewLayout){window.addEventListener('load',refitPreviews,{once:true});document.fonts?.ready.then(refitPreviews);window.visualViewport?.addEventListener('resize',refitPreviews);}
function refreshPreviewConnectivity(){
 for(const canvas of document.querySelectorAll('.a34-canvas.a41-strategy-canvas')){
  const offline=!!canvas.querySelector('.a34-offline-preview');
  if(offline===!navigator.onLine)continue;
  canvas.replaceChildren(pvStrategy());
 }
}
window.addEventListener('online',refreshPreviewConnectivity);
window.addEventListener('offline',refreshPreviewConnectivity);

function buildPresentation(){
 const wrap=make('div','a30-presentation'),hero=make('div','a30-hero'),features=make('div','a40-hero-features');
 hero.append(make('h2','',ht('headline')));
 const featureIcons=[
  '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  '<rect x="2" y="4" width="15" height="11" rx="1.5"/><path d="M6 19h7m-3.5-4v4"/><rect x="17" y="9" width="5" height="11" rx="1"/><path d="M19.5 17.8h.1"/>',
  '<path d="M3 3l18 18M2 9a16 16 0 0 1 4-2.6M9 5.3A16 16 0 0 1 22 9M5 13a11 11 0 0 1 5-2.7M14 10.5a11 11 0 0 1 5 2.5M8.5 16.5a5 5 0 0 1 5.5-1.1M12 20h.01"/>'
 ];
 for(const [i,key] of ['lead','easeLead','offlineLead'].entries()){
  const row=make('p','a40-hero-feature'),icon=make('span','a40-hero-icon');
  icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+featureIcons[i]+'</svg>';
  row.append(icon,make('span','a40-hero-copy',ht(key)));features.append(row);
 }
 hero.append(features,make('small','',ht('noAccount')));
 const jump=make('button','primary a57-demo-jump',t('try'));jump.type='button';jump.setAttribute('aria-controls','publicDemoLaunch');jump.onclick=()=>{
  const box=document.getElementById('publicDemoLaunch');if(!box)return;
  box.focus({preventScroll:true});box.scrollIntoView({block:'center',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };hero.append(jump);
 const how=make('h3','a30-heading',ht('how')),flow=make('div','a30-flow');
 const icons=[
  "<path d=\"M12 2.8c2.6 1.8 5.3 2.7 8.5 3.2v5.5c0 4.7-3 7.9-8.5 9.8-5.5-1.9-8.5-5.1-8.5-9.8V6c3.2-.5 5.9-1.4 8.5-3.2Z\" stroke-width=\"1.15\"/><path d=\"M12 5.1c.7 1.6 2 2.9 2 4.5 0 1.2-.8 2.2-1.3 3.5h-1.4C10.8 11.8 10 10.8 10 9.6c0-1.6 1.3-2.9 2-4.5ZM10.8 13.1c-.6-2.3-2-3.8-3.5-3.6-1.5.2-1.9 2-.8 3.1.1-.9.8-1.4 1.5-1 .6.3.9.9 1.1 1.5Zm2.4 0c.6-2.3 2-3.8 3.5-3.6 1.5.2 1.9 2 .8 3.1-.1-.9-.8-1.4-1.5-1-.6.3-.9.9-1.1 1.5ZM10.9 14.8c-.3.8-.9 1.3-1.6 1.6.7.3 1.3.2 1.8-.2l.9 1.7.9-1.7c.5.4 1.1.5 1.8.2-.7-.3-1.3-.8-1.6-1.6Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M9.6 14h4.8\" stroke-width=\".85\"/>",
  "<path d=\"M15.5 8a3.5 3.5 0 0 1-7 0V6.5a3.5 3.5 0 0 1 7 0ZM3.5 20v-1.8c0-2.6 2.1-4.6 4.8-5l3.7 2.2 3.4-2.2M3.5 20H12\"/><path d=\"m18.7 14.3 1.1 2.4 2.7.4-1.9 1.9.4 2.7-2.3-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4Z\" fill=\"currentColor\" stroke=\"none\"/>",
  "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"1.5\"/><path d=\"M9 3v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M9 18v3m6-3v3\" stroke-width=\"1.2\"/><path d=\"M10 14a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-1 1M14 10a2.6 2.6 0 0 0-3.7 0l-2.2 2.2a2.6 2.6 0 0 0 3.7 3.7l1-1\" stroke-width=\"1.7\"/>",
  "<path d=\"M8 5H5a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 19 5h-3M8 4h2a2 2 0 0 1 4 0h2v3H8Z\" stroke-width=\"1.1\"/><path d=\"M12 18v-7.9m-1.6 1.65 1.6-1.65 1.6 1.65M12 18c0-3.1-1.7-5-5-5m1.45-1.45L7 13l1.48 1.55M12 18c0-3.1 1.7-5 5-5m-1.45-1.45L17 13l-1.48 1.55\" stroke-width=\".95\"/>",
  "<g stroke-width=\"1.05\" transform=\"rotate(-10 7.6 11.6)\"><rect x=\"3.1\" y=\"5.1\" width=\"9\" height=\"13\" rx=\"1.35\"/><circle cx=\"7.6\" cy=\"9.5\" r=\"1.3\"/><path d=\"M5.2 14.3v-.5a2.4 2.4 0 0 1 4.8 0v.5Z\"/></g><g stroke-width=\"1.05\" transform=\"rotate(10 16.4 11.6)\"><rect x=\"11.9\" y=\"5.1\" width=\"9\" height=\"13\" rx=\"1.35\" fill=\"#f7efdf\"/><circle cx=\"16.4\" cy=\"9.5\" r=\"1.3\"/><path d=\"M14 14.3v-.5a2.4 2.4 0 0 1 4.8 0v.5Z\"/></g>"
];
 const steps=[['admin','adminDesc'],['captain','captainDesc'],['link','linkDesc'],['strategyFlow','strategyFlowDesc'],['pairingFlow','pairingFlowDesc']];
 for(const [i,[k,d]] of steps.entries()){
  const x=make('div','a30-flow-step'),badge=make('span','a30-number',String(i+1)),icon=make('span','a30-symbol');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[i]+'</svg>';x.append(badge,icon,make('strong','',ht(k)),make('p','',ht(d)));flow.append(x);
 }
 const notice=make('p','a30-private',ht('private')),heading=make('h3','a30-heading',ht('preview')),gallery=make('div','a30-gallery');
 gallery.append(htmlPreviewCard('profile','profileDesc',pvProfile),htmlPreviewCard('estimates','estimatesDesc',pvEstimates),htmlPreviewCard('matrix','matrixDesc',pvMatrix),htmlPreviewCard('strategyPreview','strategyPreviewDesc',pvStrategy),htmlPreviewCard('pairing','pairingDesc',pvPairing));
 wrap.append(hero,how,flow,notice,heading,gallery);return wrap;
}
const catalog=q('#publicDemo');const title=make('h2','',t('choose'));title.id='publicDemoTitle';const intro=make('p','muted',t('intro'));const grid=make('div','a27-cards');grid.setAttribute('role','radiogroup');grid.setAttribute('aria-labelledby',title.id);const status=make('p','muted a27-status',t('choose'));status.setAttribute('role','status');const actions=make('div','a27-actions');const restart=b('tour',()=>start(0));const launch=b('launch',async()=>{if(cacheState!=='ready'||!['offline:3','offline:6','offline:8'].includes(selected)||launching)return;const chosen=selected,guided=idx===1;launching=true;launch.disabled=true;try{const ready=await offlineShellReady();if(ready!=='ready'||selected!==chosen||!lastHome){if(lastHome)applyReadiness(ready==='ready'?'unavailable':ready);return;}const u=new URL(homeURL(false)),p={'offline-demo':chosen.slice(8)};if(guided)p.tour='1';u.hash=new URLSearchParams(p).toString();u.searchParams.set('offline-entry',p['offline-demo']);location.assign(u.href);}finally{launching=false;launch.disabled=cacheState!=='ready'||!selected;}},'primary');launch.textContent=t('try');launch.disabled=true;restart.disabled=true;actions.append(restart,launch,status);
const demoBox=make('div','a30-demo-box');demoBox.id='publicDemoLaunch';demoBox.tabIndex=-1;demoBox.setAttribute('role','region');demoBox.setAttribute('aria-labelledby',title.id);demoBox.append(title,intro,grid,actions);
const adminLink=homeLink(ht('adminAccess'),homeURL(true),'a30-admin-link');
adminLink.id='tmtPublicAdminAccess';adminLink.hidden=true;
adminLink.title=ht('adminAccess');adminLink.setAttribute('aria-label',ht('adminAccess'));
adminLink.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 4.5 6v5.5c0 4.2 3 7 7.5 9.5 4.5-2.5 7.5-5.3 7.5-9.5V6L12 3Z"/><circle cx="12" cy="10" r="2"/><path d="M8.5 16v-1a3.5 3.5 0 0 1 7 0v1"/></svg>';
adminLink.append(make('span','a43-admin-text',ht('adminAccess')));
const languageHost=document.getElementById('tmtLang');
languageHost.before(adminLink);
catalog.append(buildPresentation(),demoBox);
const adminBack=homeLink(ht('returnHome'),homeURL(false),'a30-admin-back');adminBack.hidden=!adminMode;$('login').prepend(adminBack);
let selected='',lastHome=false,cacheState='preparing',launching=false,checkGeneration=0,checkTimer=0,prepareUntil=0;
const demoWords={
 preparing:['Préparation du cache hors ligne…','Preparing offline cache…','Offline-Cache wird vorbereitet…','Preparazione cache offline…','Preparando caché sin conexión…','Przygotowywanie pamięci offline…'],
 ready:['Démonstrations disponibles hors ligne','Demos available offline','Demos offline verfügbar','Demo disponibili offline','Demostraciones disponibles sin conexión','Demonstracje dostępne offline'],
 unavailable:['Cache indisponible ou incomplet. Reconnecte-toi puis réessaie.','Offline cache unavailable or incomplete. Reconnect and retry.','Offline-Cache fehlt oder ist unvollständig. Stelle die Verbindung wieder her und versuche es erneut.','Cache offline non disponibile o incompleta. Riconnettiti e riprova.','Caché sin conexión no disponible o incompleta. Vuelve a conectarte e inténtalo de nuevo.','Pamięć offline niedostępna lub niekompletna. Połącz się i spróbuj ponownie.'],
 fictional:['Données fictives','Fictional data','Fiktive Daten','Dati fittizi','Datos ficticios','Dane fikcyjne']
};
const cacheIcon=make('span','a27-cache-icon');cacheIcon.setAttribute('aria-hidden','true');
const cacheText=make('span','a27-cache-text');
const retryCache=b('retry',()=>void load());retryCache.classList.add('a27-cache-retry');retryCache.hidden=true;
status.replaceChildren(cacheIcon,cacheText,retryCache);
const radios=[];
for(const size of [3,6,8]){
 const label=make('label','a27-card'),radio=make('input');radio.type='radio';radio.name='public-demo';radio.value='offline:'+size;radio.disabled=true;
 const copy=make('span','');copy.append(make('strong','',size+' '+tr(['joueurs','players','Spieler','giocatori','jugadores','graczy'])),make('small','',tr(demoWords.fictional)));
 label.append(radio,copy);grid.append(label);radios.push(radio);
 radio.addEventListener('change',()=>{if(cacheState!=='ready'||radio.disabled)return;selected=radio.value;launch.disabled=launching;syncNext();});
}
function applyReadiness(state){
 cacheState=state;status.dataset.cacheState=state;
 // Fixed inline glyphs; no extra asset or font dependency.
 const paths={preparing:'<circle cx="12" cy="12" r="9" opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9"/>',ready:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',unavailable:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>'};
 cacheIcon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+paths[state]+'</svg>';
 cacheText.textContent=tr(demoWords[state]);retryCache.hidden=state!=='unavailable';
 const ready=state==='ready';
 for(const radio of radios){radio.disabled=!ready;if(!ready)radio.checked=false;}
 if(!ready)selected='';
 launch.disabled=!ready||!selected||launching;restart.disabled=!ready;syncNext();
}
async function offlineShellReady(){
 const workers=navigator.serviceWorker;
 if(!workers||!window.isSecureContext)return 'unavailable';
 const sw=workers.controller;if(!sw)return navigator.onLine?'preparing':'unavailable';
 return new Promise(resolve=>{
  const c=new MessageChannel(),finish=state=>{clearTimeout(timer);c.port1.close();resolve(state);};
  const timer=setTimeout(()=>finish('unavailable'),2500);
  c.port1.onmessage=e=>finish(e.data?.ready===true&&e.data.release===document.querySelector('meta[name="tmt-release"]')?.content?'ready':'unavailable');
  try{sw.postMessage({type:'TMT_OFFLINE_READY'},[c.port2]);}catch{finish('unavailable');}
 });
}
async function checkReady(generation){
 const state=await offlineShellReady();if(generation!==checkGeneration||!lastHome)return;
 if(state==='preparing'&&Date.now()<prepareUntil){applyReadiness('preparing');checkTimer=setTimeout(()=>void checkReady(generation),1000);return;}
 applyReadiness(state==='preparing'?'unavailable':state);
}
function load(){
 clearTimeout(checkTimer);const generation=++checkGeneration;prepareUntil=Date.now()+30000;
 if(cacheState!=='ready')applyReadiness('preparing');
 void checkReady(generation);
}
function checkHome(){if(lastHome)load();}
navigator.serviceWorker?.addEventListener('controllerchange',checkHome);
window.addEventListener('online',checkHome);
window.addEventListener('offline',checkHome);
window.addEventListener('focus',checkHome);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkHome();});
function sync(){const home=publicLanding;catalog.hidden=!home;adminLink.hidden=!home;document.body.classList.toggle('a30-public-home',home);const wasHome=lastHome;lastHome=home;if(home&&!wasHome){load();if(geckoPreviewLayout)refitPreviews();}if(!home&&wasHome){++checkGeneration;clearTimeout(checkTimer);}if(!home&&idx>=0&&idx<2)stop(false);}
window.TMTPublicDemo={sync,visibility(r,save){const wrap=make('span','a27-vis');const toggle=b(r.is_public?'pub':'priv',async()=>{if(confirm(t(r.is_public?'hide':'confirm')))await save(!r.is_public);});toggle.setAttribute('aria-pressed',String(!!r.is_public));wrap.append(toggle);if(r.inactive_sessions>0)wrap.append(make('small','muted',r.inactive_sessions+' '+t('idle')));return wrap;}};
// The overlay is an SVG cut-out, not a clone: the real highlighted controls remain usable.
const layer=make('div','a28-layer');layer.hidden=true;const ns='http://www.w3.org/2000/svg',S=tag=>document.createElementNS(ns,tag),svg=S('svg'),defs=S('defs'),mask=S('mask'),maskBase=S('rect'),holes=S('g'),shade=S('rect'),rims=S('g');mask.id='a28-cutout';mask.setAttribute('maskUnits','userSpaceOnUse');mask.setAttribute('maskContentUnits','userSpaceOnUse');maskBase.setAttribute('fill','white');holes.setAttribute('fill','black');mask.append(maskBase,holes);defs.append(mask);shade.setAttribute('fill','rgba(25,21,15,.72)');shade.setAttribute('mask','url(#a28-cutout)');rims.setAttribute('fill','none');rims.setAttribute('stroke','#c8a562');rims.setAttribute('stroke-width','4');rims.setAttribute('mask','url(#a28-cutout)');svg.setAttribute('preserveAspectRatio','none');svg.append(defs,shade,rims);layer.append(svg);document.body.append(layer);
const tip=make('aside','a28-tip');tip.hidden=true;tip.setAttribute('role','dialog');tip.setAttribute('aria-modal','false');const kicker=make('div','a28-kicker'),cross=b('skip',()=>stop(true),'a28-cross');cross.textContent='×';cross.setAttribute('aria-label',t('skip'));const h=make('h3','');h.id='a28-title';tip.setAttribute('aria-labelledby',h.id);const copy=make('p',''),meter=make('progress','');meter.max=stepOrder.length;meter.setAttribute('aria-label',t('tour'));const foot=make('div','a28-foot');const skip=b('skip',()=>stop(true),'a28-skip'),back=b('back',()=>go(stepOrder[stepOrder.indexOf(idx)-1])),next=b('next',advance,'primary');foot.append(skip,back,next);tip.append(kicker,cross,h,copy,meter,foot);layer.append(tip);
let idx=-1,flashTimer=0,fadeTimer=0,frame=0,lastPhase='',targetFn=null,flashMode=false,attemptedDemo=false,placementRetry=false,listOpened=false,scoreSaved=false,delegateSaved=false,riskSaved=false,examples=null,lastTargetKey='',lastGeometry='',acceptExplained=false,matrixExplained=false,focusWasActive=false,strategyRoom=0,scrollGraceUntil=0,enterPending=false;
// A32: a guided launch is a one-shot navigation instruction, not a stored preference.
let guidedLaunch=false;
if(!adminPreviewRequested&&(dynamicDemo||localDemo)&&params.get('tour')==='1'){try{const u=new URL(location.href),p=new URLSearchParams(u.hash.slice(1));p.delete('tour');u.hash=p.toString();history.replaceState(history.state,'',u);guidedLaunch=true;}catch{/* A manual restart remains available. */}}
function stop(mark=false,keepReserve=false){if(!keepReserve)window.PairingUI?.setGuideReserve(0);document.body.classList.remove('a28-strategy-step','a28-live-step');document.body.style.removeProperty('--a28-strategy-room');strategyRoom=0;idx=-1;targetFn=null;flashMode=false;placementRetry=false;clearTimeout(flashTimer);clearTimeout(fadeTimer);cancelAnimationFrame(frame);frame=0;hideLayer();tip.hidden=true;lastTargetKey=lastGeometry='';scrollGraceUntil=0;enterPending=false;layer.classList.remove('a28-fade','a58-enter');}

function visible(e){if(e?.parts)return e.parts.some(visible);return !!(e&&e.isConnected&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');}
function hideLayer(){layer.style.visibility='hidden';if(layer.matches(':popover-open'))layer.hidePopover();layer.hidden=true;if(layer.parentNode!==document.body)document.body.append(layer);layer.removeAttribute('popover');}
function showLayer(host){host=host||document.body;if(layer.parentNode!==host){if(layer.matches(':popover-open'))layer.hidePopover();host.append(layer);}if(host!==document.body&&typeof layer.showPopover==='function'){if(!layer.hasAttribute('popover'))layer.setAttribute('popover','manual');if(layer.hidden)layer.hidden=false;if(!layer.matches(':popover-open')){try{layer.showPopover();}catch{layer.removeAttribute('popover');}}}else{if(layer.matches(':popover-open'))layer.hidePopover();layer.removeAttribute('popover');if(layer.hidden)layer.hidden=false;}}
// Use the measured overlay, not innerWidth (which includes the scrollbar).
// Every fully visible target has the same margin on all four sides.
function rect(e,view,pad=6){
 if(e?.parts){const rs=e.parts.filter(visible).map(x=>rect(x,view,0)).filter(Boolean);if(!rs.length)return null;return TMTSpotlight.highlightRect({left:view.left+Math.min(...rs.map(r=>r.l)),top:view.top+Math.min(...rs.map(r=>r.top)),right:view.left+Math.max(...rs.map(r=>r.right)),bottom:view.top+Math.max(...rs.map(r=>r.bottom))},view,[],pad);}
 const r=e.getBoundingClientRect(),clips=[];
 // A fixed board/top-layer dialog is not clipped by its normal-flow ancestors.
 for(let p=getComputedStyle(e).position==='fixed'?null:e.parentElement;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){
  const cs=getComputedStyle(p),b=p.getBoundingClientRect(),sx=p.offsetWidth?b.width/p.offsetWidth:1,sy=p.offsetHeight?b.height/p.offsetHeight:1;
  const x=b.left+p.clientLeft*sx,y=b.top+p.clientTop*sy;
  const clip={};
  if(/auto|scroll|hidden|clip/.test(cs.overflowX)){clip.left=x;clip.right=x+p.clientWidth*sx;}
  if(/auto|scroll|hidden|clip/.test(cs.overflowY)){clip.top=y;clip.bottom=y+p.clientHeight*sy;}
  clips.push(clip);
  if(cs.position==='fixed'||p.matches('dialog[open]'))break;
 }
 return TMTSpotlight.highlightRect(r,view,clips,pad);
}
// Resolve exercise cells from real session data; never edit a user's estimates for the tutorial.
function getExamples(){
 const m=match(),member=who();
 if(!m||!member?.player_id)return null;
 if(examples?.matchId===m.id)return examples;
 const own=roster(m.own_team_id),away=roster(m.opponent_team_id),captain=own.find(p=>p.id===member.player_id);
 if(!captain||!away.length)return null;
 const players=own.filter(p=>p.id!==captain.id),valid=(p,o)=>labels.includes(value(m.id,p.id,o.id)),cell=(p,o)=>p&&o?{playerId:p.id,opponentId:o.id,missing:!valid(p,o)}:null;
 const personal=cell(captain,away.find(o=>!valid(captain,o))||away[0]);
 const teammate=players.find(p=>away.some(o=>!valid(p,o)))||players[0];
 const delegated=cell(teammate,teammate&&(away.find(o=>!valid(teammate,o))||away[0]));
 let risk=null;
 for(const p of [teammate,...players.filter(x=>x!==teammate)].filter(Boolean)){
  const o=away.find(o=>valid(p,o)&&!explosive(m.id,p.id,o.id)&&!(p.id===delegated?.playerId&&o.id===delegated?.opponentId));
  if(o){risk=cell(p,o);break;}
 }
 return examples={matchId:m.id,personal,delegated,risk};
}
const sameCell=(e,c)=>!!(e&&c&&e.playerId===c.playerId&&e.opponentId===c.opponentId);
const findRow=(host,c)=>c&&[...host.querySelectorAll('.foe')].find(e=>e.dataset.tmtEstimatePlayer===c.playerId&&e.dataset.tmtEstimateOpponent===c.opponentId);
const missing=()=>findRow($('entries'),getExamples()?.personal)||q('#entries .foe.todo')||q('#entries .foe')||$('entries');
const dialogCell=()=>{const d=$('estimateDialog');return {playerId:d.dataset.tmtEstimatePlayer,opponentId:d.dataset.tmtEstimateOpponent};};
const exerciseCopy={
 personal:["Choisis un adversaire pour consulter sa liste. Tu peux aussi revoir une estimation déjà enregistrée.","Select an opponent to read their list. You can also review an existing estimate.","Wähle einen Gegner, um seine Liste zu lesen. Du kannst auch eine vorhandene Einschätzung prüfen.","Seleziona un avversario per leggere la lista. Puoi anche rivedere una stima esistente.","Selecciona un rival para leer su lista. También puedes revisar una estimación existente.","Wybierz przeciwnika, aby przeczytać rozpiskę. Możesz też przejrzeć istniejącą ocenę."],
 delegate:["Toutes les estimations des coéquipiers sont déjà renseignées dans cette session. Entraîne-toi à modifier celle indiquée, puis clique sur un score pour l’enregistrer.","All teammate estimates are already filled in this session. Practise editing the indicated estimate and click a score to save.","Alle Einschätzungen der Mitspieler sind bereits erfasst. Übe das Bearbeiten der markierten Einschätzung und speichere einen Punktebereich.","Tutte le stime dei compagni sono già compilate. Modifica quella indicata e salva un punteggio.","Todas las estimaciones de los compañeros están completas. Practica modificando la indicada y guarda una puntuación.","Wszystkie oceny drużyny są już uzupełnione. Zmień wskazaną ocenę i zapisz wynik."],
 noRisk:["Aucune autre estimation non explosive n’est disponible dans cette session. Tu peux poursuivre.","No other non-explosive estimate is available in this session. You can continue.","Keine weitere nicht explosive Einschätzung verfügbar. Du kannst fortfahren.","Non ci sono altre stime non esplosive disponibili. Puoi continuare.","No hay otra estimación no explosiva disponible. Puedes continuar.","Brak innej oceny bez oznaczenia ryzyka. Możesz kontynuować."],
 wrong:["Reviens à la liste et ouvre l’estimation indiquée.","Return to the list and open the indicated estimate.","Kehre zur Liste zurück und öffne die markierte Einschätzung.","Torna alla lista e apri la stima indicata.","Vuelve a la lista y abre la estimación indicada.","Wróć do listy i otwórz wskazaną ocenę."],
 riskCheck:["Coche « Matchup explosif (±5 points) » : le risque sera pris en compte dans les recommandations.","Tick Explosive matchup (±5 points): the risk will be considered in recommendations.","Markiere Explosives Matchup (±5 Punkte): Das Risiko wird bei Empfehlungen berücksichtigt.","Seleziona Incontro esplosivo (±5 punti): il rischio sarà considerato nei consigli.","Marca Cruce explosivo (±5 puntos): el riesgo se tendrá en cuenta en las recomendaciones.","Zaznacz Ryzykowne starcie (±5 punktów): ryzyko zostanie uwzględnione w rekomendacjach."],
 riskSave:["Clique maintenant sur le score déjà sélectionné pour enregistrer le risque sans modifier l’estimation.","Now click the existing score to save the risk without changing the estimate.","Klicke jetzt den bisherigen Punktebereich, um das Risiko zu speichern.","Clicca ora il punteggio esistente per salvare il rischio senza cambiare la stima.","Pulsa ahora la puntuación existente para guardar el riesgo sin modificar la estimación.","Kliknij teraz dotychczasowy wynik, aby zapisać ryzyko bez zmiany oceny."]
};
function supplementTarget(kind){
 const c=getExamples()?.[kind],d=$('estimateDialog'),risk=kind==='risk',host=$('captainSupplement'),toggle=host?.querySelector('.supplement-toggle');
 if(!c)return group('supplement-unavailable',toggle||host||$('entrySection'));
 if(d.open){
  if(!sameCell(dialogCell(),c))return group('wrong-estimate',$('estimateBack'));
  if(risk){
   const check=$('a14Risk'),label=check.closest('label'),score=$('scores').querySelector('[aria-pressed=true]')||$('scores');
   return check.checked?group('risk-save',score,[label],[$('scores')]):group('risk-check',label,[score]);
  }
  return group('delegate-score',$('scores'),[],[$('scores').querySelector('button')]);
 }
 if(!toggle||toggle.getAttribute('aria-expanded')!=='true')return group('supplement-toggle-'+kind,toggle||host);
 const player=[...host.querySelectorAll('.supplement-head')].find(e=>e.dataset.supplementAnchor==='player:'+c.playerId);
 if(!player)return group('supplement-toggle-'+kind,toggle);
 const row=findRow(host,c);
 if(player.getAttribute('aria-expanded')!=='true'||!row)return group('supplement-player-'+kind,player);
 return group('supplement-row-'+kind,row);
}
const group=(key,primary,others=[],fallback=[])=>({key,primary,els:[primary,...others],fallback});
const region=(...parts)=>({parts});
// R52: target the actual responsive round grid and shared validation.
function roundTargets(part='all'){
 if(visible($('playerRoundReadout'))){
  const readout=$('playerRoundReadout'),groups=[...readout.querySelectorAll('.r49-round-group')],target=part==='match'?groups[0]:part==='scenario'?groups[1]:readout;
  return group('round-player-'+part,target,[],groups);
 }
 const opponent=$('opponent'),deploy=$('deploy'),objective=$('primary'),validate=$('validateRound');
 const match=region($('roundEncounterTitle'),opponent?.closest('label')),scenario=deploy?.closest('.scenario-panel'),fields=[opponent,deploy,objective];
 const pending=fields.find(e=>visible(e)&&!e.disabled&&!e.value);
 const primary=part==='match'?opponent:part==='scenario'?(fields.slice(1).find(e=>visible(e)&&!e.disabled&&!e.value)||deploy):pending||(!validate?.disabled&&visible(validate)?validate:opponent);
 const action=visible(validate)?[validate]:[];
 const els=part==='match'?[match,...action]:part==='scenario'?[scenario,...action]:[match,scenario,...action];
 const compact=matchMedia('(max-width:760px)').matches;
 return {key:'round-'+part+'-'+(compact?'compact':'wide')+'-'+(primary?.id||'none'),primary:primary||$('captainControls'),els,fallback:[primary,...fields,...action].filter(Boolean)};
}
function roundMatchTarget(){return roundTargets('match');}
function focusButton(){return [...$('pairingDialog').querySelectorAll('.p-focus')].find(visible);}
function focused(){return document.body.classList.contains('workspace-focused');}
function poolOverview(){const d=$('pairingDialog'),own=d.querySelector('.p-pool.own'),away=d.querySelector('.p-pool.away');return group('pools',away||own,[own],[away,own]);}
function eligibleCards(side){return [...$('pairingDialog').querySelectorAll('button.p-card[data-pairing-side="'+side+'"]')].filter(e=>visible(e)&&!e.disabled&&e.getAttribute('aria-disabled')!=='true');}
function roleRegions(phase){return [...$('pairingDialog').querySelectorAll('.p-lane')].map(l=>phase==='def'?region(l.querySelector('.p-role.defence'),l.querySelector('.p-defender')):region(l.querySelector('.p-role.attack'),l.querySelector('.p-first-attacker'),l.querySelector('.p-second-attacker')));}
function acceptOverview(){const d=$('pairingDialog'),lanes=[...d.querySelectorAll('.p-lane')];return group('accept-locations',lanes[0],lanes.slice(1),eligibleCards('away'));}
function defenderSlot(side){return q('#pairingDialog .p-role.defence.'+side)?.parentElement.querySelector('.p-defender');}
function ownDefenderSelected(){return defenderSlot('own')?.dataset.pairingSide==='own';}
function defenderTarget(side){
 const d=$('pairingDialog'),pool=d.querySelector('.p-pool.'+side),slot=defenderSlot(side),confirm=d.querySelector('.pv-action');
 const canConfirm=side==='away'&&confirm&&!confirm.disabled;
 return group('defender-'+side+(canConfirm?'-confirm':''),canConfirm?confirm:pool,[slot,...(canConfirm?[pool]:[])],eligibleCards(side));
}
function recommendationTarget(){const d=$('pairingDialog'),cards=[...d.querySelectorAll('.p-card.recommended')].filter(visible),hints=d.querySelector('.p-decision-hints')||d.querySelector('.p-decision');if(!cards.length)return group('recommendation-pending',hints);return group('recommended',cards[0],[...cards.slice(1),hints],cards);}
function pairingTargets(){
 const d=$('pairingDialog'),phase=d.dataset.phase,confirm=d.querySelector('.pv-action'),decision=d.querySelector('.p-decision'),own=d.querySelector('.p-pool.own'),away=d.querySelector('.p-pool.away');
 if(phase==='done')return group('pair-done',d.querySelector('.p-results'));
 if(phase==='accept'&&confirm?.disabled)return acceptOverview();
 const count=side=>eligibleCards(side).filter(b=>b.getAttribute('aria-pressed')==='true').length;
 const side=(phase==='def'&&count('own')>0||phase==='offer'&&count('own')>=2)?'away':'own',pool=side==='own'?own:away,other=side==='own'?away:own;
 const primary=confirm&&!confirm.disabled?decision||confirm:pool||decision;
 return group('pair-'+phase+'-'+side,primary,[pool,other,...roleRegions(phase==='def'?'def':'offer'),decision].filter(e=>e!==primary),[pool,other,confirm]);
}
const phonePortrait=()=>matchMedia('(max-width:700px) and (orientation:portrait)').matches;
function getTarget(i){switch(i){
 case 0:return group('tournament',grid,[launch],[grid.querySelector('.a27-card')]);
 case 1:return group('launch',launch);
 case 2:return roundTargets();
 case 3:return $('estimateDialog')?.open?(sameCell(dialogCell(),getExamples()?.personal)?group('army',$('army'),[...[$('estimateDialog').querySelector('.detailhead > .list-title'),$('estimateAwayName')].filter(visible)]):group('wrong-estimate',$('estimateBack'))):group('missing-army',missing());
 case 4:return $('estimateDialog')?.open?(sameCell(dialogCell(),getExamples()?.personal)?{key:'score',primary:$('scores'),els:[region($('a14Risk')?.closest('label'),$('scores'))],fallback:[$('scores')?.querySelector('button')]}:group('wrong-estimate',$('estimateBack'))):group('missing-score',missing());
 case 5:return supplementTarget('delegated');
 case 6:return supplementTarget('risk');
 case 7:return group('matrix-whole',$('matrix')||$('matrixSection'));
 case 8:return group('strategy',q('.p-strategies'),[],[q('.p-strategies label')]);
 case 9:return group('fullscreen',focusButton());
 case 10:return poolOverview();
 case 11:return defenderTarget('own');
 case 28:return defenderTarget('away');
 case 12:case 15:return pairingTargets();
 case 13:return acceptOverview();
 case 14:return recommendationTarget();
 case 20:case 21:{
  const icon=$('matrix')?.querySelector(i===20?'.captain-estimate-mark':'.a14-risk-label');
  return group(i===20?'captain-star':'explosive-icon',icon);
 }
 case 19:case 16:{const hold=q('.p-matrix-hold'),panel=q('.p-matrix-panel');if(visible(hold)){if(hold.getAttribute('aria-pressed')==='true'&&visible(panel))return group('matrix-held',panel,[hold],[hold]);return group('matrix-hold',hold);}return i===19?group('pairing-matrix-whole',q('.p-matrix')||panel):group('updated-matrix',panel,[],[q('.p-matrix'),q('.p-matrix .p-confirmed'),hold]);}
 case 17:return group('results',q('.p-results'),[],[q('.p-results summary')]);
 case 18:return group('book',$('a16Guide')?.open?$('a16Guide'):$('a16GuideButton'),[],[$('a16GuideButton')]);
 case 22:return group('pairing-log',q('#pairingDialog .p-pairing-history summary'),[],[q('#pairingDialog .p-results summary')]);
 case 23:return group('live-pairing-toggle',q('#livePairingPreviewToggle'),[q('#livePairingOverview')]);
 case 24:case 26:return group('access-profile',q('#chooseProfile .profile-heading'),[q('#profileGrid')]);
 case 25:return group('access-key',$('inviteTeam'),[$('inviteResult'),$('revokeTeam')]);
 case 27:return group('player-estimates',$('entryHelp'),[q('#entries > :first-child')],[$('tabEstimates')]);

 }}
function normalize(v){return v?.els?v:group('flash',v);}
function syncNext(){
 if(idx===3&&$('estimateDialog')?.open&&sameCell(dialogCell(),getExamples()?.personal))listOpened=true;
 next.disabled=idx===24||idx===26||(idx===0||idx===1)&&(!selected||cacheState!=='ready'||launching)||idx===3&&!listOpened||idx===4&&!scoreSaved||idx===5&&!delegateSaved&&!!getExamples()?.delegated||idx===6&&!riskSaved&&!!getExamples()?.risk||idx===9&&!focused()||idx===11&&!ownDefenderSelected()||idx===28||idx===12||idx===15;
}
function exerciseText(v){
 if(matrixGuideStep(idx)){const mobile=['matrix-hold','matrix-held'].includes(v.key),msg=mobile?['Maintiens le bouton Matrice pour consulter les appariements validés. Relâche-le, puis poursuis.','Hold MATRIX to view the confirmed matchups. Release it, then continue.','Halte MATRIX gedrückt, um die bestätigten Paarungen zu sehen. Lass los und fahre fort.','Tieni premuto MATRICE per vedere gli abbinamenti confermati. Rilascia e prosegui.','Mantén pulsado MATRIZ para ver los emparejamientos confirmados. Suelta y continúa.','Przytrzymaj MACIERZ, aby zobaczyć potwierdzone pary. Puść i kontynuuj.']:steps[idx][1];const text=idx>=19?(mobile?tr(['Maintiens Matrice. ','Hold MATRIX. ','Halte MATRIX. ','Tieni premuto MATRICE. ','Mantén MATRIZ. ','Przytrzymaj MACIERZ. ']):'')+tr(steps[idx][1]):tr(msg);if(copy.textContent!==text)copy.textContent=text;return;}
 if(idx===14){
 const fallback=["Si aucun joueur n’est encore mis en évidence, consulte les conseils du moteur. Tu peux poursuivre et choisir librement.","If no player is highlighted yet, read the engine’s advice. You can continue and choose freely.","Wenn noch kein Spieler markiert ist, lies die Hinweise des Algorithmus. Du kannst frei wählen.","Se nessun giocatore è ancora evidenziato, leggi i consigli del motore. Puoi scegliere liberamente.","Si todavía no hay jugadores destacados, consulta los consejos del motor. Puedes elegir libremente.","Jeśli żaden gracz nie jest jeszcze wyróżniony, przeczytaj wskazówki silnika. Możesz wybierać dowolnie."];
 const s=tr(v.key==='recommendation-pending'?fallback:steps[idx][1]);if(copy.textContent!==s)copy.textContent=s;return;
 }
 if(idx<3||idx>6)return;
 let msg=steps[idx][1],ex=getExamples();
 if(v.key==='wrong-estimate')msg=exerciseCopy.wrong;
 else if(idx===3&&!ex?.personal?.missing)msg=exerciseCopy.personal;
 else if(idx===5&&ex?.delegated&&!ex.delegated.missing)msg=exerciseCopy.delegate;
 else if(idx===6&&!ex?.risk)msg=exerciseCopy.noRisk;
 else if(idx===6&&v.key==='risk-check')msg=exerciseCopy.riskCheck;
 else if(idx===6&&v.key==='risk-save')msg=exerciseCopy.riskSave;
 const s=tr(msg);if(copy.textContent!==s)copy.textContent=s;
}
function scrollTarget(){if(!frame)frame=requestAnimationFrame(draw);}
// Match the scaled focused board and the visible Safari viewport, not the layout viewport.
function syncSpotlightViewport(){const v=window.visualViewport,desired={x:v?.offsetLeft||0,y:v?.offsetTop||0,w:v?.width||document.documentElement.clientWidth,h:v?.height||innerHeight};for(const k of ['w','h']){const value=desired[k]+'px';if(layer.style.getPropertyValue('--a28-'+k)!==value)layer.style.setProperty('--a28-'+k,value);}for(const k of ['x','y'])if(!layer.style.getPropertyValue('--a28-'+k))layer.style.setProperty('--a28-'+k,desired[k]+'px');const b=svg.getBoundingClientRect();for(const k of ['x','y']){const delta=desired[k]-b[k];if(Math.abs(delta)>.25){const previous=parseFloat(layer.style.getPropertyValue('--a28-'+k))||0;layer.style.setProperty('--a28-'+k,(previous+delta)+'px');}}}
// R58: smooth guided navigation; geometry still follows the actual DOM on every frame.
const reducedGuideMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function scrollSpotlightTarget(e,block='center',progressive=false){
 if(!visible(e)||focused()&&e.closest?.('#pairingDialog .p-active-board')||e.id==='a16Guide')return;
 const smooth=progressive&&!flashMode&&!reducedGuideMotion(),behavior=smooth?'smooth':'instant';
 if(smooth)scrollGraceUntil=performance.now()+550;
 if(idx===7&&phonePortrait()){const h=window.visualViewport?.height||innerHeight;const old=e.style.scrollMarginTop;e.style.scrollMarginTop=(Math.min(180,Math.floor(h*.30))+12)+'px';e.scrollIntoView({block:'start',inline:'nearest',behavior});e.style.scrollMarginTop=old;return;}
 e.scrollIntoView({block,inline:'nearest',behavior});
}
function revealSpotlight(){
 if(enterPending){enterPending=false;if(!flashMode&&!reducedGuideMotion())layer.classList.add('a58-enter');}
 layer.style.visibility='visible';
}
function renderShade(rs,W,H){const key=JSON.stringify([W,H,rs.map(r=>[r.l,r.top,r.right,r.bottom].map(v=>Math.round(v*10)/10))]);if(key===lastGeometry)return;lastGeometry=key;shade.setAttribute('opacity',rs.length?'1':'0');svg.setAttribute('viewBox','0 0 '+W+' '+H);for(const n of [mask,maskBase,shade]){n.setAttribute('x',0);n.setAttribute('y',0);n.setAttribute('width',W);n.setAttribute('height',H);}holes.replaceChildren();rims.replaceChildren();for(const r of rs){for(const host of [holes,rims]){const e=S('rect');for(const [k,v] of Object.entries({x:r.l,y:r.top,width:r.w,height:r.h,rx:7}))e.setAttribute(k,v);host.append(e);}}}
function draw(){frame=0;if(!targetFn)return;if(idx===9&&!focusWasActive&&focused()){go(10);return;}const modal=[...document.querySelectorAll('dialog[open]')].find(d=>d.id!=='a16Guide');if(modal&&(modal.id!=='estimateDialog'||idx<3||idx>6)){hideLayer();frame=requestAnimationFrame(draw);return;}
 syncNext();let v=normalize(targetFn());if(!visible(v.primary)){if(flashMode){stop(false);return;}const alternate=[...v.fallback,...v.els,idx<2?catalog:$('workspaceTabs')].find(e=>visible(e)&&!e.parts);if(alternate)v=group(v.key+'-fallback',alternate);}
 if(!flashMode)exerciseText(v);if(v.key!==lastTargetKey){lastTargetKey=v.key;placementRetry=false;scrollGraceUntil=0;enterPending=!flashMode;layer.classList.remove('a58-enter');layer.style.visibility='hidden';scrollSpotlightTarget(v.primary,'center',true);frame=requestAnimationFrame(draw);return;}
 showLayer(modal||document.body);syncSpotlightViewport();
 const view=svg.getBoundingClientRect(),W=view.width,H=view.height;
 if(W<=1||H<=1){layer.style.visibility='hidden';frame=requestAnimationFrame(draw);return;}
 const docked=!flashMode&&phonePortrait()&&(idx===7||idx===18||boardGuideStep(idx)&&focused());const boardDock=docked&&boardGuideStep(idx);const band=docked?Math.min(idx===18?210:180,Math.floor(H*(idx===18?.38:.30))):0;
 window.PairingUI?.setGuideReserve(boardDock?band:0);
 const board=boardDock?q('#pairingDialog .p-active-board'):null;
 if(boardDock&&(!board||board.getBoundingClientRect().top<view.top+band-2)){layer.style.visibility='hidden';frame=requestAnimationFrame(draw);return;}
 const rects=els=>[...new Set(els.filter(visible))].map(e=>rect(e,view)).filter(r=>r&&r.w>1&&r.h>1);
 let rs=rects(v.els);if(docked&&idx===7)rs=rs.map(r=>({...r,top:Math.max(r.top,band),h:r.bottom-Math.max(r.top,band)})).filter(r=>r.h>1);if(!rs.length&&!docked)rs=rects(v.fallback);if(!rs.length){if(flashMode){stop(false);return;}if(performance.now()<scrollGraceUntil){layer.style.visibility='hidden';frame=requestAnimationFrame(draw);return;}if(!docked&&!placementRetry&&!focused()&&visible(v.primary)){placementRetry=true;layer.style.visibility='hidden';scrollSpotlightTarget(v.primary,'start');frame=requestAnimationFrame(draw);return;}}
 const popup=$('a14-strategy-popup');if(idx===8&&visible(popup)||matrixGuideStep(idx)&&v.key==='matrix-held'){tip.hidden=true;renderShade(idx===8?[...rs,...rects([popup])]:rs,W,H);revealSpotlight();frame=requestAnimationFrame(draw);return;}
 if(!flashMode){tip.hidden=false;tip.classList.toggle('a28-mobile-dock',docked);tip.style.maxWidth=Math.max(1,Math.floor(W-20))+'px';tip.style.maxHeight=Math.max(1,Math.floor(docked?band-16:H-20))+'px';tip.style.height=docked?Math.max(1,band-16)+'px':'';tip.classList.remove('a28-compact');
 if(docked){tip.style.left='10px';tip.style.top='8px';tip.dataset.side='none';tip.style.setProperty('--arrow','0px');renderShade(rs,W,H);revealSpotlight();frame=requestAnimationFrame(draw);return;}
 let preferred=idx===8?'bottom':null;
 let place=TMTSpotlight.place(rs,W,H,tip.offsetWidth,tip.offsetHeight,preferred);
 if(idx===8&&W>700&&rs.length&&place?.side!=='bottom'&&!strategyRoom&&H>tip.offsetHeight+rs[0].h+55){strategyRoom=Math.ceil(Math.max(0,tip.offsetHeight+30-rs[0].top));if(strategyRoom>0){document.body.style.setProperty('--a28-strategy-room',strategyRoom+'px');frame=requestAnimationFrame(draw);return;}}
 if(!place){tip.classList.add('a28-compact');place=TMTSpotlight.place(rs,W,H,tip.offsetWidth,tip.offsetHeight,preferred);}
 // On a small viewport, focus the actual next actionable control instead of
 // cutting an unrelated slice from the highlighted rectangle to fit the tip.
 if(!place&&![7,10,19,20,21,11,12,15,28].includes(idx)&&!(idx===3&&v.key==='army')&&!(phonePortrait()&&boardGuideStep(idx))){for(const e of [v.primary,...v.fallback]){const one=rects([e]);if(!one.length)continue;const p=TMTSpotlight.place(one,W,H,tip.offsetWidth,tip.offsetHeight,preferred);if(p){rs=one;place=p;break;}}}
 if(!place&&rs.length&&performance.now()<scrollGraceUntil){layer.style.visibility='hidden';frame=requestAnimationFrame(draw);return;}
 if(!place&&rs.length&&!placementRetry&&!focused()){placementRetry=true;layer.style.visibility='hidden';scrollSpotlightTarget(v.primary,'start');frame=requestAnimationFrame(draw);return;}
 if(!place&&idx===3&&v.key==='army'){tip.classList.add('a28-compact');preferred='bottom';place=TMTSpotlight.place(rs,W,H,tip.offsetWidth,tip.offsetHeight,preferred);}
 if(!place){place=TMTSpotlight.dock(rs,W,H,tip.offsetWidth,tip.offsetHeight);if(!place){layer.style.visibility='hidden';tip.hidden=true;frame=requestAnimationFrame(draw);return;} }
 if(place){tip.style.left=place.x+'px';tip.style.top=place.y+'px';tip.dataset.side=place.gap>28?'none':place.side;tip.style.setProperty('--arrow',(place.arrow||0)+'px');}
 }
 renderShade(rs,W,H);revealSpotlight();frame=requestAnimationFrame(draw);}
function phaseStep(ph){return ({def:11,offer:12,accept:acceptExplained?15:13,done:17})[ph];}
function hasConfirmedMatch(){return !!q('#pairingDialog .p-matrix .p-confirmed');}
function go(i){
 if(i<0||i>=steps.length)return;
 if(i===2){listOpened=false;scoreSaved=false;delegateSaved=false;riskSaved=false;examples=null;acceptExplained=false;matrixExplained=false;}
 if(i!==18&&$('a16Guide')?.open)$('a16Guide').close();
 stop(false,boardGuideStep(i)&&focused());idx=i;flashMode=false;targetFn=()=>getTarget(idx);
 if((i>=2&&i<=17||(i>=19&&i<=23)||i===28)&&!(i>=3&&i<=6&&$('estimateDialog')?.open)){
  const tab=i===2?'round':i>=3&&i<=6?'estimates':i===7||i===20||i===21?'summary':'pairing';
  if(document.body.dataset.workspaceView!==tab)selectWorkspaceTab(tab);
 }
 if(i===25)selectWorkspaceTab('team');
 if(i===27)selectWorkspaceTab('estimates');
 if((i>=3&&i<=6)||i===27)setOwnEstimatesOpen(true);
 if(i===23){
  document.body.classList.add('a28-live-step');
  if(focused())window.PairingUI?.exitFocus();
  const overview=$('livePairingOverview');
  if(overview)overview.open=true;
 }
 if(i===8)document.body.classList.add('a28-strategy-step');
 if(i===9)focusWasActive=focused();
 if(i===18){selectWorkspaceTab('summary');requestAnimationFrame(()=>{if(idx===18&&!$('a16Guide')?.open)window.TMTGuide?.openForTour();});}
 if(pairingGuideStep(i)){
  const ph=$('pairingDialog').dataset.phase,actual=phaseStep(ph);
  if(i!==10&&i!==16&&actual!=null&&!(ph==='def'&&(i===14||i===28||(i>=19&&i<=21)))&&!(ph==='accept'&&(i===13||i===15)))idx=actual;
  lastPhase=ph;if(idx===15)acceptExplained=true;if(idx===16)matrixExplained=true;
 }
 kicker.textContent=t('tour').toUpperCase()+' · '+stepNumber(idx)+' / '+stepOrder.length;
 h.textContent=tr(steps[idx][0]);copy.textContent=tr(steps[idx][1]);meter.value=stepNumber(idx);
 back.disabled=idx===0||idx===24||idx===25||idx===26||idx===27;next.textContent=t(idx===18||idx===27?'finish':idx===1?'launch':'next');syncNext();
 tip.hidden=false;layer.style.visibility='hidden';layer.classList.remove('a28-fade');
 scrollTarget();
}
function advance(){
 if(next.disabled)return;
 if(idx===0){if(!selected){copy.textContent=t('choose');return;}go(1);}
 else if(idx===1){launch.click();}
 else if(idx===18||idx===27){stop(true);}
 else if(idx===28||idx===12||idx===15){return;}
 else if(idx===8&&!visible(q('.p-center'))&&$('pairingDialog').dataset.phase!=='done'){copy.textContent=t('unavailable');}
 else if(idx===8&&$('pairingDialog').dataset.phase==='done'){go(17);}
 else if(idx===16){go(phaseStep($('pairingDialog').dataset.phase)??11);}
 else go(stepOrder[stepOrder.indexOf(idx)+1]);
}
function start(i){if(i===0&&!grid.children.length)return;go(i);}
function flash(get){stop(false);flashMode=true;targetFn=typeof get==='function'?get:()=>get;tip.hidden=true;layer.style.visibility='hidden';layer.classList.remove('a28-fade');scrollTarget();fadeTimer=setTimeout(()=>layer.classList.add('a28-fade'),3500);flashTimer=setTimeout(()=>stop(false),5000);}
window.TMPTour={flash,start,stop,pairingTargets,roundMatchTarget,roundTargets};
document.addEventListener('tmt:estimate-saved',e=>{
 const ex=getExamples(),d=e.detail;if(!ex||!d||d.matchId!==ex.matchId)return;
 let to=null;const from=idx;
 if((idx===3||idx===4)&&!d.delegated&&sameCell(d,ex.personal)){listOpened=true;scoreSaved=true;to=5;}
 else if(idx===5&&d.delegated&&sameCell(d,ex.delegated)){delegateSaved=true;to=6;}
 else if(idx===6&&d.delegated&&sameCell(d,ex.risk)&&d.risk===true&&labels.includes(d.previousEstimate)){riskSaved=true;to=7;}
 if(to!==null){syncNext();requestAnimationFrame(()=>{if(idx===from)go(to);});}
});
// Re-resolve targets after the real pairing UI re-renders; never synthesize choices or mutate the pairing state.
let scheduled=false,accessIntroShown=false;function reconcile(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;
 if(offlineDemoSize&&!params.has('live-room')&&!accessIntroShown&&visible($('chooseProfile'))){
  accessIntroShown=true;
  guidedLaunch=false;
  go(playerDemo?26:24);
  return;
 }
 if((idx===24||idx===26)&&!$('app').hidden){go(idx===24?25:27);return;}
 if(pairingGuideStep(idx)){const phase=$('pairingDialog').dataset.phase,actual=phaseStep(phase);if(!matrixExplained&&lastPhase==='accept'&&(phase==='def'||phase==='done')&&hasConfirmedMatch()){go(16);return;}if(idx!==16&&phase!==lastPhase&&actual!=null&&actual!==idx){go(actual);return;}}if(!adminPreviewRequested&&(dynamicDemo||localDemo)&&!attemptedDemo&&session&&data&&!$('app').hidden&&visible($('a16GuideButton'))){attemptedDemo=true;const again=b('tour',()=>start(playerDemo?27:offlineDemoSize&&!params.has('live-room')?25:2),'a28-restart');(localDemo?$('demoBanner'):$('workspaceRoundControls')).append(again);if(guidedLaunch){guidedLaunch=false;start(playerDemo?27:offlineDemoSize&&!params.has('live-room')?25:2);}}if(idx>=2&&idx!==24&&idx!==26&&$('app').hidden)stop(false);syncNext();});}
new MutationObserver(records=>{if(records.some(r=>!layer.contains(r.target)))reconcile();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-phase']});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(idx>=0||flashMode)){e.stopPropagation();stop(true);}},true);window.addEventListener('pagehide',()=>stop(false));sync();reconcile();
})();
