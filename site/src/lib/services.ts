// Voltio's services: their tiles on Hem, and their cards and "Läs mer" texts on Tjänster.
import type { IconName } from '../components/icon.astro';

interface Service {
  id: string; // its place on Tjänster: /tjanster#id
  icon: IconName;
  title: string;
  summary: string;
  urgent?: boolean; // in amber instead of blue
  features: string[];
  details: string;
}

export const services: Service[] = [
  {
    id: 'akut-el-jour',
    icon: 'alert',
    title: 'Akut El Jour',
    summary: 'Vi finns tillgängliga dygnet runt för akuta elfel och nödsituationer.',
    urgent: true,
    features: ['24/7 tillgänglighet', 'Snabb responstid', 'Säker felsökning', 'Akutåtgärder'],
    details:
      'Elolyckor och strömavbrott inträffar oftast vid sämsta möjliga tidpunkt. Vår akutjour är aktiv dygnet ' +
      'runt, alla dagar om året — inklusive helger och röda dagar. Våra auktoriserade elektriker når dig ' +
      'snabbt och åtgärdar felet säkert, oavsett om det gäller kortslutning, trasigt elskåp eller totalt ' +
      'strömavbrott. Vi prioriterar alltid säkerheten och arbetar metodiskt tills problemet är helt löst.',
  },
  {
    id: 'nyinstallation',
    icon: 'bolt',
    title: 'Nyinstallation',
    summary: 'Kompletta elinstallationer för nybyggnation, tillbyggnader och renoveringar.',
    features: ['Projektering och planering', 'Kompletta elsystem', 'Slutbesiktning', 'Kvalitetsgaranti'],
    details:
      'Oavsett om du bygger nytt, bygger till eller renoverar hjälper vi dig från start till mål. Vi ' +
      'projekterar och installerar kompletta elsystem som uppfyller alla gällande normer och standarder. Vi ' +
      'samarbetar tätt med bygg- och hantverkslag för att hålla tidplanen, och avslutar varje projekt med en ' +
      'noggrann slutbesiktning som säkerställer att allt fungerar korrekt och säkert.',
  },
  {
    id: 'felsokning',
    icon: 'wrench',
    title: 'Felsökning och Reparation',
    summary: 'Experthjälp med att hitta och åtgärda elfel i befintliga system.',
    features: ['Systematisk felsökning', 'Moderna mätinstrument', 'Snabb reparation', 'Dokumentation'],
    details:
      'Mystiska elfel kan vara svåra att lokalisera utan rätt kompetens och utrustning. Vi använder moderna ' +
      'mätinstrument och en systematisk metodik för att hitta rotorsaken — inte bara symptomen. Det kan handla ' +
      'om trasiga kablar, lösa anslutningar eller överlastade kretsar. När felet är identifierat åtgärdar vi ' +
      'det korrekt och dokumenterar allt som gjorts för din trygghet.',
  },
  {
    id: 'renovering',
    icon: 'renew',
    title: 'Renovering av Elsystem',
    summary: 'Modernisering av äldre elsystem för ökad säkerhet och funktionalitet.',
    features: ['Systembedömning', 'Uppdatering av uttag', 'Jordfelsbrytare', 'Ökad kapacitet'],
    details:
      'Äldre fastigheter har ofta elsystem som inte uppfyller dagens krav på säkerhet och kapacitet. Vi ' +
      'bedömer ditt befintliga system och rekommenderar kostnadseffektiva uppgraderingar — från att installera ' +
      'jordfelsbrytare och byta uttag till att öka kapaciteten för moderna elbehov som laddstolpar och ' +
      'värmepumpar. Resultatet är ett säkrare hem och lägre risk för el-relaterade problem.',
  },
  {
    id: 'belysning',
    icon: 'bulb',
    title: 'Belysnings\u00adinstallation', // may break there where it is narrow
    summary: 'Professionell installation av inomhus- och utomhusbelysning.',
    features: ['LED-belysning', 'Smart styrning', 'Utomhusbelysning', 'Dimmer & ljusdesign'],
    details:
      'Rätt belysning förvandlar ett rum. Vi installerar allt från infällda spotlights och takbelysning till ' +
      'utomhusbelysning och dekorativt ljus. Vi är specialister på LED-lösningar som ger bättre ljuskvalitet ' +
      'och sparar upp till 80\u00a0% energi jämfört med traditionella glödlampor. Vi installerar även dimmrar, ' +
      'rörelsesensorer och smarta ljussystem som kan styras via app eller röst.',
  },
  {
    id: 'elcentral',
    icon: 'panel',
    title: 'Elcentral & Säkringsbyten',
    summary: 'Installation och uppdatering av elcentraler och säkringssystem.',
    features: ['Moderna elcentraler', 'Jordfelsbrytare', 'Kapacitetsökning', 'Besiktning'],
    details:
      'Elcentralen är hjärtat i fastighetens elsystem — en föråldrad central kan orsaka elavbrott, ' +
      'överhettning och i värsta fall brand. Vi installerar moderna centraler med automatsäkringar och ' +
      'jordfelsbrytare för bättre skydd och enklare hantering. Vi kan även uppgradera din befintliga central ' +
      'för att ge plats åt fler kretsar och ökad kapacitet.',
  },
  {
    id: 'smart-hem',
    icon: 'home',
    title: 'Smart Hem',
    summary: 'Installation av smarta hemlösningar för komfort och energibesparing.',
    features: ['Smart belysning', 'Hemautomation', 'App-kontroll', 'Energiövervakning'],
    details:
      'Gör ditt hem intelligent. Vi installerar och konfigurerar smarta hemsystem för belysning, uttag och ' +
      'energiövervakning — styrda via smartphone eller röstassistent. Med automatiseringar som tänder lamporna ' +
      'när du kommer hem eller stänger av allt när du går sparar du energi och ökar komforten. Vi hjälper dig ' +
      'även med konfiguration och bestämmer ihop vilket system som passar just dig.',
  },
];
