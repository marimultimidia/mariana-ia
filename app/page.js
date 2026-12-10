import ConfettiCelebration from './components/ConfettiCelebration';
import { getContentsSummary } from './lib/contents';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { total: publishedCount } = await getContentsSummary();

  return (
    <>
      <ConfettiCelebration />

      <main className={styles.container}>
        <section className={styles.card}>
          <span className={styles.badge}>
            <span className={styles.dot} aria-hidden="true" />
            Página quebrada de propósito
          </span>

          <h1 className={styles.title}>Marimultimidia</h1>

          <p className={styles.description}>
            Estamos neste exato momento construindo o Marimultimidia. Um lugar
            na internet para quem trabalha ou se interessa sobre tecnologia e
            precisa consumir conteúdos com valor concreto
          </p>

          <div className={styles.counterBox} aria-live="polite">
            <span className={styles.counterValue}>{publishedCount}</span>
            <span className={styles.counterLabel}>
              {publishedCount === 1
                ? 'conteúdo publicado no Marimultimidia'
                : 'conteúdos publicados no Marimultimidia'}
            </span>
          </div>

          <div className={styles.contactSection}>
            <p className={styles.contactLabel}>Canal oficial de contato</p>
            <a
              className={styles.contactLink}
              href="https://linktr.ee/marimultimidia/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Fale conosco
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
