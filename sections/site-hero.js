(() => {
  const script = document.currentScript;
  const sectionRoot = new URL('.', script.src);
  const siteRoot = new URL('../', sectionRoot);
  const targets = Array.from(document.querySelectorAll('[data-shared-hero]'));

  const ready = (async () => {
    if (!targets.length) return [];
    const response = await fetch(new URL('site-hero.html', sectionRoot), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Hero load failed: ${response.status}`);
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const source = template.content.querySelector('.site-hero');
    if (!source) throw new Error('Shared hero section is missing');

    return targets.map(target => {
      const key = target.dataset.sharedHero;
      const hero = source.cloneNode(true);
      const copy = Array.from(template.content.querySelectorAll('template[data-hero-page]'))
        .find(item => item.dataset.heroPage === key);
      if (copy) hero.querySelector('.site-hero__copy').replaceChildren(copy.content.cloneNode(true));
      hero.querySelectorAll('img[src]').forEach(img => {
        img.src = new URL(img.getAttribute('src'), siteRoot).href;
      });

      // Existing mobile booking observers keep observing this same section node.
      target.replaceChildren(...hero.childNodes);
      target.dataset.sharedHeroLoaded = 'true';
      target.dispatchEvent(new CustomEvent('site-hero:loaded', { bubbles: true }));
      return target;
    });
  })();

  window.RapigenSiteHero = { ready };
  ready.catch(error => console.error('[공통 히어로]', error));
})();
