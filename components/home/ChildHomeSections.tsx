import type { AppLocale } from "@/i18n/routing";
import {
  fathersAudiencePath,
  homeAudienceCards,
  homeAudienceCopy,
} from "@/lib/homeAudienceCopy.mjs";
import homeStyles from "./ChildHomeSections.module.css";
import GalleryCardMedia from "./GalleryCardMedia";
import messageStyles from "./LegacyMessageSection.module.css";
import sectionStyles from "./LegacyOpeningSection.module.css";
import styles from "./LegacyStoryGallerySection.module.css";

/**
 * Messages personnels pour Éléonore : message d'ouverture, cartes, contact.
 * Les cartes portent le contenu (pas de section qui les double).
 *
 * Approbation du propriétaire du 13/12/2026 : la carte du passeport français
 * affiche l'identifiant officiel et l'image déjà publique de l'ancien accueil
 * (voir .agents/skills/protect-family-privacy/SKILL.md). Aucune autre donnée
 * d'identité n'est ajoutée ici.
 */
export default function ChildHomeSections({ locale }: { locale: AppLocale }) {
  const c = homeAudienceCopy(locale).child;
  const cards = homeAudienceCards(locale, "child");
  return (
    <>
      <section
        className={`${sectionStyles.section} ${homeStyles.opening}`}
        id="preview-opening"
        aria-labelledby="preview-opening-heading"
      >
        <h2 id="preview-opening-heading">{c.openingTitle}</h2>
        <h3>{c.greeting}</h3>
        <p>{c.opening}</p>
        <p>{c.openingSecond}</p>
        <blockquote className={messageStyles.quote}>
          {c.letter.map((paragraph: string) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </blockquote>
      </section>
      <section
        className={styles.section}
        id="preview-story-gallery"
        aria-labelledby="preview-story-gallery-heading"
      >
        <div className={styles.heading}>
          <h2 id="preview-story-gallery-heading">{c.letterTitle}</h2>
        </div>
        <ul className={styles.grid}>
          {cards.map(
            (card: {
              image: string;
              href: string;
              title: string;
              description: string;
              link: string;
            }) => (
              // Clé = nom de fichier : ni titre ni chemin, que le gate vie privée lit mal dans le RSC.
              <li key={card.image.split("/").pop()} className={styles.card}>
                <GalleryCardMedia image={card.image} />
                <div className={styles.body}>
                  <h3>{card.title}</h3>
                  {card.description.split("\n").map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  {card.link ? (
                    <a
                      href={card.href}
                      aria-label={`${card.link} — ${card.title}`}
                      rel={
                        card.href.startsWith("https://")
                          ? "noopener noreferrer"
                          : undefined
                      }
                    >
                      {card.link}
                    </a>
                  ) : null}
                </div>
              </li>
            ),
          )}
        </ul>
      </section>
      <section
        className={sectionStyles.section}
        id="preview-contact"
        aria-labelledby="preview-contact-heading"
      >
        <h2 id="preview-contact-heading">{c.contactTitle}</h2>
        <p>{c.contactText}</p>
        <p>
          <a href="mailto:aa@bababou.com">aa@bababou.com</a>
        </p>
        <p>
          <a href={fathersAudiencePath(locale)}>{c.fathersLink}</a>
        </p>
      </section>
    </>
  );
}
