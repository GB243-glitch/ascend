import type { DomainCode } from "@/lib/supabase/database.types";

/**
 * Learning Center content. Short, practical sheets written for ASCEND.
 * Each one ends with a concrete habit the user can add in one click.
 */

export type LearningSheet = {
  slug: string;
  domain: DomainCode;
  title: string;
  minutes: number;
  summary: string;
  sections: { heading: string; paragraphs?: string[]; bullets?: string[] }[];
  habit: { title: string; weekdays: number[] };
};

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

export const LEARNING_SHEETS: readonly LearningSheet[] = [
  {
    slug: "commencer-tout-petit",
    domain: "physical",
    title: "Commencer tout petit",
    minutes: 3,
    summary: "Une habitude tient quand elle est si petite qu'on ne peut pas dire non.",
    sections: [
      {
        heading: "L'idée",
        paragraphs: [
          "La motivation monte et descend. Une habitude qui dépend d'elle s'arrête au premier jour difficile. La parade : réduire l'habitude jusqu'à ce qu'elle prenne moins de deux minutes.",
          "« Courir 5 km » devient « mettre mes chaussures et sortir ». Une fois dehors, on continue souvent. Et les jours où l'on s'arrête là, l'habitude est quand même tenue.",
        ],
      },
      {
        heading: "Comment faire",
        bullets: [
          "Choisissez une seule habitude pour commencer.",
          "Écrivez sa version de deux minutes.",
          "Accrochez-la à un moment qui existe déjà : après le café, après la douche.",
          "Cochez-la chaque jour dans ASCEND. Ne cassez pas la chaîne deux jours de suite.",
        ],
      },
    ],
    habit: { title: "Mettre mes chaussures de sport et sortir 2 minutes", weekdays: EVERY_DAY },
  },
  {
    slug: "mieux-dormir",
    domain: "physical",
    title: "Mieux dormir, simplement",
    minutes: 4,
    summary: "Le sommeil est la base de tout le reste. Quelques réglages suffisent souvent.",
    sections: [
      {
        heading: "Pourquoi c'est prioritaire",
        paragraphs: [
          "Une nuit courte réduit la concentration, la patience et la volonté. Avant d'ajouter de nouveaux objectifs, protéger son sommeil rend tout le reste plus facile.",
        ],
      },
      {
        heading: "Les réglages qui comptent",
        bullets: [
          "Une heure de coucher à peu près fixe, même le week-end.",
          "Écrans rangés 30 minutes avant de dormir.",
          "Une chambre fraîche, sombre et calme.",
          "Pas de café après le début d'après-midi.",
        ],
      },
      {
        heading: "Suivre ses progrès",
        paragraphs: ["Ajoutez la mesure « Sommeil » dans la page Physique et notez vos heures chaque matin pendant deux semaines."],
      },
    ],
    habit: { title: "Écrans rangés 30 minutes avant de dormir", weekdays: EVERY_DAY },
  },
  {
    slug: "lire-chaque-jour",
    domain: "intellectual",
    title: "Lire un peu, chaque jour",
    minutes: 3,
    summary: "Dix pages par jour, c'est plus de dix livres par an.",
    sections: [
      {
        heading: "La régularité avant la quantité",
        paragraphs: [
          "Lire beaucoup une fois par mois laisse peu de traces. Lire un peu chaque jour installe un rythme et nourrit la réflexion en continu.",
        ],
      },
      {
        heading: "Comment s'y tenir",
        bullets: [
          "Gardez le livre en cours toujours à portée de main.",
          "Fixez un moment : le matin avant le téléphone, ou le soir au lit.",
          "Notez une idée retenue dans votre journal.",
          "Abandonnez sans culpabilité un livre qui ne vous apporte rien.",
        ],
      },
    ],
    habit: { title: "Lire 10 pages", weekdays: EVERY_DAY },
  },
  {
    slug: "apprendre-en-expliquant",
    domain: "intellectual",
    title: "Apprendre en expliquant",
    minutes: 3,
    summary: "On sait vraiment quelque chose quand on peut l'expliquer simplement.",
    sections: [
      {
        heading: "La méthode",
        bullets: [
          "Choisissez une notion que vous voulez maîtriser.",
          "Expliquez-la par écrit, comme à un enfant de 12 ans.",
          "Repérez les endroits où vous bloquez : c'est là qu'il faut revoir.",
          "Recommencez jusqu'à ce que l'explication soit claire et courte.",
        ],
      },
      {
        heading: "Pourquoi ça marche",
        paragraphs: [
          "Relire donne une impression de maîtrise. Expliquer oblige à retrouver l'idée soi-même, ce qui la fixe beaucoup mieux en mémoire.",
        ],
      },
    ],
    habit: { title: "Expliquer par écrit une chose apprise aujourd'hui", weekdays: WEEKDAYS },
  },
  {
    slug: "presence-de-qualite",
    domain: "relational",
    title: "Des moments vraiment présents",
    minutes: 3,
    summary: "Vingt minutes d'attention complète valent mieux qu'une soirée à moitié là.",
    sections: [
      {
        heading: "L'attention est le cadeau",
        paragraphs: [
          "Ce dont les proches se souviennent, c'est d'avoir été écoutés. Le téléphone posé sur la table suffit à disperser l'échange.",
        ],
      },
      {
        heading: "À essayer cette semaine",
        bullets: [
          "Un repas sans téléphone avec ceux qui comptent.",
          "Une question ouverte : « Qu'est-ce qui t'a marqué aujourd'hui ? »",
          "Écouter jusqu'au bout avant de répondre.",
        ],
      },
    ],
    habit: { title: "Un repas sans téléphone", weekdays: EVERY_DAY },
  },
  {
    slug: "garder-le-lien",
    domain: "relational",
    title: "Garder le lien",
    minutes: 2,
    summary: "Les relations s'éloignent rarement par conflit, souvent par silence.",
    sections: [
      {
        heading: "Un petit geste régulier",
        paragraphs: [
          "Un message, un appel de cinq minutes, une photo partagée : ces gestes simples entretiennent une relation bien plus que de rares grandes retrouvailles.",
        ],
      },
      {
        heading: "Comment faire",
        bullets: [
          "Faites la liste de cinq personnes importantes que vous voyez peu.",
          "Contactez-en une par semaine, sans raison particulière.",
          "Notez dans votre journal ce que vous avez appris de leurs nouvelles.",
        ],
      },
    ],
    habit: { title: "Prendre des nouvelles d'un proche", weekdays: [0] },
  },
  {
    slug: "minutes-de-calme",
    domain: "spiritual",
    title: "Cinq minutes de calme",
    minutes: 3,
    summary: "Un court moment de silence chaque jour aide à revenir à l'essentiel.",
    sections: [
      {
        heading: "Ce que ça apporte",
        paragraphs: [
          "Méditation, prière, respiration ou simple silence : la forme compte moins que la régularité. Ce rendez-vous quotidien crée un espace pour se recentrer sur ce qui compte.",
        ],
      },
      {
        heading: "Pour commencer",
        bullets: [
          "Cinq minutes, à la même heure, au même endroit.",
          "Asseyez-vous confortablement et suivez votre respiration.",
          "Quand l'esprit s'échappe, revenez-y doucement, sans vous juger.",
        ],
      },
    ],
    habit: { title: "5 minutes de calme (méditation, prière ou silence)", weekdays: EVERY_DAY },
  },
  {
    slug: "gratitude",
    domain: "spiritual",
    title: "La gratitude au quotidien",
    minutes: 2,
    summary: "Noter trois choses positives par jour change peu à peu le regard sur sa vie.",
    sections: [
      {
        heading: "La pratique",
        paragraphs: [
          "Chaque soir, notez trois choses pour lesquelles vous êtes reconnaissant. Elles peuvent être minuscules : un bon repas, un sourire, un problème réglé.",
          "Le journal d'ASCEND a un champ prévu pour cela. Relisez vos notes en fin de semaine, pendant votre revue.",
        ],
      },
    ],
    habit: { title: "Noter trois gratitudes dans mon journal", weekdays: EVERY_DAY },
  },
  {
    slug: "budget-simple",
    domain: "financial",
    title: "Un budget simple en trois parts",
    minutes: 4,
    summary: "Besoins, envies, épargne : une règle facile pour savoir où va l'argent.",
    sections: [
      {
        heading: "La règle",
        paragraphs: [
          "Répartissez vos revenus en trois parts. Une base courante : 50 % pour les besoins (logement, nourriture, transport), 30 % pour les envies, 20 % pour l'épargne et le remboursement des dettes.",
          "Les pourcentages s'adaptent à votre situation. L'important est de décider à l'avance plutôt que de constater en fin de mois.",
        ],
      },
      {
        heading: "Pour commencer",
        bullets: [
          "Notez vos dépenses pendant un mois, sans rien changer.",
          "Classez-les dans les trois parts.",
          "Fixez un montant d'épargne et mettez-le de côté dès que l'argent arrive.",
        ],
      },
    ],
    habit: { title: "Noter mes dépenses du jour", weekdays: EVERY_DAY },
  },
  {
    slug: "epargne-automatique",
    domain: "financial",
    title: "S'épargner d'abord",
    minutes: 3,
    summary: "Mettre de côté avant de dépenser, plutôt qu'épargner ce qui reste.",
    sections: [
      {
        heading: "Le principe",
        paragraphs: [
          "Ce qui reste en fin de mois est souvent proche de zéro. En mettant l'épargne de côté dès réception du revenu, on adapte ses dépenses à ce qui reste, et non l'inverse.",
        ],
      },
      {
        heading: "Comment faire",
        bullets: [
          "Choisissez un montant, même petit.",
          "Programmez un virement automatique le jour de la paie.",
          "Constituez d'abord une réserve de sécurité de quelques mois de dépenses.",
          "Suivez la mesure « Épargne » dans la page Financier.",
        ],
      },
    ],
    habit: { title: "Vérifier mon épargne de la semaine", weekdays: [0] },
  },
];

export function findSheet(slug: string): LearningSheet | undefined {
  return LEARNING_SHEETS.find((s) => s.slug === slug);
}
