(async function () {
    const loaderScript = document.currentScript;
    const root = new URL('.', loaderScript.src);
    const requestedSections = loaderScript.dataset.sharedSections || 'all';
    if (requestedSections !== 'directions' && requestedSections !== 'program-facilities' && !document.querySelector('link[data-shared-sections-style]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = new URL('shared-sections.css', root).href;
        link.dataset.sharedSectionsStyle = '';
        document.head.appendChild(link);
    }
    if ((requestedSections === 'directions' || requestedSections === 'injection') && !document.querySelector('link[data-shared-directions-style]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = new URL('shared-directions.css', root).href;
        link.dataset.sharedDirectionsStyle = '';
        document.head.appendChild(link);
    }

    const load = async name => {
        const url = new URL(name, root);
        if (name === 'healthcare-tour.html') {
            url.searchParams.set('v', '20261124');
        } else if (name === 'customer-reviews.html') {
            url.searchParams.set('v', '20261225');
        } else if (name === 'healthcare-injections.html' || name === 'family-injections.html') {
            url.searchParams.set('v', '20261227');
        } else if (name === 'operating-hours.html' || name === 'national-hours.html') {
            url.searchParams.set('v', '20261228-hours');
        }
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${name} 로드 실패: ${response.status}`);
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        return template.content.firstElementChild;
    };
    const findSectionByText = text => Array.from(document.querySelectorAll('section')).find(section => section.textContent.includes(text));

    try {
        if (requestedSections === 'program-facilities') {
            const target = document.querySelector('[data-shared-section="program-facilities"]');
            if (!target) return;
            const [feature, tour] = await Promise.all([
                load('program-lifetime-care.html'), load('program-center-tour.html')
            ]);
            target.replaceChildren(feature, tour);
            initProgramFeature(target);
            target.dataset.sharedLoaded = 'true';
            if (window.AOS) window.AOS.refreshHard();
            return;
        }

        if (requestedSections === 'directions') {
            const directions = await load('national-directions.html');
            const existing = document.querySelectorAll('#directions, #location');
            if (existing.length) {
                existing[0].replaceWith(directions);
                existing.forEach((section, index) => {
                    if (index > 0) section.remove();
                });
            } else {
                (document.querySelector('main') || document.body).appendChild(directions);
            }
            return;
        }

        if (requestedSections === 'injection') {
            const [feature, tour, reviews, hours, directions] = await Promise.all([
                load('program-lifetime-care.html'),
                load('national-tour.html'),
                load('customer-reviews.html'),
                load('national-hours.html'),
                load('national-directions.html')
            ]);
            const main = document.querySelector('main') || document.body;
            const featurePlaceholder = document.querySelector('[data-shared-section="healthcare-features"]');
            const oldFeature = document.querySelector('.feature-carousel-section');
            if (featurePlaceholder) featurePlaceholder.replaceWith(feature);
            else if (oldFeature) oldFeature.replaceWith(feature);
            else main.appendChild(feature);

            const oldTour = document.querySelector('.tour-section, .shared-national-tour, #interior');
            if (oldTour) oldTour.replaceWith(tour);
            else feature.after(tour);

            const oldReviews = document.querySelector('.customer-reviews-section, [data-shared-section="customer-reviews"]');
            if (oldReviews) oldReviews.replaceWith(reviews);
            else tour.after(reviews);

            const oldHours = document.querySelector('#hours, #location-section');
            if (oldHours) oldHours.replaceWith(hours);
            else reviews.after(hours);

            const oldDirections = document.querySelectorAll('#directions, #location');
            if (oldDirections.length) {
                oldDirections[0].replaceWith(directions);
                oldDirections.forEach((section, index) => {
                    if (index > 0) section.remove();
                });
            } else {
                hours.after(directions);
            }

            initFeature();
            if (window.AOS) window.AOS.refreshHard();
            return;
        }

        if (requestedSections === 'tour') {
            const tour = await load('healthcare-tour.html');
            const placeholder = document.querySelector('[data-shared-section="healthcare-tour"]');
            const oldTour = document.querySelector('.tour-section');
            const oldFacility = findSectionByText('센터 주요 시설') || findSectionByText('센터 주요시설');
            const target = placeholder || oldTour || oldFacility;

            if (target) target.replaceWith(tour);
            else (document.querySelector('main') || document.body).appendChild(tour);

            initTour();
            if (window.AOS) window.AOS.refreshHard();
            return;
        }

        const includeInjections = requestedSections !== 'core';
        const injectionSection = loaderScript.dataset.injectionSection || 'healthcare-injections.html';
        const sectionNames = [
            'healthcare-features.html', 'healthcare-tour.html', 'customer-reviews.html', 'operating-hours.html'
        ];
        if (includeInjections) sectionNames.unshift(injectionSection);

        const loadedSections = await Promise.all(sectionNames.map(load));
        const [injections, feature, tour, reviews, hours] = includeInjections
            ? loadedSections
            : [null, ...loadedSections];
        const main = document.querySelector('main') || document.body;
        const oldFacility = findSectionByText('센터 주요 시설') || findSectionByText('센터 주요시설');
        const oldInjections = document.querySelector('.injection-section');
        const oldFeature = document.querySelector('.feature-carousel-section');
        const featurePlaceholder = document.querySelector('[data-shared-section="healthcare-features"]');
        const oldTour = document.querySelector('.tour-section');
        const oldReviews = document.querySelector('.customer-reviews-section') || document.querySelector('[data-shared-section="customer-reviews"]') || findSectionByText('네이버 영수증 리뷰');
        const oldHours = document.getElementById('location-section');

        if (oldFeature) oldFeature.replaceWith(feature); else if (oldFacility) oldFacility.replaceWith(feature);
        else if (featurePlaceholder) featurePlaceholder.replaceWith(feature); else main.appendChild(feature);
        if (injections) {
            if (oldInjections) oldInjections.replaceWith(injections); else feature.before(injections);
        }
        if (oldTour) oldTour.replaceWith(tour); else feature.after(tour);
        if (oldReviews) oldReviews.replaceWith(reviews);
        else (tour.closest('.desktop-content-wrap') || tour).after(reviews);
        if (oldHours) oldHours.replaceWith(hours); else reviews.after(hours);

        if (injections) initInjections();
        initFeature();
        initTour();
        if (window.AOS) window.AOS.refreshHard();
    } catch (error) {
        console.error('[공용 섹션]', error);
    }

    function initProgramFeature(root) {
        const carousel = root.querySelector('#feature-carousel');
        const status = root.querySelector('#feature-carousel-status');
        const cards = Array.from(carousel.querySelectorAll('.feature-card'));
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const dots = cards.map((card, index) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'feature-carousel-dot';
            dot.setAttribute('aria-label', `${index + 1}번째 특징: ${card.querySelector('h3').textContent}`);
            dot.addEventListener('click', () => carousel.scrollTo({
                left: card.offsetLeft - (carousel.clientWidth - card.offsetWidth) / 2,
                behavior: reducedMotion.matches ? 'instant' : 'smooth'
            }));
            return dot;
        });
        status.replaceChildren(...dots);
        carousel.tabIndex = 0;
        carousel.setAttribute('role', 'region');
        const sync = () => {
            const center = carousel.scrollLeft + carousel.clientWidth / 2;
            let nearest = 0;
            cards.forEach((card, index) => {
                const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
                const previous = cards[nearest];
                if (distance < Math.abs(previous.offsetLeft + previous.offsetWidth / 2 - center)) nearest = index;
            });
            dots.forEach((dot, index) => {
                dot.classList.toggle('is-active', index === nearest);
                if (index === nearest) dot.setAttribute('aria-current', 'true');
                else dot.removeAttribute('aria-current');
            });
        };
        let frame;
        carousel.addEventListener('scroll', () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(sync);
        }, { passive: true });
        addEventListener('resize', sync);
        requestAnimationFrame(sync);
    }

    function initInjections() {
        const section = document.querySelector('.injection-section');
        const button = section?.querySelector('.injection-more-button');
        const label = button?.querySelector('.injection-more-label');
        if (!section || !button || !label) return;

        button.addEventListener('click', () => {
            const isCollapsed = section.classList.toggle('is-collapsed');
            button.setAttribute('aria-expanded', String(!isCollapsed));
            label.textContent = isCollapsed ? '수액 메뉴 더보기' : '수액 메뉴 접기';
        });
    }

    function initFeature() {
        const carousel = document.getElementById('feature-carousel');
        const status = document.getElementById('feature-carousel-status');
        if (!carousel || !status) return;
        const cards = Array.from(carousel.querySelectorAll('.feature-card'));
        let index = 0, timer, scrollTimer;
        status.replaceChildren(...cards.map((_, i) => { const dot = document.createElement('span'); dot.className = 'feature-carousel-dot'; dot.setAttribute('aria-label', `${i + 1}번째 특징`); return dot; }));
        const updateActiveCard = next => {
            index = (next + cards.length) % cards.length;
            cards.forEach((card, i) => { card.classList.toggle('is-active', i === index); card.setAttribute('aria-hidden', String(i !== index)); });
            status.querySelectorAll('.feature-carousel-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === index));
        };
        const move = (next, smooth = true) => {
            updateActiveCard(next);
            const card = cards[index];
            carousel.scrollTo({ left: card.offsetLeft - (carousel.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
        };
        const activateCenteredCard = () => {
            const viewportCenter = carousel.scrollLeft + carousel.clientWidth / 2;
            let nearestIndex = 0;
            let nearestDistance = Infinity;
            cards.forEach((card, cardIndex) => {
                const cardCenter = card.offsetLeft + card.offsetWidth / 2;
                const distance = Math.abs(cardCenter - viewportCenter);
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestIndex = cardIndex;
                }
            });
            updateActiveCard(nearestIndex);
        };
        const start = () => { clearInterval(timer); timer = setInterval(() => move(index + 1), 3000); };
        carousel.addEventListener('pointerdown', () => clearInterval(timer));
        carousel.addEventListener('pointerup', () => {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(activateCenteredCard, 120);
            start();
        });
        carousel.addEventListener('scroll', () => {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(activateCenteredCard, 120);
        }, { passive: true });
        window.addEventListener('resize', () => move(index, false));
        requestAnimationFrame(() => { move(0, false); start(); });
    }

    function initTour() {
        const tabs = document.querySelectorAll('.tour-tab');
        const panels = document.querySelectorAll('.tour-panel');
        const setup = panel => {
            if (panel.dataset.sharedInitialized) return;
            panel.dataset.sharedInitialized = 'true';
            const carousel = panel.querySelector('.tour-carousel');
            const cards = Array.from(panel.querySelectorAll('.tour-card'));
            const prev = panel.querySelector('[data-tour-direction="prev"]');
            const next = panel.querySelector('[data-tour-direction="next"]');
            const progress = panel.querySelector('.tour-progress-bar');
            let index = 0;
            const move = target => { index = Math.max(0, Math.min(target, cards.length - 1)); const card = cards[index]; carousel.scrollTo({ left: card.offsetLeft - (carousel.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' }); cards.forEach((item, i) => item.classList.toggle('is-active', i === index)); prev.disabled = index === 0; next.disabled = index === cards.length - 1; progress.style.width = `${(index + 1) / cards.length * 100}%`; };
            prev.addEventListener('click', () => move(index - 1)); next.addEventListener('click', () => move(index + 1)); requestAnimationFrame(() => move(0));
        };
        tabs.forEach(tab => tab.addEventListener('click', () => { tabs.forEach(item => { const active = item === tab; item.classList.toggle('is-active', active); item.setAttribute('aria-selected', String(active)); }); panels.forEach(panel => { const active = panel.dataset.tourPanel === tab.dataset.tourTarget; panel.hidden = !active; if (active) setup(panel); }); }));
        const initial = document.querySelector('.tour-panel:not([hidden])'); if (initial) setup(initial);
    }
})();
