// CONCEPT: deze tekst moet nog worden goedgekeurd door Mike Baets en het Grescollege.
// Verandert de route van de gegevens (andere host, andere AI-dienst, wel iets opslaan), pas dan
// ook deze pagina aan.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClearDeviceData } from "@/components/privacy/ClearDeviceData";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Wat er gebeurt met wat je typt op Biologie met Buffy.",
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gres-blue/10 bg-card p-5">
      <h2 className="mb-2 text-lg font-semibold text-gres-blue">{title}</h2>
      <div className="space-y-3 text-base leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl tracking-wide text-gres-blue">
        Wat gebeurt er met wat ik typ?
      </h1>
      <div className="rounded-2xl border border-gres-yellow/40 bg-gres-yellow/10 p-5 text-base leading-relaxed">
        <p className="mb-2 font-semibold">Kort gezegd</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Je hebt geen account nodig. Wij vragen niet wie je bent.</li>
          <li>Wat je aan Buffy vraagt, gaat naar een computer van een ander bedrijf.</li>
          <li>Zet daarom nooit persoonlijke dingen in de chat of in je antwoorden.</li>
        </ul>
      </div>

      <Block title="Wie heeft deze site gemaakt?">
        <p>Mike Baets, docent biologie op het Grescollege.</p>
      </Block>

      <Block title="Wie is Buffy?">
        <p>
          Buffy is geen mens, maar AI: een computerprogramma dat zelf zinnen maakt. Buffy maakt soms
          fouten. Twijfel je? Kijk in je boek of vraag het je docent.
        </p>
      </Block>

      <Block title="Waar gaat mijn tekst naartoe?">
        <p>
          Typ je iets in de chat, of laat je Buffy een open vraag nakijken? Dan gaat jouw tekst eerst
          naar onze server (bij het bedrijf Vercel). Die stuurt hem door naar OpenRouter, een bedrijf in
          Amerika, en dat geeft hem aan een AI-model van weer een ander bedrijf. Je tekst gaat dus ook
          naar landen buiten Europa.
        </p>
        <p>
          Wij bewaren jouw tekst niet op onze server. We tellen alleen hoe vaak Buffy per paragraaf
          wordt gebruikt en hoe vaak een antwoord goed of fout is. Daar staat geen naam bij.
          Onze server gebruikt je internetadres (IP-adres) alleen om te merken als er veel te veel
          vragen tegelijk komen.
        </p>
      </Block>

      <Block title="Wat zet ik er niet in?">
        <p>
          Je achternaam, adres, telefoonnummer, wachtwoorden, of dingen over je gezondheid of je
          familie. Ook niet over iemand anders. Zit je ergens mee? Praat met je mentor of bel gratis met
          de Kindertelefoon: 0800-0432.
        </p>
      </Block>

      <Block title="Wat staat er op mijn eigen apparaat?">
        <p>
          Je voortgang, de laatste paragraaf die je opende, een toets die nog niet af is en of je
          licht of donker gebruikt. Dat staat alleen in deze browser. Je gesprek met Buffy verdwijnt
          als je het tabblad sluit.
        </p>
        <p>
          Werk je op een computer die anderen ook gebruiken? Wis dan alles als je klaar bent.
        </p>
        <ClearDeviceData />
      </Block>

      <Block title="En de video's?">
        <p>
          De video&apos;s staan op YouTube. Open je een les met een video, dan maakt je browser contact
          met YouTube. Start je de video, dan weet YouTube ook wat je kijkt.
        </p>
      </Block>

      <Block title="Heb je een vraag?">
        <p>Vraag het aan je docent biologie.</p>
      </Block>
    </div>
  );
}
