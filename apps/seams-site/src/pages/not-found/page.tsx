import React from 'react';
import { GrainField } from '@seams-internal/grain-field';
import NavbarCompact from '@/components/Navbar/NavbarCompact';
import { InkDrawing } from '@/components/h2/ink/InkScene';
import { flourGoatScene } from '@/components/h2/ink/scenes';
import { ArrowRightAnim } from '@/components/ArrowRightAnim';
import { useSiteRouter } from '@/app/router/useSiteRouter';
import { useSiteCopy } from '@/i18n/browser';
import { H2Footer } from '@/components/h2/sections';
import { siteProducts } from '@/shared/siteProducts';
import '@/styles/h2.css';
import './styles.css';

/* Unknown routes: copy on the left, and a panel on the right where a baby goat
   has tipped over a flour sack. The products of the site are under the actions. */

export function NotFoundPage(): React.JSX.Element {
  const { linkProps } = useSiteRouter();
  const copy = useSiteCopy();
  const text = copy.notFound;
  const homeProps = linkProps('/');
  const docsProps = linkProps('/docs/');
  const pathname = typeof window === 'undefined' ? '' : window.location.pathname;

  return (
    <div className="h2-page">
      <NavbarCompact />
      <div className="h2-col">
        <main className="not-found" aria-labelledby="not-found-title">
          <div className="h2-shell not-found__grid">
            <div className="not-found__copy">
              <p className="h2-kicker">{text.kicker}</p>
              <h1 id="not-found-title" className="h2-display not-found__title">
                {text.title}
              </h1>
              <p className="not-found__sub">{text.sub}</p>
              {pathname ? (
                <p className="not-found__path">
                  <span>{text.requested}</span>
                  <code>{pathname}</code>
                </p>
              ) : null}
              <div className="not-found__ctas">
                <a
                  className="h2-btn h2-btn--primary h2-btn--lg"
                  href={homeProps.href}
                  onClick={homeProps.onClick}
                >
                  {text.home}
                  <ArrowRightAnim size={12} />
                </a>
                <a
                  className="h2-btn h2-btn--outline h2-btn--lg"
                  href={docsProps.href}
                  onClick={docsProps.onClick}
                >
                  {copy.common.readDocs}
                </a>
              </div>
              <nav className="not-found__forks" aria-label={text.popular}>
                {siteProducts.map((product) => {
                  const productProps = linkProps(product.to);
                  return (
                    <a
                      key={product.id}
                      className="h2-fork"
                      href={productProps.href}
                      onClick={productProps.onClick}
                    >
                      <span className="h2-fork__chip" aria-hidden>
                        <GrainField field={product.field} />
                      </span>
                      {product.title}
                    </a>
                  );
                })}
              </nav>
            </div>

            <div className="not-found__panel" aria-hidden="true">
              <InkDrawing scene={flourGoatScene} className="not-found__ink" />
              <span className="not-found__code">404</span>
            </div>
          </div>
        </main>
        <H2Footer />
      </div>
    </div>
  );
}

export default NotFoundPage;
