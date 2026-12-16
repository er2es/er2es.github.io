import type { SiteContent } from './model';

export const hu: SiteContent = {
  lang: 'hu',
  meta: {
    title: 'Szabó József – full-stack PHP-fejlesztő (Symfony, Angular, PostgreSQL)',
    description: 'Szabó József budapesti full-stack PHP-fejlesztő: Symfony, Angular, TypeScript, PostgreSQL-triggerek és tárolt eljárások, REST / SOAP API-k. Távmunka / hibrid.',
    ogLocale: 'hu_HU',
  },
  ui: {
    skip: 'Ugrás a tartalomra',
    navLabel: 'Szekciók',
    tabsLabel: 'Gyors navigáció',
    sections: { profile: 'Profil', experience: 'Tapasztalat', skills: 'Készségek', projects: 'Projektek', about: 'Rólam', contact: 'Kapcsolat' },
    otherLanguage: 'English',
    tags: 'Címkék',
    theme: { label: 'Téma', auto: 'Automatikus', light: 'Világos', dark: 'Sötét', autoNote: 'Automatikus: a rendszered témáját követi (most: {now})' },
    palette: {
      open: 'Keresés az önéletrajzban',
      short: 'Keresés',
      placeholder: 'pl. PHP, Selenium',
      empty: 'Nincs találat',
      close: 'Bezárás',
      ask: 'Kérdés',
      thinking: 'Dolgozom rajta',
      onDevice: 'A válasz a te eszközödön készült, semmi nem hagyja el a böngészőt.',
      askFailed: 'Erre most nincs válaszom, itt vannak helyette a találatok.',
    },
    egg: {
      title: 'A motorháztető alatt',
      intro: 'Élőben mérve, a böngésződben, éppen most.',
      version: 'Verzió',
      coverage: 'Tesztlefedettség, logikai réteg',
      requests: 'Kérések',
      thirdParty: 'Harmadik féltől származó cookie-k',
      cookies: 'Az oldal saját cookie-jai',
      transferred: 'Oldal mérete, tömörítve',
      scripts: 'JavaScript, tömörítve',
      dom: 'DOM-elemek',
      lcp: 'Legnagyobb tartalom megjelenése (LCP)',
      cls: 'Elrendezés elmozdulása (CLS)',
      framework: 'Keretrendszer',
      typescript: 'TypeScript',
      rendering: 'Renderelés',
      renderingValue: 'Előrenderelt, hidratált',
      built: 'Build',
      tests: 'Tesztek',
      pagespeed: 'Mérd le a PageSpeed Insightsszal',
      localStorage: 'Helyi tárhely',
      sessionStorage: 'Munkamenet-tárhely',
      close: 'Bezárás',
    },
  },
  hero: {
    name: 'Szabó József',
    role: 'Full-stack PHP-fejlesztő · Symfony, Angular, PostgreSQL · QA',
    location: 'Budapest',
    status: 'TÁVMUNKA / HIBRID',
    cta: 'Írj nekem',
    portraitAlt: 'Szabó József fekete-fehér portréja',
  },
  profile: {
    paragraphs: [
      'Budapesti full-stack PHP-fejlesztő vagyok. Webalkalmazásokat fejlesztek: a szerveroldalon Symfonyval, a böngészőben Angularral és TypeScripttel. A munkám nem ér véget az alkalmazáskódnál: PostgreSQL-ben triggereket és tárolt eljárásokat is írok, és részt veszek az adatbázis tervezésében.',
      'Több mint három évig egy webes platform fejlesztését koordináltam GitLab CI/CD-re és RHEL-re épülő környezetben: én szerveztem a külső fejlesztőcsapat által átadott verziók belső tesztelését, a platform supportoldalát pedig egyedül építettem fel.',
      'A tesztelés felől érkeztem a fejlesztéshez. 2008-ban adat-előkészítéssel és VBA-val indult az informatikai pályám, aztán több évig szoftvertesztelő voltam: Selenium WebDriverrel írtam automatizált teszteket, emellett felhasználói elfogadási (UAT) és felfedező tesztelésben vettem részt. Azóta refaktoráltam legacy PHP-kódot, Laravelben és CodeIgniterben is készítettem alkalmazásokat, néhány évig pedig WordPresszel foglalkoztam: egy több mint 200 webhelyből álló multisite-rendszert gondoztam, és témákat is fejlesztettem hozzá.',
    ],
    hobbies: { label: 'Szabadidőben', cinema: 'Mozi', woods: 'Erdei kirándulás', dog: 'Kutyák', walk: 'Séta', pho: 'Pho leves', games: 'Videójátékok' },
  },
  experience: {
    arc: 'Évek és szakmai területek rácsa: minél erősebb a szín, annál több technológiát és módszert használtam abban az évben.',
  },
  skills: {
    groups: {
      backend: 'Backend',
      frontend: 'Frontend',
      database: 'Adatbázis',
      devops: 'DevOps / Infra',
      quality: 'Tesztelés / QA',
      other: 'Egyéb',
    },
  },
  projects: { open: 'GitHub' },
  about: {
    education: {
      heading: 'Végzettség',
      items: ['Számítástechnikai szoftverüzemeltető, OKJ-s középfokú szakképesítés (2002–2007)'],
    },
    languages: {
      heading: 'Nyelvek',
      items: [
        'Magyar: anyanyelv',
        'Angol, szakmai olvasás: középszint',
        'Angol, beszéd és írás: alapszint',
      ],
    },
    award: {
      heading: 'Elismerés',
      text: 'Egy állami egyetem „A tanév embere” díját kaptam (2016/17), mert bevezettem a kutatási pályázatok kezelését és nyomon követését végző informatikai rendszert.',
    },
    soft: { label: 'Soft skillek', team: 'Csapatjátékos', comms: 'Kommunikáció', solo: 'Önállóság', detail: 'Alaposság', solve: 'Problémamegoldás', learn: 'Tanulékonyság' },
    research: {
      heading: 'Írásaim',
      intro: 'A dev.to-n írok cikkeket backend fejlesztésről, adatbázisokról, valamint tesztelésről és minőségbiztosításról, a saját projektjeim és tapasztalataim alapján.',
    },
  },
  contact: {
    workMode: 'TÁVMUNKA / HIBRID · Budapest',
  },
  items: {
    chamber: {
      title: 'Vezető PHP-fejlesztő',
      org: 'Országos szakmai kamara',
      points: [
        'Egy több mint hároméves projektben koordináltam egy Symfony-backendre és Angular-frontendre épülő webes platform technikai és fejlesztési feladatait; a külső fejlesztőcsapat által átadott verziók belső tesztelését is én szerveztem.',
        'Hibákat javítottam és új funkciókat fejlesztettem a Symfony-backendben és az Angular-frontendben, GitLab CI/CD-re és RHEL-re épülő környezetben.',
        'X.509-alapú hitelesítéssel is dolgoztam.',
        'PostgreSQL-lekérdezéseket, triggereket és tárolt eljárásokat írtam, bővítettem és optimalizáltam; az adatbázis-tervezésről és az infrastruktúra-igényekről a belső kollégákkal egyeztettem.',
        'CI/CD pipeline-okat építettem ki egy többkonténeres, többszerveres környezetben, leállás nélküli (zero downtime) kiadásokkal.',
        'A projektek minőségbiztosítása is hozzám tartozott: SonarQube, e2e és unit tesztek, felhasználói elfogadási teszt (UAT) és CI/CD. Emellett egy legacy Java- és Go-alapú mikroszolgáltatás-környezetet is karbantartottam.',
        'Legutóbb egy Podmanre épülő, többkonténeres webalkalmazáson dolgoztam: koordináltam a fejlesztését és a minőségbiztosítását, és megírtam a hozzá szükséges PostgreSQL-eljárásokat.',
        'A platform supportoldalát egyedül építettem fel, Symfonyban és Angularban.',
        'Partnerszervezeteknek webalkalmazásokat, valamint REST és SOAP API-végpontokat készítettem.',
        'Fejlesztettem és karbantartottam a szervezet WordPress-oldalait és intranetét, refaktoráltam legacy PHP-kódot, és technikai szakértőként más fejlesztési projekteket is támogattam.',
      ],
    },
    'uni-med': {
      title: 'PHP-fejlesztő',
      org: 'Állami orvosi egyetem',
      points: [
        'Az egyetem WordPress multisite-rendszerén dolgoztam, amely több mint 200 webhelyet és mintegy 800 adminisztrátort szolgált ki.',
        'Az alapoktól újraépítettem a kezdőlapot és a hírrovatot, frontend- és backendoldalon is.',
        'WordPress-témákat készítettem SASS-szal, Node-dal, Gulppal és Bootstrap 4-gyel, emellett kisebb Laravel-alkalmazásokat is írtam.',
      ],
    },
    welfare: {
      title: 'PHP-fejlesztő',
      org: 'Állami szociális igazgatóság',
      points: [
        'A nyílt forráskódú, Ubuntun futó SeedDMS dokumentumkezelőt a szervezet ügymenetéhez és jogosultsági rendjéhez igazítottam.',
      ],
    },
    'uni-admin': {
      title: 'Informatikai szakértő',
      org: 'Állami egyetem (közigazgatási képzés)',
      points: [
        'Két webes rendszer fejlesztését és tesztelését koordináltam; mindkettőt egy külső beszállító készítette.',
        'Kapcsolattartó voltam a beszállító felé, és ellenőriztem az átadott verziók minőségét.',
        'Bevezettem az egyetem belső kutatási pályázati rendszerét és egy kormányzati mutatókat követő monitoringrendszert; utóbbi az egyetem egyik EU-s projektjében végzett szakértői munkát támogatta.',
      ],
    },
    'health-inst': {
      title: 'Junior elemző',
      org: 'Állami egészségfejlesztési intézet',
      points: ['Kimutatásokat készítettem, adatbázis-lekérdezéseket írtam és adatokat tisztítottam egy EU-s projekt szakértői munkájához.'],
    },
    'edu-authority': {
      title: 'Szoftvertesztelő (QA)',
      org: 'Országos oktatási hivatal',
      points: ['Oktatási informatikai rendszerek új verzióit teszteltem, részben Selenium WebDriverrel írt automatizált tesztekkel.'],
    },
    'pricing-co': {
      title: 'Szoftvertesztelő (QA)',
      org: 'Online árösszehasonlító cég',
      points: ['Webes szoftvereket teszteltem egy több mint tízfős informatikai csapatban, többek között Selenium WebDriverrel.'],
    },
    'edu-nonprofit': {
      title: 'IT-asszisztens',
      org: 'Oktatási nonprofit cég',
      points: ['Adatokat készítettem elő elemzésekhez, és VBA-val automatizált adatfelvételi lapokat, adatbázisokat építettem Excelben és Accessben.'],
    },
    fuzzphony: {
      title: 'Fuzzphony',
      summary: 'Saját, nyílt forráskódú keresőkönyvtáram PHP-hoz és Symfonyhoz, amely csak a PostgreSQL-re támaszkodik. Rangsorolt teljes szöveges keresést ad, amely elnézi az elírásokat és figyelmen kívül hagyja az ékezeteket, szűrőkkel és lekérdezőnyelvvel; nincs szükség hozzá Elasticsearchre, Meilisearchre vagy más külső szolgáltatásra. A meglévő táblákhoz nem nyúl: az indexet mellettük, egy külön táblában tárolja. AI-ügynökökkel, agentic workflow-ban készült, és sok minőségi kapun kell átmennie: kiterjedt tesztkészletek, mutációs tesztelés, PHPStan a legmagasabb szinten, Deptrac-szabályok az architektúrára és független review-k.',
      points: [],
    },
    slimfony: {
      title: 'Slimfony',
      summary: 'Minimalista PHP-keretrendszer mikroszolgáltatásokhoz: FrankenPHP worker módban fut, és néhány Symfony-komponensre épül. A konténer és az útvonalak már buildeléskor lefordulnak, és két kérés között semmi nem marad meg a memóriában. Alapból biztonságos: nem szivárog ki hibainformáció, és bekapcsolt hitelesítésnél (JWT) minden tiltott, amíg a hívó nincs azonosítva. A PostgreSQL-hozzáférés hosszú életű workerben is biztonságos, a Prometheus-metrikák és az állapot-ellenőrzés (health check) pedig be vannak építve.',
      points: [],
    },
    'cv-site': {
      title: 'Ez az önéletrajz-oldal',
      summary: 'Ez az oldal, amit éppen nézel. Angularban készült, magyarul és angolul is olvasható, nem tölt be külső szolgáltatást, és nem követi a látogatókat. Minden módosításnál automatikusan lefut a típusellenőrzés és a lint, valamint a unit-, end-to-end és akadálymentességi tesztek.',
      points: [],
    },
    audit: {
      title: 'Audit- és adminisztrációs rendszerek',
      summary: 'Webalkalmazások jogszabályi megfelelőségi auditokhoz, amelyeknek az üzleti logikáját én alakítottam ki. Az űrlapok dinamikusan épülnek fel mintegy 400, többféle típusú kérdésből, összetett validációval; a válaszokat a rendszer kiértékeli, és DOCX-dokumentumot generál belőlük. Ugyanerre a modellre épül egy egyszerűbb, CodeIgniterben írt auditalkalmazás is, körülbelül 300 kérdéssel és saját számítási, összesítési szabályokkal.',
      points: ['Projekttervező és -nyilvántartó rendszer (Laravel 7, Bootstrap).', 'EU-s támogatásokat nyilvántartó rendszer (Laravel 8, Backpack).'],
    },
    'gov-reporting': {
      title: 'Kormányzati mutatók oldala',
      summary: 'Kormányzati mutatókat bemutató WordPress-oldal, amelyet 2020-ig én terveztem, fejlesztettem és üzemeltettem. Az egyik mutató technikai hátterén is dolgoztam: ez azt mérte 2015 és 2019 között, milyen messze van átlagosan közúton a legközelebbi kormányablak a fővároson kívül. A 2019-es jelentés nyomdakész változatát PHP-ban, TCPDF-fel állítottam elő. Néhány mutató módszertanát és számítási módját is én dolgoztam ki, a Google Maps API segítségével.',
      points: [],
    },
    wordpress: {
      title: 'WordPress-projektek',
      summary: 'Több megbízó WordPress-oldalait építettem fel, optimalizáltam és üzemeltettem: gyorsítótárazás, átállás PHP 7-re, szerverköltöztetés, CDN-beállítás, kisebb frontendmódosítások. Emellett készült egy szerepköralapú tudás- és dokumentumtár, továbbá ügyfélfelületek, valamint landing- és bemutatkozó oldalak.',
      points: [],
    },
    'sport-programme': {
      title: 'Országos sportnépszerűsítő program',
      summary: 'Egy országos felsőoktatási sportprogram online rendszere, amelyet én fejlesztettem és üzemeltettem. A program 2016-os zárásáig mintegy 17 000 felhasználó regisztrált a rendszerben.',
      points: [],
    },
    surveys: {
      title: 'Kérdőíves kutatások',
      summary: 'Kérdőíves adatfelvételi rendszerek, amelyek a teljes folyamatot lefedték, az űrlapoktól a lekérdezéseken át a statisztikai feldolgozásig; az IBM SPSS-t alapszinten használtam.',
      points: [],
    },
    'admissions-map': {
      title: 'Felvételi adatok vizualizációja',
      summary: 'Interaktív térkép a 2009 és 2013 közötti felsőoktatási felvételi adatokról, amelyen több dimenziót lehetett külön rétegként megjeleníteni.',
      points: [],
    },
  },
};
