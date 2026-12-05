/**
 * 6 textes originaux en français (~400 mots chacun) pour le test de vitesse.
 * Difficulté comparable (niveau lycée / grand public).
 * Chaque texte a 5 questions : mélange QCM (4 choix) et Vrai/Faux.
 */

export interface SpeedTestQuestion {
  id: string
  /** Énoncé de la question. */
  text: string
  type: 'qcm' | 'vrai-faux'
  /** Choix proposés (4 pour QCM, 2 pour V/F). */
  options: string[]
  /** Index (0-based) de la bonne réponse dans options. */
  correctIndex: number
}

export interface SpeedTestText {
  id: string
  title: string
  text: string
  wordCount: number
  questions: SpeedTestQuestion[]
}

export const SPEED_TEST_TEXTS: SpeedTestText[] = [
  /* ------------------------------------------------------------------ */
  /* Texte 1 : Les abeilles                                              */
  /* ------------------------------------------------------------------ */
  {
    id: 'abeilles',
    title: 'Le monde fascinant des abeilles',
    text: `Les abeilles jouent un rôle essentiel dans notre écosystème. Ces insectes, souvent perçus comme de simples productrices de miel, sont en réalité les piliers de la biodiversité végétale. On estime que plus de 80 % des plantes à fleurs dépendent des pollinisateurs, et les abeilles en sont les principales représentantes.

Une colonie d'abeilles domestiques peut compter entre 20 000 et 60 000 individus. Elle est organisée autour d'une reine unique, dont la seule fonction est de pondre des œufs, parfois jusqu'à 2 000 par jour. Les ouvrières, exclusivement femelles, assument toutes les autres tâches : récolte du nectar, construction des alvéoles en cire, nourrissage des larves, ventilation de la ruche et défense contre les intrus. Les mâles, appelés faux-bourdons, n'ont qu'un rôle reproducteur et sont expulsés de la colonie à l'approche de l'hiver.

Pour communiquer l'emplacement d'une source de nourriture, les abeilles exécutent une danse particulière appelée la danse frétillante. L'angle de la danse par rapport au soleil indique la direction, tandis que sa durée renseigne sur la distance. Ce système de communication, découvert par le biologiste autrichien Karl von Frisch dans les années 1940, lui a valu le prix Nobel de physiologie en 1973.

Depuis le début des années 2000, les apiculteurs du monde entier constatent un déclin alarmant des populations d'abeilles. Ce phénomène, parfois appelé syndrome d'effondrement des colonies, résulte de plusieurs facteurs combinés. L'usage intensif de pesticides néonicotinoïdes affecte le système nerveux des abeilles et perturbe leur capacité à retrouver la ruche. La destruction des habitats naturels réduit la diversité des sources de pollen. Le parasite Varroa destructor, un acarien originaire d'Asie, affaiblit les colonies en se nourrissant du sang des abeilles et en transmettant des virus.

Face à cette crise, de nombreuses initiatives voient le jour. Des villes installent des ruches sur les toits des bâtiments publics. Des agriculteurs adoptent des pratiques plus respectueuses en réduisant l'usage des produits chimiques et en plantant des haies fleuries. Des chercheurs développent des traitements biologiques contre le Varroa. Chaque geste compte : même un balcon fleuri en ville peut offrir un refuge précieux à ces insectes indispensables.`,
    wordCount: 310,
    questions: [
      {
        id: 'ab1',
        text: 'Quel pourcentage des plantes à fleurs dépend des pollinisateurs ?',
        type: 'qcm',
        options: ['Environ 50 %', 'Environ 65 %', 'Plus de 80 %', 'Environ 95 %'],
        correctIndex: 2,
      },
      {
        id: 'ab2',
        text: 'La danse frétillante des abeilles a été découverte par Karl von Frisch.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'ab3',
        text: 'Quel est le rôle des faux-bourdons dans la colonie ?',
        type: 'qcm',
        options: [
          'Récolter le nectar',
          'Défendre la ruche',
          'Se reproduire',
          'Construire les alvéoles',
        ],
        correctIndex: 2,
      },
      {
        id: 'ab4',
        text: 'Le Varroa destructor est un champignon parasite des abeilles.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
      },
      {
        id: 'ab5',
        text: "Combien d'œufs la reine peut-elle pondre par jour ?",
        type: 'qcm',
        options: ['Jusqu\'à 500', 'Jusqu\'à 1 000', 'Jusqu\'à 2 000', 'Jusqu\'à 5 000'],
        correctIndex: 2,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Texte 2 : L'eau sur Terre                                           */
  /* ------------------------------------------------------------------ */
  {
    id: 'eau',
    title: "L'eau, ressource vitale en péril",
    text: `L'eau recouvre environ 71 % de la surface de notre planète, ce qui lui vaut le surnom de planète bleue. Pourtant, cette abondance apparente masque une réalité préoccupante. L'eau douce ne représente que 2,5 % de l'eau totale de la Terre. De cette fraction, près de 69 % est emprisonnée dans les glaciers et les calottes polaires, et 30 % se trouve dans les nappes souterraines profondes. Seul 1 % de l'eau douce est directement accessible dans les lacs, rivières et nappes superficielles.

La consommation mondiale d'eau a été multipliée par six au cours du vingtième siècle. L'agriculture absorbe à elle seule environ 70 % des prélèvements mondiaux en eau douce. L'industrie en utilise 20 %, et les usages domestiques représentent les 10 % restants. Dans les pays développés, un habitant consomme en moyenne 200 à 300 litres d'eau par jour, tandis que dans certaines régions d'Afrique subsaharienne, la consommation quotidienne peut descendre sous les 20 litres.

Le changement climatique aggrave les tensions autour de cette ressource. Les sécheresses deviennent plus fréquentes et plus intenses dans de nombreuses régions. La fonte des glaciers, qui alimentent les grands fleuves d'Asie et d'Amérique du Sud, menace l'approvisionnement de centaines de millions de personnes à long terme. Par ailleurs, la montée du niveau des mers provoque l'intrusion d'eau salée dans les aquifères côtiers, rendant ces réserves impropres à la consommation.

Des solutions existent pour faire face à cette crise. Le dessalement de l'eau de mer, bien qu'énergivore, progresse grâce à de nouvelles membranes plus efficaces. La récupération des eaux de pluie et le recyclage des eaux usées offrent des alternatives locales prometteuses. L'irrigation au goutte-à-goutte, qui réduit la consommation agricole de 30 à 60 %, se répand dans les zones arides. Certains pays investissent également dans la recharge artificielle des nappes souterraines.

La gestion durable de l'eau nécessite une coopération internationale. Plus de 260 bassins fluviaux sont partagés entre plusieurs pays, et les conflits liés à l'eau se multiplient. Former les populations aux gestes d'économie, investir dans les infrastructures et protéger les zones humides sont autant de priorités pour garantir un accès universel à cette ressource irremplaçable.`,
    wordCount: 322,
    questions: [
      {
        id: 'ea1',
        text: "Quel pourcentage de l'eau totale de la Terre est de l'eau douce ?",
        type: 'qcm',
        options: ['0,5 %', '2,5 %', '10 %', '25 %'],
        correctIndex: 1,
      },
      {
        id: 'ea2',
        text: "L'agriculture représente environ 70 % des prélèvements mondiaux en eau douce.",
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'ea3',
        text: "L'irrigation au goutte-à-goutte réduit la consommation agricole de combien ?",
        type: 'qcm',
        options: ['10 à 20 %', '20 à 40 %', '30 à 60 %', '50 à 80 %'],
        correctIndex: 2,
      },
      {
        id: 'ea4',
        text: 'Combien de bassins fluviaux sont partagés entre plusieurs pays ?',
        type: 'qcm',
        options: ['Plus de 50', 'Plus de 120', 'Plus de 260', 'Plus de 400'],
        correctIndex: 2,
      },
      {
        id: 'ea5',
        text: "La majorité de l'eau douce est directement accessible dans les lacs et rivières.",
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Texte 3 : Le sommeil                                                */
  /* ------------------------------------------------------------------ */
  {
    id: 'sommeil',
    title: 'Les mystères du sommeil',
    text: `Le sommeil occupe en moyenne un tiers de notre vie. Un être humain qui atteint l'âge de 75 ans aura passé environ 25 ans à dormir. Loin d'être un état passif, le sommeil est une période d'activité cérébrale intense au cours de laquelle le corps se répare et le cerveau consolide les apprentissages de la journée.

Une nuit de sommeil se compose de quatre à six cycles successifs d'environ 90 minutes chacun. Chaque cycle comprend plusieurs stades. Le sommeil léger, qui représente environ la moitié du temps total de sommeil, constitue une phase de transition. Le sommeil profond, concentré surtout dans les premiers cycles de la nuit, est la phase de récupération physique : les hormones de croissance sont sécrétées, les tissus se réparent et le système immunitaire se renforce. Enfin, le sommeil paradoxal, caractérisé par des mouvements oculaires rapides, est le moment privilégié des rêves et de la consolidation de la mémoire.

Le manque chronique de sommeil a des conséquences importantes sur la santé. Dormir moins de six heures par nuit de façon régulière augmente le risque de maladies cardiovasculaires de 48 %. La privation de sommeil affecte également la régulation de la glycémie, favorisant le développement du diabète de type 2. Sur le plan cognitif, une seule nuit blanche réduit les performances intellectuelles autant qu'une alcoolémie de 0,10 gramme par litre, soit au-dessus du seuil légal.

La lumière artificielle perturbe profondément nos rythmes biologiques. Les écrans émettent une lumière bleue qui inhibe la production de mélatonine, l'hormone du sommeil. Des études montrent que l'utilisation d'un smartphone dans l'heure précédant le coucher retarde l'endormissement de 30 à 60 minutes en moyenne.

Pour améliorer la qualité de son sommeil, les spécialistes recommandent plusieurs habitudes. Maintenir des horaires réguliers, même le week-end, permet de stabiliser l'horloge interne. La température idéale de la chambre se situe entre 16 et 18 degrés. Éviter la caféine après 14 heures et pratiquer une activité physique régulière, mais pas trop tardive, favorisent un endormissement plus rapide. Enfin, instaurer un rituel calme avant le coucher aide le cerveau à se préparer au repos.`,
    wordCount: 323,
    questions: [
      {
        id: 'so1',
        text: "Quelle est la durée moyenne d'un cycle de sommeil ?",
        type: 'qcm',
        options: ['60 minutes', '90 minutes', '120 minutes', '45 minutes'],
        correctIndex: 1,
      },
      {
        id: 'so2',
        text: 'Le sommeil paradoxal est le moment privilégié de la récupération physique.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
      },
      {
        id: 'so3',
        text: 'De combien le risque cardiovasculaire augmente-t-il avec moins de 6 heures de sommeil ?',
        type: 'qcm',
        options: ['20 %', '35 %', '48 %', '65 %'],
        correctIndex: 2,
      },
      {
        id: 'so4',
        text: 'La température idéale de la chambre pour dormir est entre 16 et 18 degrés.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'so5',
        text: "De combien l'utilisation d'un smartphone avant le coucher retarde-t-elle l'endormissement ?",
        type: 'qcm',
        options: ['5 à 15 minutes', '15 à 30 minutes', '30 à 60 minutes', '60 à 90 minutes'],
        correctIndex: 2,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Texte 4 : Les volcans                                               */
  /* ------------------------------------------------------------------ */
  {
    id: 'volcans',
    title: 'La puissance des volcans',
    text: `Les volcans sont parmi les forces les plus spectaculaires de la nature. On en dénombre environ 1 500 volcans terrestres potentiellement actifs dans le monde, auxquels s'ajoutent des milliers de volcans sous-marins encore mal répertoriés. Chaque année, entre 50 et 70 éruptions sont observées à la surface du globe.

La formation d'un volcan résulte de la tectonique des plaques. La plupart des volcans se situent aux frontières des plaques lithosphériques, soit dans les zones de subduction, où une plaque s'enfonce sous une autre, soit le long des dorsales océaniques, où les plaques s'écartent. Les volcans de point chaud, comme ceux d'Hawaï, constituent une exception notable : ils se forment au-dessus d'un panache de magma fixe qui perce la plaque en mouvement.

On distingue deux grands types d'éruptions. Les éruptions effusives produisent des coulées de lave fluide qui s'écoulent parfois sur des dizaines de kilomètres. Elles sont relativement prévisibles et rarement mortelles. Les éruptions explosives, en revanche, projettent des fragments de roche, des cendres et des gaz à des vitesses pouvant dépasser 700 kilomètres par heure. Les nuées ardentes, mélanges brûlants de gaz et de débris qui dévalent les pentes, sont les manifestations les plus dangereuses. L'éruption du mont Pelée en Martinique en 1902 a tué près de 30 000 personnes en quelques minutes.

Les éruptions majeures peuvent avoir des répercussions planétaires. En 1815, l'éruption du Tambora en Indonésie a projeté tant de cendres dans l'atmosphère que l'année suivante fut surnommée l'année sans été. Les températures chutèrent de 1 à 3 degrés à l'échelle mondiale, provoquant des famines en Europe et en Amérique du Nord.

Malgré leur dangerosité, les volcans apportent des bénéfices considérables. Les sols volcaniques comptent parmi les plus fertiles au monde grâce à leur richesse en minéraux. La géothermie exploite la chaleur du magma pour produire de l'électricité propre. L'Islande tire ainsi plus de 25 % de son électricité de sources géothermiques. Enfin, les paysages volcaniques attirent des millions de touristes chaque année, contribuant à l'économie locale des régions concernées.`,
    wordCount: 310,
    questions: [
      {
        id: 'vo1',
        text: 'Combien de volcans terrestres actifs recense-t-on environ ?',
        type: 'qcm',
        options: ['500', '1 500', '3 000', '5 000'],
        correctIndex: 1,
      },
      {
        id: 'vo2',
        text: 'Les volcans de point chaud se forment aux frontières des plaques tectoniques.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
      },
      {
        id: 'vo3',
        text: "Combien de personnes l'éruption du mont Pelée a-t-elle tuées en 1902 ?",
        type: 'qcm',
        options: ['Environ 5 000', 'Environ 10 000', 'Environ 30 000', 'Environ 50 000'],
        correctIndex: 2,
      },
      {
        id: 'vo4',
        text: "L'éruption du Tambora en 1815 a provoqué « l'année sans été ».",
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'vo5',
        text: "Quel pourcentage de son électricité l'Islande tire-t-elle de la géothermie ?",
        type: 'qcm',
        options: ['Plus de 10 %', 'Plus de 25 %', 'Plus de 50 %', 'Plus de 75 %'],
        correctIndex: 1,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Texte 5 : Les océans                                                */
  /* ------------------------------------------------------------------ */
  {
    id: 'oceans',
    title: 'Les secrets des profondeurs océaniques',
    text: `Les océans couvrent plus de 360 millions de kilomètres carrés, soit environ 71 % de la surface terrestre. Malgré cette immensité, nous n'avons exploré que 5 % des fonds marins. Les abysses, ces zones situées au-delà de 4 000 mètres de profondeur, demeurent l'un des derniers territoires véritablement inconnus de notre planète.

La fosse des Mariannes, dans l'océan Pacifique, détient le record de profondeur avec 10 994 mètres au point Challenger Deep. La pression y atteint plus de 1 000 atmosphères, soit mille fois celle que nous ressentons à la surface. Malgré ces conditions extrêmes, des organismes vivants y ont été découverts, notamment des bactéries, des amphipodes et même des poissons adaptés à cet environnement hostile.

Les océans jouent un rôle crucial dans la régulation du climat. Ils absorbent environ 30 % du dioxyde de carbone produit par les activités humaines et stockent plus de 90 % de la chaleur excédentaire liée au réchauffement climatique. Les courants marins, véritables tapis roulants thermiques, redistribuent l'énergie entre l'équateur et les pôles. Le Gulf Stream, par exemple, transporte des eaux chaudes vers l'Europe du Nord, lui assurant un climat bien plus doux que d'autres régions de même latitude.

La biodiversité marine est d'une richesse stupéfiante. Les récifs coralliens, qui ne couvrent que 0,1 % de la surface océanique, abritent pourtant 25 % des espèces marines connues. Les scientifiques estiment qu'entre un et deux millions d'espèces marines restent à découvrir, principalement dans les eaux profondes.

L'acidification des océans constitue une menace grandissante. En absorbant le CO2 atmosphérique, l'eau de mer devient plus acide. Le pH moyen des océans a diminué de 0,1 unité depuis le début de l'ère industrielle, ce qui représente une augmentation de l'acidité de 26 %. Ce phénomène fragilise les coquilles des mollusques et les squelettes coralliens, menaçant l'ensemble de la chaîne alimentaire marine. Les zones mortes, appauvries en oxygène par les rejets agricoles, se multiplient également, couvrant désormais plus de 245 000 kilomètres carrés dans le monde.`,
    wordCount: 310,
    questions: [
      {
        id: 'oc1',
        text: 'Quel pourcentage des fonds marins a été exploré ?',
        type: 'qcm',
        options: ['1 %', '5 %', '15 %', '25 %'],
        correctIndex: 1,
      },
      {
        id: 'oc2',
        text: 'La fosse des Mariannes atteint une profondeur de 10 994 mètres.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'oc3',
        text: 'Quel pourcentage du CO2 humain les océans absorbent-ils ?',
        type: 'qcm',
        options: ['Environ 10 %', 'Environ 20 %', 'Environ 30 %', 'Environ 50 %'],
        correctIndex: 2,
      },
      {
        id: 'oc4',
        text: 'Les récifs coralliens abritent 25 % des espèces marines connues.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'oc5',
        text: "De combien le pH des océans a-t-il diminué depuis l'ère industrielle ?",
        type: 'qcm',
        options: ['0,01 unité', '0,1 unité', '0,5 unité', '1,0 unité'],
        correctIndex: 1,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Texte 6 : La mémoire                                               */
  /* ------------------------------------------------------------------ */
  {
    id: 'memoire',
    title: 'Comment fonctionne notre mémoire',
    text: `La mémoire humaine est un système complexe qui ne se résume pas à un simple enregistrement d'informations. Contrairement à un disque dur d'ordinateur, notre cerveau reconstruit les souvenirs à chaque évocation, les modifiant parfois imperceptiblement au fil du temps. Cette plasticité, à la fois force et faiblesse, est au cœur de ce qui fait de nous des êtres capables d'apprendre et de s'adapter.

Les neurosciences distinguent plusieurs types de mémoire. La mémoire sensorielle retient les informations perceptives pendant une fraction de seconde. La mémoire de travail, anciennement appelée mémoire à court terme, permet de manipuler simultanément entre 5 et 9 éléments pendant 20 à 30 secondes. La mémoire à long terme, quant à elle, a une capacité théoriquement illimitée et peut conserver des informations pendant des décennies.

L'hippocampe, une structure en forme de cheval de mer située dans le lobe temporal, joue un rôle central dans la formation des souvenirs. Des études menées sur le célèbre patient H.M., dont l'hippocampe avait été retiré chirurgicalement en 1953 pour traiter une épilepsie sévère, ont montré que cette région est indispensable à la création de nouveaux souvenirs déclaratifs. Après l'opération, H.M. était incapable de former de nouveaux souvenirs durables, tout en conservant la plupart de ses souvenirs anciens.

La consolidation de la mémoire se produit principalement pendant le sommeil. Durant le sommeil profond, l'hippocampe rejoue les expériences de la journée et les transfère progressivement vers le néocortex pour un stockage durable. C'est pourquoi une nuit de sommeil après une séance d'apprentissage améliore la rétention de 20 à 40 % par rapport à une période équivalente d'éveil.

La répétition espacée est l'une des techniques les plus efficaces pour ancrer durablement les connaissances. Plutôt que de réviser intensément la veille d'un examen, il est préférable de répartir les séances sur plusieurs jours, en augmentant progressivement l'intervalle entre chaque révision. Cette méthode, formalisée par le psychologue allemand Hermann Ebbinghaus à la fin du dix-neuvième siècle, exploite la courbe de l'oubli pour renforcer les connexions neuronales au moment optimal.`,
    wordCount: 310,
    questions: [
      {
        id: 'me1',
        text: "Combien d'éléments la mémoire de travail peut-elle manipuler simultanément ?",
        type: 'qcm',
        options: ['2 à 4', '5 à 9', '10 à 15', '15 à 20'],
        correctIndex: 1,
      },
      {
        id: 'me2',
        text: "L'hippocampe est situé dans le lobe frontal du cerveau.",
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 1,
      },
      {
        id: 'me3',
        text: 'De combien le sommeil améliore-t-il la rétention par rapport à une période équivalente d\'éveil ?',
        type: 'qcm',
        options: ['5 à 10 %', '10 à 20 %', '20 à 40 %', '40 à 60 %'],
        correctIndex: 2,
      },
      {
        id: 'me4',
        text: 'La répétition espacée a été formalisée par Hermann Ebbinghaus.',
        type: 'vrai-faux',
        options: ['Vrai', 'Faux'],
        correctIndex: 0,
      },
      {
        id: 'me5',
        text: "Que s'est-il passé pour le patient H.M. après le retrait de son hippocampe ?",
        type: 'qcm',
        options: [
          'Il a perdu tous ses souvenirs anciens',
          'Il ne pouvait plus former de nouveaux souvenirs durables',
          'Il a développé une mémoire exceptionnelle',
          'Il ne pouvait plus parler',
        ],
        correctIndex: 1,
      },
    ],
  },
]
