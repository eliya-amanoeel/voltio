import { Helmet } from 'react-helmet-async'

// The text describes what the site really does. Update it, and the date at the bottom, when any of this changes:
// - the contact form (form/service/Program.cs): mailed through one.com, nothing stored on the server
// - the visitor log: written by the homelab's edge server (hosts/edge/Caddyfile), shortened IPs, at most 90 days
// - cookies and third parties: none; fonts and images are served from this site
export default function Integritet() {
  return (
    <>
      <Helmet>
        <title>Integritetspolicy — Voltio EL AB</title>
        <meta name="description" content="Så hanterar Voltio EL AB dina personuppgifter när du kontaktar oss eller besöker hemsidan, hur länge vi sparar dem och vilka rättigheter du har." />
        <link rel="canonical" href="https://voltioel.se/integritet" />
        <meta property="og:title" content="Integritetspolicy — Voltio EL AB" />
        <meta property="og:url" content="https://voltioel.se/integritet" />
      </Helmet>
      {/* ═══ PAGE HEADER ═══ */}
      <div className="page-header">
        <div className="container">
          <h1>Integritets<span>policy</span></h1>
          <p>Vi använder dina uppgifter för att svara dig och utföra jobbet. Hemsidan har inga kakor.</p>
        </div>
      </div>

      {/* ═══ POLICY ═══ */}
      <section className="section-white">
        <div className="container">
          <div className="policy">
            <h2>När du kontaktar oss</h2>
            <p>Skickar du kontaktformuläret får vi ditt namn, din e-postadress, ditt telefonnummer och ditt meddelande som ett mejl. Ringer eller mejlar du får vi de uppgifter du själv lämnar. Vi använder dem för att svara dig, lämna offert och utföra arbetet om du anlitar oss. Du måste inte lämna några uppgifter, men utan dem kan vi inte återkomma till dig.</p>
            <p>För att stoppa spam räknar servern hur många meddelanden som kommer från samma IP-adress under en timme. Adressen hålls bara i minnet under tiden och sparas inte.</p>

            <h2>Hur länge vi sparar uppgifterna</h2>
            <p>Blir det inget uppdrag raderar vi uppgifterna inom 12 månader. Blir det ett uppdrag sparar vi dem så länge vi behöver dem för arbetet och eventuella garantier. Fakturor och annan bokföring sparar vi i minst sju år, eftersom bokföringslagen kräver det.</p>

            <h2>Besöksstatistik</h2>
            <p>Servern för en logg över besöken, till exempel vilken sida som öppnades, när och med vilken webbläsare. I loggen kortas IP-adressen innan den sparas, så att den inte pekar ut just dig. Loggen raderas efter 90 dagar. Därefter finns bara sammanräknad statistik kvar.</p>

            <h2>Kakor</h2>
            <p>Hemsidan använder inga kakor och hämtar inget innehåll från andra företag.</p>

            <h2>Vilka som hanterar uppgifterna åt oss</h2>
            <p>Hemsidan, kontaktformuläret och besöksloggen finns på servrar i Sverige som sköts av vår webbleverantör. Mejlen hanteras av one.com, ett danskt företag med servrar i Danmark.</p>

            <h2>Varför vi får använda uppgifterna</h2>
            <p>Dataskyddsförordningen (GDPR) kräver en rättslig grund. När du ber om en offert eller anlitar oss behöver vi uppgifterna för att ingå och uppfylla avtalet med dig. Gäller det något annat, eller kontaktar du oss för ett företags räkning, har vi ett berättigat intresse av att kunna svara. Vi har också ett berättigat intresse av att se hur hemsidan används och att skydda formuläret mot missbruk. Bokföringen sparar vi för att lagen kräver det.</p>

            <h2>Dina rättigheter</h2>
            <p>Du har rätt att få veta vilka uppgifter vi har om dig och få en kopia av dem. Du kan också be oss att rätta, radera, begränsa eller flytta dem, och du kan invända mot hur vi använder dem. Mejla <a href="mailto:info@voltioel.se">info@voltioel.se</a> så hjälper vi dig.</p>
            <p>Är du inte nöjd med hur vi hanterar dina uppgifter kan du klaga hos <a href="https://www.imy.se/">Integritetsskyddsmyndigheten (IMY)</a>.</p>

            <h2>Personuppgiftsansvarig</h2>
            <p>Voltio EL AB, org.nr 559577-1006, ansvarar för uppgifterna. Du når oss på <a href="mailto:info@voltioel.se">info@voltioel.se</a> eller <a href="tel:0739133613">073-913 36 13</a>.</p>

            <p className="policy-updated">Senast uppdaterad 24 december 2026.</p>
          </div>
        </div>
      </section>
    </>
  )
}
