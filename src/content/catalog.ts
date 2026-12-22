export type Status = "ready" | "soon";

export type SubjectIcon =
  | "math"
  | "algebra"
  | "geometry"
  | "russian"
  | "literature"
  | "belarusian"
  | "english"
  | "history"
  | "world"
  | "physics"
  | "game";

export type TrainerId = "multiplication" | "english-words";

export type Subject = {
  /** Folder name under `data/<group.id>/`. */
  id: string;
  slug: string;
  name: string;
  icon: SubjectIcon;
  status: Status;
  /** Topics are hidden and only the quiz list is shown. */
  quizzesOnly?: boolean;
  trainers?: TrainerId[];
};

export type Group = {
  /** Folder name under `data/`. */
  id: string;
  slug: string;
  kind: "class" | "collection";
  /** Short label for chips: "2", "Для всех". */
  label: string;
  name: string;
  /** Used in titles: "2 класс", "для всех". */
  nameInTitle: string;
  subjects: Subject[];
};

export type Trainer = {
  id: TrainerId;
  slug: string;
  name: string;
  description: string;
  status: Status;
};

export const GROUPS: Group[] = [
  {
    id: "2",
    slug: "2-klass",
    kind: "class",
    label: "2",
    name: "2 класс",
    nameInTitle: "2 класс",
    subjects: [
      { id: "math", slug: "matematika", name: "Математика", icon: "math", status: "ready", trainers: ["multiplication"] },
      {
        id: "belarusian",
        slug: "belorusskij-yazyk",
        name: "Белорусский язык",
        icon: "belarusian",
        status: "ready",
        quizzesOnly: true,
      },
    ],
  },
  {
    id: "3",
    slug: "3-klass",
    kind: "class",
    label: "3",
    name: "3 класс",
    nameInTitle: "3 класс",
    subjects: [
      { id: "math", slug: "matematika", name: "Математика", icon: "math", status: "soon", trainers: ["multiplication"] },
      {
        id: "literature",
        slug: "russkaya-literatura",
        name: "Русская литература",
        icon: "literature",
        status: "ready",
        quizzesOnly: true,
      },
      { id: "russian", slug: "russkij-yazyk", name: "Русский язык", icon: "russian", status: "soon" },
      { id: "english", slug: "anglijskij-yazyk", name: "Английский язык", icon: "english", status: "soon" },
      { id: "world", slug: "chelovek-i-mir", name: "Человек и мир", icon: "world", status: "soon" },
    ],
  },
  {
    id: "6",
    slug: "6-klass",
    kind: "class",
    label: "6",
    name: "6 класс",
    nameInTitle: "6 класс",
    subjects: [
      { id: "history", slug: "istoriya", name: "История", icon: "history", status: "ready" },
      { id: "historybel", slug: "istoriya-belarusi", name: "История Беларуси", icon: "history", status: "ready" },
      { id: "english", slug: "anglijskij-yazyk", name: "Английский язык", icon: "english", status: "ready" },
      { id: "math", slug: "matematika", name: "Математика", icon: "math", status: "ready" },
    ],
  },
  {
    id: "7",
    slug: "7-klass",
    kind: "class",
    label: "7",
    name: "7 класс",
    nameInTitle: "7 класс",
    subjects: [
      { id: "algebra", slug: "algebra", name: "Алгебра", icon: "algebra", status: "soon" },
      { id: "geometry", slug: "geometriya", name: "Геометрия", icon: "geometry", status: "soon" },
      {
        id: "english",
        slug: "anglijskij-yazyk",
        name: "Английский язык",
        icon: "english",
        status: "soon",
        trainers: ["english-words"],
      },
      { id: "historybel", slug: "istoriya-belarusi", name: "История Беларуси", icon: "history", status: "soon" },
      { id: "physics", slug: "fizika", name: "Физика", icon: "physics", status: "soon" },
    ],
  },
  {
    id: "0",
    slug: "dlya-vseh",
    kind: "collection",
    label: "Для всех",
    name: "Для всех",
    nameInTitle: "для всех",
    subjects: [{ id: "minecraft", slug: "minecraft", name: "Minecraft", icon: "game", status: "ready" }],
  },
];

export const TRAINERS: Trainer[] = [
  {
    id: "multiplication",
    slug: "tablica-umnozheniya",
    name: "Таблица умножения",
    description: "Умножение и деление на скорость. Тренируй таблицу, собирай очки и поднимайся от Луны до другой галактики.",
    status: "ready",
  },
  {
    id: "english-words",
    slug: "anglijskie-slova",
    name: "Английские слова",
    description: "Слова по юнитам — от выбора перевода к письму. Закрывай слова и открывай новые планеты.",
    status: "ready",
  },
];

export const CLASS_GROUPS = GROUPS.filter((g) => g.kind === "class");

export function findGroup(slug: string | undefined): Group | undefined {
  return GROUPS.find((g) => g.slug === slug);
}

export function findSubject(group: Group | undefined, slug: string | undefined): Subject | undefined {
  return group?.subjects.find((s) => s.slug === slug);
}

export function findTrainer(id: TrainerId): Trainer {
  const t = TRAINERS.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown trainer ${id}`);
  return t;
}

export function readySubjects(group: Group): Subject[] {
  return group.subjects.filter((s) => s.status === "ready");
}

export function readyTrainers(subject: Subject): Trainer[] {
  return (subject.trainers ?? []).map(findTrainer).filter((t) => t.status === "ready");
}

/** A subject is shown when it has topics and tests, or a working trainer. */
export function subjectIsOpen(subject: Subject): boolean {
  return subject.status === "ready" || readyTrainers(subject).length > 0;
}

export function openSubjects(group: Group): Subject[] {
  return group.subjects.filter(subjectIsOpen);
}

export function groupHasContent(group: Group): boolean {
  return openSubjects(group).length > 0;
}
