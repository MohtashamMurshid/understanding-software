"use client";

import type { Artifact } from "@/lib/artifact-schema";
import styles from "./article-artifact.module.css";

export const DEMO_ARTIFACT: Artifact = {
  kicker: "A VISUAL FIELD NOTE / PROTOTYPE",
  title: "What happens when you press a button?",
  deck: "A small physical gesture begins a relay race through glass, electricity, code, and distant machines.",
  lede: [
    "A button looks like one thing. To the software beneath it, it is a stack of agreements: the screen agrees to sense your finger, the operating system agrees to deliver an event, and the application agrees on what that event means.",
    "The useful mental model is not a single command moving downward. It is a signal being translated, layer by layer, until human intent becomes machine work—and then translated all the way back into light.",
  ],
  readingTime: "5 MIN READ",
  figures: [],
  sections: [
    {
      id: "contact",
      number: "01",
      heading: "First, the glass notices",
      paragraphs: [
        "A modern touchscreen holds a nearly invisible grid of conductive material. Your finger changes the electrical field around part of that grid. A controller samples the change and estimates a position.",
        "At this point there is no button and no meaning—only coordinates, pressure-like measurements, and time.",
      ],
      pullQuote: "The machine does not see a button. It sees a change, then asks which story that change belongs to.",
    },
    {
      id: "event",
      number: "02",
      heading: "A coordinate becomes an event",
      paragraphs: [
        "The operating system combines raw samples into a gesture: touch began, moved, or ended. It routes that event to the application whose window is under your finger.",
        "The application compares the coordinates with its layout. If they fall inside an interactive region, your physical action finally becomes a semantic one: activate this control.",
      ],
    },
    {
      id: "work",
      number: "03",
      heading: "The useful work can begin",
      paragraphs: [
        "The handler may change local state, read a file, or send a request across the network. Each path introduces another set of translations, delays, and possible failures.",
        "When the work finishes, the interface is rendered again. Pixels change, the display emits new light, and the system closes the loop by showing you what happened.",
      ],
    },
  ],
};

export function ArticleArtifact({ artifact }: { readonly artifact: Artifact }) {
  const figures = new Map(artifact.figures.map((figure) => [figure.id, figure]));

  return (
    <article className={styles.article}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>{artifact.kicker}</p>
        <h1>{artifact.title}</h1>
        <p className={styles.deck}>{artifact.deck}</p>
        <div className={styles.byline}>
          <span>UNDERSTANDING SOFTWARE</span>
          <span>{artifact.readingTime}</span>
          <span>GENERATED FIELD GUIDE</span>
        </div>
      </header>

      <section className={styles.lede}>
        {artifact.lede.map((paragraph, index) => (
          <p className={index === 0 ? styles.dropCap : undefined} key={paragraph}>
            {paragraph}
          </p>
        ))}
      </section>

      {artifact.figures.length === 0 ? <PrototypeDiagram /> : null}

      <div className={styles.sections}>
        {artifact.sections.map((section) => {
          const figure = section.figureId ? figures.get(section.figureId) : undefined;
          return (
            <section className={styles.section} key={section.id}>
              <div className={styles.sectionIndex}>
                <span>{section.number}</span>
                <span aria-hidden="true" className={styles.indexLine} />
              </div>
              <div className={styles.sectionBody}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.pullQuote ? (
                  <blockquote>
                    <span aria-hidden="true">“</span>
                    {section.pullQuote}
                  </blockquote>
                ) : null}
                {figure ? (
                  <figure className={styles.figure}>
                    <div className={styles.imageFrame}>
                      <img alt={figure.alt} src={figure.url} />
                    </div>
                    <figcaption>
                      <span>FIG. {figure.id.toUpperCase()}</span>
                      <p>{figure.caption}</p>
                    </figcaption>
                  </figure>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>

      <footer className={styles.articleFooter}>
        <span>END NOTE</span>
        <p>
          Built in conversation by an orchestrator, a document writer, and a GPT
          Image 2 art agent.
        </p>
      </footer>
    </article>
  );
}

function PrototypeDiagram() {
  return (
    <figure className={styles.prototypeFigure}>
      <div className={styles.diagram}>
        <svg
          aria-label="A signal moving through interface, application, operating system, and hardware layers"
          role="img"
          viewBox="0 0 960 530"
        >
          <defs>
            <pattern height="20" id="micro-grid" patternUnits="userSpaceOnUse" width="20">
              <path d="M 20 0 L 0 0 0 20" fill="none" opacity=".18" stroke="currentColor" />
            </pattern>
          </defs>
          <rect fill="url(#micro-grid)" height="530" width="960" />
          <g className={styles.diagramLayers}>
            <path d="M120 110 480 35 840 110 480 185Z" />
            <path d="M120 205 480 130 840 205 480 280Z" />
            <path d="M120 300 480 225 840 300 480 375Z" />
            <path d="M120 395 480 320 840 395 480 470Z" />
          </g>
          <g className={styles.signalPath}>
            <path d="M480 74v337" />
            <circle cx="480" cy="74" r="12" />
            <circle cx="480" cy="169" r="12" />
            <circle cx="480" cy="264" r="12" />
            <circle cx="480" cy="359" r="12" />
            <circle cx="480" cy="411" r="12" />
          </g>
          <g className={styles.diagramLabels}>
            <text x="145" y="95">INTERFACE</text>
            <text x="145" y="190">APPLICATION</text>
            <text x="145" y="285">OPERATING SYSTEM</text>
            <text x="145" y="380">HARDWARE</text>
          </g>
        </svg>
      </div>
      <figcaption>
        <span>FIG. 001</span>
        <p>
          The same signal changes meaning as it crosses each layer. Every boundary is
          a translation.
        </p>
      </figcaption>
    </figure>
  );
}
