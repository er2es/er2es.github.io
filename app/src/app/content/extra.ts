import type { StageId } from '../graph/pipeline';
import type { Locale } from './model';

/** Interface strings added with the interaction layer (kept apart from the CV copy in en.ts / hu.ts). */
export interface ExtraText {
  /** Spoken on the button that clears the chosen skill family in the career graph. */
  /** Spoken after the address on the copy button. */
  copy: string;
  /** Spoken after copying the address, and what the bubble over the button says (the short one). */
  copied: string;
  copiedShort: string;
  copyFailed: string;
  /** The prizes under the scratch card on the portrait (an easter egg): a title, a line, the small print. */
  prizes: readonly { title: string; text: string; small: string }[];
  /** The line above the button under the prize. */
  claim: string;
  /** What a node of the career line says: on the main line, or a branch of it. */
  fullTime: string;
  partTime: string;
  /** The line under the career graph on a touch screen, until a year is touched. */
  touch: string;
  /** The footer's link to the code and its licence. */
  source: string;
  /** The footer's link to the licence of the texts and photographs (all rights reserved). */
  contentLicence: string;
  /** Appended (visually hidden) to links that open in a new tab. */
  newTab: string;
  /** The mark on an article that the Symfony weekly newsletter linked ("They talked about us"). */
  featured: string;
  /** Read by a screen reader after the name of a press link on a project card. */
  pressNote: string;
  /** The newsletter's name on the mark: English on the English page, Hungarian on the Hungarian one. */
  weekly: string;
  /** The link to a project's own page on this site, and its note that the page is in English. */
  projectPage: string;
  inEnglish: string;
  toTop: string;
  noData: string;
  allArticles: string;
  moreArticles: string; // {n}
  filterLabel: string;
  loadingArticles: string;
  articlesFailed: string;
  articlesOnDevto: string;
  retry: string;
  /** Unfold / fold a long project description on narrow screens (spoken only). */
  more: string;
  less: string;
  /** Spoken on the round button that closes the dog's scene (the Shift x3 one) on a touch screen. */
  close: string;
  /** Spoken on the small keys of an open role card: the entry before it, the one after it, and putting the card away. */
  prevRole: string;
  nextRole: string;
  closeRole: string;
  /** The switch between the roles as a git log and as a pipeline: its name, the stages, what a job's result is called, the name of the log under a chosen job. */
  rolesView: string;
  stages: Record<StageId, string>;
  passed: string;
  running: string;
  jobLog: string;
  /** The last line of a job's log, and the summary above the stages ({stages}, {jobs}). */
  jobDone: string;
  jobRunning: string;
  pipeSummary: string;
  /** The job that waits after the last stage: its stage's name, its title and how it is started (a hand starts it). */
  nextStage: string;
  nextTitle: string;
  nextHow: string;
  /** The round X of an open project tile (and its tip): the tile is put away; Escape does the same. */
  closeTile: string;
}

export const EXTRA: Record<Locale, ExtraText> = {
  en: {
    copy: 'copy',
    copied: 'Email address copied to clipboard',
    copiedShort: 'Copied',
    copyFailed: 'Could not copy. The address is shown below.',
    prizes: [
      { title: 'A Nigerian prince wrote to you', text: 'He wants to leave you $4.5M. Send bank details.', small: 'Zero typos in the email. Now that’s suspicious.' },
      { title: 'Your computer has 3,412 viruses!', text: 'Call the number on the screen right now.', small: 'There is no number. There never was.' },
      { title: 'Free Bitcoin!', text: 'You mined 0.00000001 BTC. Minimum payout: 1 BTC.', small: 'Your power bill could have bought a real car.' },
      { title: 'Congratulations: 404', text: 'Your prize was not found.', small: 'Relax, it worked on staging.' },
      { title: 'Root access granted', text: 'sudo make me a sandwich', small: 'User is not in the sudoers file. This incident will be reported.' },
      { title: 'Parcel delivery failed', text: 'Pay a €1.99 fee to reschedule.', small: 'You ordered nothing, but curiosity wins anyway.' },
      { title: 'Hot singles in your area!', text: '3 pods nearby, all stuck in CrashLoopBackOff.', small: 'Missing env variables, that’s why they’re throwing a fit.' },
      { title: 'Direct push to main!', text: 'Merged on a Friday at 4:59 PM without tests.', small: 'DevOps is on its way to your house with torches.' },
      { title: 'Chrome memory leak', text: 'You just opened a 5th tab.', small: 'Your RAM is actively writing its final will.' },
      { title: 'SQL Injection successful!', text: 'SELECT * FROM salaries WHERE user = "me";', small: 'Access denied. Try again from the CEO’s laptop.' },
        ],
    claim: 'Collect the real prize 😁',
    fullTime: 'Full-time',
    partTime: 'Part-time',
    touch: 'Touch or drag across a year for the details',
    source: 'Source',
    contentLicence: 'Content: all rights reserved',
    newTab: '(opens in a new tab)',
    featured: 'Featured in A Week of Symfony',
    pressNote: 'an article about the project',
    weekly: 'A Week of Symfony',
    projectPage: 'Project page',
    inEnglish: '(in English)',
    toTop: 'Back to top',
    noData: 'no contributions',
    allArticles: 'All',
    moreArticles: 'Show {n} more',
    filterLabel: 'Filter the articles by topic',
    loadingArticles: 'Loading the articles…',
    articlesFailed: 'dev.to isn’t reachable right now, so the last known list is shown.',
    articlesOnDevto: 'See them on dev.to',
    retry: 'Try again',
    more: 'Read more',
    less: 'Show less',
    close: 'Close',
    prevRole: 'Previous role',
    nextRole: 'Next role',
    closeRole: 'Close the role',
    rolesView: 'View of the roles',
    stages: { support: 'IT support', qa: 'QA', dev: 'Development', lead: 'Lead' },
    passed: 'passed',
    running: 'running',
    jobLog: 'Job log',
    jobDone: 'Job succeeded',
    jobRunning: 'Job still running',
    pipeSummary: '{stages} stages · {jobs} jobs',
    nextStage: 'waiting',
    nextTitle: 'Next: your team',
    nextHow: 'manual trigger',
    closeTile: 'Close (Esc)',
  },
  hu: {
    copy: 'másolása',
    copied: 'Az e-mail-cím a vágólapra került',
    copiedShort: 'Másolva',
    copyFailed: 'Nem sikerült kimásolni. A címet lent találod.',
    prizes: [
      { title: 'Egy nigériai herceg írt neked', text: 'Rád hagyna 4,5 millió dollárt, csak a banki adataid kellenek.', small: 'Nincs elgépelés a levélben. Ez már gyanús.' },
      { title: '3412 vírus van a gépeden!', text: 'Hívd azonnal a képernyőn látható számot!', small: 'Nincs ott szám. Soha nem is volt.' },
      { title: 'Ingyen Bitcoin!', text: 'Kibányásztál 0,00000001 BTC-t. Kifizetés 1 BTC-től.', small: 'A villanyszámládból már vehettél volna egy autót.' },
      { title: 'Gratulálunk: 404', text: 'A nyereményed nem található.', small: 'Nyugi, stagingen még működött.' },
      { title: 'Root-hozzáférés megadva', text: 'sudo csinálj nekem egy szendvicset', small: 'A felhasználó nincs a sudoers fájlban. Az esetet jelenteni fogjuk.' },
      { title: 'A csomagod kézbesítése sikertelen', text: 'Fizess 490 Ft-ot az újraküldéshez.', small: 'Nem rendeltél semmit, de a kíváncsiság úgyis győz.' },
      { title: 'Forró szinglik a környéken!', text: '3 pod van a közeledben, mind CrashLoopBackOffban.', small: 'Hiányzik egy környezeti változó, ezért hisztiznek.' },
      { title: 'Közvetlenül a mainre pusholtál!', text: 'Péntek 16:59-kor, tesztelés nélkül.', small: 'A DevOps már úton van hozzád, fáklyákkal.' },
      { title: 'Chrome-memóriaszivárgás', text: 'Megnyitottad az ötödik fület.', small: 'A RAM-od épp a végrendeletét írja.' },
      { title: 'Sikeres SQL injection!', text: 'SELECT * FROM fizetesek WHERE ember = "én";', small: 'Hozzáférés megtagadva. Próbáld meg a vezérigazgató gépéről.' },
    ],
    claim: 'Kérem az igazi nyereményt 😁',
    fullTime: 'Teljes munkaidő',
    partTime: 'Részmunkaidő',
    touch: 'A részletekért érints meg egy évet, vagy húzd végig rajtuk az ujjad.',
    source: 'Forráskód',
    contentLicence: 'Tartalom: minden jog fenntartva',
    newTab: '(új lapon nyílik)',
    featured: 'Szerepel a Symfony heti összefoglalójában',
    pressNote: 'cikk a projektről',
    weekly: 'Symfony heti összefoglaló',
    projectPage: 'Projektoldal',
    inEnglish: '(angol nyelvű)',
    toTop: 'Vissza a tetejére',
    noData: 'nincs tevékenység',
    allArticles: 'Mind',
    moreArticles: 'Még {n} cikk',
    filterLabel: 'Cikkek szűrése téma szerint',
    loadingArticles: 'Cikkek betöltése…',
    articlesFailed: 'A dev.to most nem érhető el, ezért a legutóbb letöltött listát mutatom.',
    articlesOnDevto: 'Megnézem a dev.to-n',
    retry: 'Újrapróbálom',
    more: 'Teljes leírás',
    less: 'Rövid leírás',
    close: 'Bezárás',
    prevRole: 'Előző munkakör',
    nextRole: 'Következő munkakör',
    closeRole: 'Kártya bezárása',
    rolesView: 'Munkakörök megjelenítése',
    stages: { support: 'IT-support', qa: 'QA', dev: 'Fejlesztés', lead: 'Lead' },
    passed: 'lefutott',
    running: 'fut',
    jobLog: 'Job log',
    jobDone: 'Sikeresen lefutott',
    jobRunning: 'Még fut…',
    pipeSummary: '{stages} stage · {jobs} job',
    nextStage: 'rád vár',
    nextTitle: 'Következő: a csapatod',
    nextHow: 'manuális indítás',
    closeTile: 'Bezárás (Esc)',
  },
};
