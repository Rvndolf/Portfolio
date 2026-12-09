/* ============================================================
   BILLY SWEENEY INSPIRED PORTFOLIO — INTERACTION & SMOOTH SCROLL ENGINE
   Buttery-smooth momentum scrolling (no element-level shifting)
   ============================================================ */

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

// The "back to craft" links on project/pipelines pages return to
// `index.html#craft`. Treat that as a direct return: skip the intro loader
// and restore the craft position instead of replaying the home animation.
const isCraftReturnNavigation = window.location.hash === '#craft';

// Persisted for the tab so a trip to a project/pipelines page and back
// returns the user to exactly where they left the main page.
const CRAFT_RETURN_STORAGE_KEY = 'portfolio:craft-return-position';

function readSavedCraftPosition() {
    try {
        const raw = sessionStorage.getItem(CRAFT_RETURN_STORAGE_KEY);
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (!saved || !Number.isFinite(saved.scrollY)) return null;
        return saved;
    } catch (_) {
        return null;
    }
}

function clearSavedCraftPosition() {
    try {
        sessionStorage.removeItem(CRAFT_RETURN_STORAGE_KEY);
    } catch (_) {}
}

function rememberCraftPosition() {
    try {
        const craft = document.getElementById('craft');
        if (!craft) return;

        // Only remember departures that happen while the craft section is
        // on screen (including its pinned photo stage).
        const rect = craft.getBoundingClientRect();
        const viewportCenter = window.innerHeight / 2;
        if (rect.top > viewportCenter || rect.bottom < viewportCenter) return;

        const trigger = craft._craftTrigger;
        sessionStorage.setItem(CRAFT_RETURN_STORAGE_KEY, JSON.stringify({
            scrollY: Math.round(window.scrollY || window.pageYOffset || 0),
            progress: trigger ? Math.max(0, Math.min(1, trigger.progress)) : null
        }));
    } catch (_) {}
}

if (isCraftReturnNavigation) {
    // Drop the fragment so the browser does not perform its own anchor jump
    // before we position the page.
    try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (_) {}
} else {
    // Any fresh visit starts a new journey; don't restore an old departure.
    clearSavedCraftPosition();
}

window.addEventListener('pagehide', rememberCraftPosition);

function resetScrollToIntro() {
    if (isCraftReturnNavigation) return;

    const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (navEntry && navEntry.type === 'reload' && window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

resetScrollToIntro();

// Prevent horizontal trackpad/touch swipes from triggering browser history navigation
(() => {
    const blockHorizontalWheel = (e) => {
        if (e.ctrlKey || e.metaKey) return;
        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        if (absX > 0 && (absX >= absY || (absX >= 1 && absY <= 2))) {
            e.preventDefault();
        }
    };

    window.addEventListener('wheel', blockHorizontalWheel, { passive: false, capture: true });
    document.addEventListener('wheel', blockHorizontalWheel, { passive: false, capture: true });

    let startX = 0;
    let startY = 0;
    let lockHorizontal = false;

    window.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        lockHorizontal = false;
    }, { passive: true, capture: true });

    window.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        const dx = Math.abs(e.touches[0].clientX - startX);
        const dy = Math.abs(e.touches[0].clientY - startY);
        if (lockHorizontal || (dx > dy && dx > 6)) {
            lockHorizontal = true;
            e.preventDefault();
        }
    }, { passive: false, capture: true });
})();

document.addEventListener('DOMContentLoaded', () => {
    resetScrollToIntro();

    // ── 01. Cache Key Elements ──────────────────────────────────
    const sideNavLinks     = document.querySelectorAll('.side-nav .nav-link');
    const drawerLinks      = document.querySelectorAll('.drawer-link');
    const sections         = document.querySelectorAll('.section');
    const mobileToggle     = document.getElementById('mobileToggle');
    const mobileDrawer     = document.getElementById('mobileDrawer');
    const drawerBackdrop   = document.getElementById('drawerBackdrop');
    const audienceTabs     = document.querySelectorAll('.audience-tab');
    const audiencePanes    = document.querySelectorAll('.audience-pane');
    const copyEmailBtn     = document.getElementById('copyEmailBtn');
    const copyToast        = document.getElementById('copyToast');

    // ── 02. Smooth Momentum Scrolling Physics Engine ─────────────
    // Uses Lenis for momentum / inertia scrolling, with a lerp scroller fallback.
    // Elements stay completely static in place; only the scroll movement is smoothed.
    let lenisInstance = null;
    let targetScrollY = window.pageYOffset;
    let currentScrollY = window.pageYOffset;
    let isVirtualScrolling = false;
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof window.Lenis !== 'undefined' && !prefersReducedMotion) {
        // Initialize Lenis with gentle, natural momentum curve
        lenisInstance = new window.Lenis({
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            wheelMultiplier: 1.0,
            touchMultiplier: 1.5,
            infinite: false
        });

        lenisInstance.on('scroll', (e) => {
            currentScrollY = e.scroll;
            updateActiveNav();
        });
        lenisInstance.scrollTo(0, { immediate: true });
    } else if (!isTouchDevice && !prefersReducedMotion) {
        // Lightweight custom momentum lerp scroller fallback
        window.addEventListener('wheel', (e) => {
            if (e.ctrlKey || e.metaKey) return;
            e.preventDefault();

            const maxScroll = Math.max(
                document.body.scrollHeight,
                document.documentElement.scrollHeight
            ) - window.innerHeight;

            const delta = e.deltaY;
            targetScrollY = Math.max(0, Math.min(targetScrollY + delta, maxScroll));
            isVirtualScrolling = true;
        }, { passive: false });

        window.addEventListener('scroll', () => {
            if (!isVirtualScrolling) {
                targetScrollY = window.pageYOffset;
                currentScrollY = window.pageYOffset;
            }
        }, { passive: true });
    }

    // Main animation loop running on requestAnimationFrame
    function renderLoop(time) {
        if (lenisInstance) {
            lenisInstance.raf(time);
        } else if (isVirtualScrolling && !prefersReducedMotion) {
            // Lerp interpolation: smooth catch-up delay for momentum
            const diff = targetScrollY - currentScrollY;
            currentScrollY += diff * 0.085;

            window.scrollTo(0, currentScrollY);

            // Settle when difference is sub-pixel
            if (Math.abs(diff) < 0.5) {
                currentScrollY = targetScrollY;
                isVirtualScrolling = false;
            }

            updateActiveNav();
        }

        requestAnimationFrame(renderLoop);
    }

    requestAnimationFrame(renderLoop);

    // ── 03. Olive-Green Block Curtain & Initial Page Loader ─────
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const hasMotion = typeof window.Motion !== 'undefined' && typeof window.Motion.animate === 'function';
    const CURTAIN_EASE = [0.76, 0, 0.24, 1];
    const CURTAIN_CSS_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
    const INTRO_EASE = [0.16, 1, 0.3, 1];
    const INTRO_CSS_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const SLOT_EASE = [0.16, 1.04, 0.3, 1];
    const SLOT_CSS_EASE = 'cubic-bezier(0.16, 1.04, 0.3, 1)';

    const pageTransition = document.getElementById('pageTransition');
    const curtainRow1 = pageTransition ? Array.from(pageTransition.querySelectorAll('.row-1 .block')) : [];
    const curtainRow2 = pageTransition ? Array.from(pageTransition.querySelectorAll('.row-2 .block')) : [];
    const curtainBlocks = [...curtainRow1, ...curtainRow2];

    function shuffleBlocks(blocks) {
        const copy = blocks.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function cancelBlockAnimations(blocks) {
        blocks.forEach((block) => {
            if (typeof block.getAnimations === 'function') {
                block.getAnimations().forEach((anim) => anim.cancel());
            }
        });
    }

    function animateRowBlocks(blocks, fromScaleY, toScaleY, durationSec, staggerSec, { randomize = false } = {}) {
        const ordered = randomize ? shuffleBlocks(blocks) : blocks;
        if (hasMotion && typeof window.Motion.stagger === 'function') {
            return window.Motion.animate(
                ordered,
                { scaleY: [fromScaleY, toScaleY] },
                {
                    duration: durationSec,
                    delay: window.Motion.stagger(staggerSec),
                    ease: CURTAIN_EASE
                }
            ).finished;
        }
        return Promise.all(
            ordered.map((block, index) => {
                const jitterMs = randomize ? (Math.random() * 24) : 0;
                const anim = block.animate(
                    [
                        { transform: `scaleY(${fromScaleY})` },
                        { transform: `scaleY(${toScaleY})` }
                    ],
                    {
                        duration: durationSec * 1000,
                        delay: index * staggerSec * 1000 + jitterMs,
                        easing: CURTAIN_CSS_EASE,
                        fill: 'forwards'
                    }
                );
                return anim.finished.then(() => {
                    block.style.transform = `scaleY(${toScaleY})`;
                    anim.cancel();
                }).catch(() => {});
            })
        );
    }

    function coverWithCurtain({ durationSec = 0.72, staggerSec = 0.075, randomize = false } = {}) {
        if (curtainBlocks.length === 0) return Promise.resolve();
        cancelBlockAnimations(curtainBlocks);
        curtainBlocks.forEach((block) => {
            block.style.visibility = 'visible';
            block.style.transform = 'scaleY(0)';
        });
        return Promise.all([
            animateRowBlocks(curtainRow1, 0, 1, durationSec, staggerSec, { randomize }),
            animateRowBlocks(curtainRow2, 0, 1, durationSec, staggerSec, { randomize })
        ]).then(() => {
            curtainBlocks.forEach((block) => {
                block.style.transform = 'scaleY(1)';
            });
        });
    }

    function revealFromCurtain({ durationSec = 0.9, staggerSec = 0.09, randomize = false } = {}) {
        if (curtainBlocks.length === 0) return Promise.resolve();
        cancelBlockAnimations(curtainBlocks);
        curtainBlocks.forEach((block) => {
            block.style.visibility = 'visible';
            block.style.transform = 'scaleY(1)';
        });
        return Promise.all([
            animateRowBlocks(curtainRow1, 1, 0, durationSec, staggerSec, { randomize }),
            animateRowBlocks(curtainRow2, 1, 0, durationSec, staggerSec, { randomize })
        ]).then(() => {
            curtainBlocks.forEach((block) => {
                block.style.transform = 'scaleY(0)';
                block.style.visibility = 'hidden';
            });
        });
    }

    // Sequence on initial open:
    //  1. Dirty white screen + black text: "Randolf Amaranto" flashes in, then "—" (em dash).
    //  2. Olive green 2x5 blocks wipe in (top & bottom toward center, left to right).
    //  3. Preloader is dismissed behind the blocks, then blocks split open to reveal index.html.
    (function initPageLoader() {
        // Direct returns from project/pipelines pages skip the name flash and
        // curtain sweep entirely; the handler at the end of setup reveals craft.
        if (isCraftReturnNavigation) return;

        const preloader = document.getElementById('preloader');
        const nameEl = preloader ? preloader.querySelector('.preloader-name') : null;
        const dashEl = preloader ? preloader.querySelector('.preloader-dash') : null;

        if (!preloader || !pageTransition || !nameEl || !dashEl || curtainBlocks.length === 0) {
            document.documentElement.classList.remove('is-loading');
            return;
        }

        // Compensate for the page's custom scrollbar width while overflow is locked
        // so revealing the scrollbar at the end causes zero horizontal layout shift.
        function getScrollbarWidth() {
            if (document.documentElement.scrollHeight <= window.innerHeight) return 0;
            const probe = document.createElement('div');
            probe.style.cssText = 'position:fixed;top:-9999px;width:100px;height:100px;overflow-y:scroll;visibility:hidden;pointer-events:none;';
            document.body.appendChild(probe);
            const width = probe.offsetWidth - probe.clientWidth;
            probe.remove();
            return Math.max(0, width);
        }

        const compensatedScrollbar = getScrollbarWidth();
        if (compensatedScrollbar > 0) {
            document.body.style.paddingRight = `${compensatedScrollbar}px`;
        }

        if (lenisInstance) {
            lenisInstance.stop();
        }

        if (!prefersReducedMotion) {
            document.documentElement.classList.add('intro-pending');
        }

        function finishLoader() {
            curtainBlocks.forEach((b) => {
                b.style.transform = 'scaleY(0)';
                b.style.visibility = 'hidden';
            });
            preloader.remove();
            document.documentElement.classList.remove('is-loading');
            if (compensatedScrollbar > 0) {
                document.body.style.paddingRight = '';
            }

            if (lenisInstance) {
                lenisInstance.start();
                if (typeof lenisInstance.resize === 'function') {
                    lenisInstance.resize();
                }
            }

            // Let scroll-driven sections re-measure once the page is interactive
            window.dispatchEvent(new Event('site:loader-complete'));
        }

        function animateStaggerSlideUp(elements, { yOffset, durationSec, staggerSec, startDelaySec = 0 }) {
            if (!elements || elements.length === 0) return Promise.resolve();

            elements.forEach((el) => {
                el.style.opacity = '0';
                el.style.transform = `translateY(${yOffset}px)`;
            });

            const waapiAnims = [];
            const motionControls = [];

            const animPromise = (hasMotion && typeof window.Motion.stagger === 'function')
                ? (() => {
                    const ctrl = window.Motion.animate(
                        elements,
                        { opacity: [0, 1], y: [yOffset, 0] },
                        {
                            duration: durationSec,
                            delay: window.Motion.stagger(staggerSec, { startDelay: startDelaySec }),
                            ease: INTRO_EASE
                        }
                    );
                    motionControls.push(ctrl);
                    return ctrl.finished;
                })()
                : Promise.all(
                    elements.map((el, index) => {
                        const anim = el.animate(
                            [
                                { opacity: 0, transform: `translateY(${yOffset}px)` },
                                { opacity: 1, transform: 'translateY(0)' }
                            ],
                            {
                                duration: durationSec * 1000,
                                delay: (startDelaySec + index * staggerSec) * 1000,
                                easing: INTRO_CSS_EASE,
                                fill: 'both'
                            }
                        );
                        waapiAnims.push(anim);
                        return anim.finished;
                    })
                );

            return animPromise.finally(() => {
                elements.forEach((el) => {
                    el.style.opacity = '';
                    el.style.transform = '';
                });
                // Cancel filling animations so they don't override later inline transforms (e.g. X parallax)
                waapiAnims.forEach((anim) => {
                    try { anim.cancel(); } catch (_) {}
                });
                motionControls.forEach((ctrl) => {
                    try {
                        if (typeof ctrl.cancel === 'function') ctrl.cancel();
                        else if (typeof ctrl.stop === 'function') ctrl.stop();
                    } catch (_) {}
                });
            });
        }

        function animateNavbarSlotMachine() {
            const sideNav = document.getElementById('sideNav');
            const navLinks = sideNav ? Array.from(sideNav.querySelectorAll('.nav-link')) : [];
            const promises = [];

            if (sideNav && navLinks.length > 0 && getComputedStyle(sideNav).display !== 'none') {
                const labels = navLinks.map((link) => {
                    const span = link.querySelector('.nav-label');
                    return span ? span.textContent.trim() : link.textContent.trim();
                });
                const maxWidth = Math.ceil(
                    Math.max(...navLinks.map((link) => link.getBoundingClientRect().width))
                ) + 2;

                navLinks.forEach((link, idx) => {
                    const finalLabel = labels[idx];
                    const rowHeight = Math.max(16, Math.round(link.getBoundingClientRect().height));
                    const stops = 5 + idx;

                    link.classList.add('is-spinning');
                    link.style.height = `${rowHeight}px`;
                    link.style.minWidth = `${maxWidth}px`;

                    const reel = document.createElement('span');
                    reel.className = 'nav-reel';
                    reel.setAttribute('aria-hidden', 'true');

                    // Index 0 (resting at y=0) is the link's true label;
                    // rows 1..stops spin downward through the masked window first.
                    for (let s = 0; s <= stops; s++) {
                        const item = document.createElement('span');
                        item.className = s === 0 ? 'nav-reel-item' : 'nav-reel-item nav-reel-item--spin';
                        item.textContent = s === 0
                            ? finalLabel
                            : labels[(idx + s) % labels.length];
                        item.style.height = `${rowHeight}px`;
                        item.style.lineHeight = `${rowHeight}px`;
                        reel.appendChild(item);
                    }

                    const startY = -(stops * rowHeight);
                    reel.style.opacity = '0';
                    reel.style.transform = `translateY(${startY}px)`;
                    link.appendChild(reel);

                    const durationSec = 0.95 + idx * 0.14;
                    const delaySec = idx * 0.085;

                    const spinDone = hasMotion
                        ? Promise.all([
                            window.Motion.animate(
                                reel,
                                { opacity: [0, 1] },
                                { duration: 0.22, delay: delaySec, ease: 'easeOut' }
                            ).finished,
                            window.Motion.animate(
                                reel,
                                { y: [startY, 0] },
                                { duration: durationSec, delay: delaySec, ease: SLOT_EASE }
                            ).finished
                        ])
                        : Promise.all([
                            reel.animate(
                                [{ opacity: 0 }, { opacity: 1 }],
                                { duration: 220, delay: delaySec * 1000, easing: 'ease-out', fill: 'both' }
                            ).finished,
                            reel.animate(
                                [
                                    { transform: `translateY(${startY}px)` },
                                    { transform: 'translateY(0)' }
                                ],
                                {
                                    duration: durationSec * 1000,
                                    delay: delaySec * 1000,
                                    easing: SLOT_CSS_EASE,
                                    fill: 'both'
                                }
                            ).finished
                        ]);

                    promises.push(
                        spinDone.finally(() => {
                            reel.remove();
                            link.classList.remove('is-spinning');
                            link.style.height = '';
                            link.style.minWidth = '';
                        })
                    );
                });
            }

            if (mobileToggle && getComputedStyle(mobileToggle).display !== 'none') {
                mobileToggle.style.opacity = '0';
                mobileToggle.style.transform = 'translateY(-16px) rotate(-180deg)';
                const toggleAnim = hasMotion
                    ? window.Motion.animate(
                        mobileToggle,
                        { opacity: [0, 1], y: [-16, 0], rotate: [-180, 0] },
                        { duration: 0.85, ease: SLOT_EASE }
                    )
                    : mobileToggle.animate(
                        [
                            { opacity: 0, transform: 'translateY(-16px) rotate(-180deg)' },
                            { opacity: 1, transform: 'translateY(0) rotate(0deg)' }
                        ],
                        { duration: 850, easing: SLOT_CSS_EASE, fill: 'both' }
                    );
                promises.push(
                    toggleAnim.finished.finally(() => {
                        mobileToggle.style.opacity = '';
                        mobileToggle.style.transform = '';
                        try {
                            if (typeof toggleAnim.cancel === 'function') toggleAnim.cancel();
                            else if (typeof toggleAnim.stop === 'function') toggleAnim.stop();
                        } catch (_) {}
                    })
                );
            }

            return Promise.all(promises);
        }

        async function playEntranceAnimations() {
            const tabs = Array.from(audienceTabs);
            const activeWords = Array.from(
                document.querySelectorAll('#intro .audience-pane.active .intro-headline .hl-word')
            );
            const audienceDisplay = document.getElementById('audienceDisplay');
            const headlineTargets = activeWords.length > 0
                ? activeWords
                : (audienceDisplay ? [audienceDisplay] : []);

            try {
                // Prepare initial hidden positions before lifting intro-pending opacity rules
                tabs.forEach((el) => {
                    el.style.opacity = '0';
                    el.style.transform = 'translateY(24px)';
                });
                headlineTargets.forEach((el) => {
                    el.style.opacity = '0';
                    el.style.transform = 'translateY(30px)';
                });

                document.documentElement.classList.replace('intro-pending', 'intro-animating');

                await Promise.all([
                    animateStaggerSlideUp(tabs, {
                        yOffset: 24,
                        durationSec: 0.78,
                        staggerSec: 0.08,
                        startDelaySec: 0
                    }),
                    animateStaggerSlideUp(headlineTargets, {
                        yOffset: 30,
                        durationSec: 0.85,
                        staggerSec: 0.032,
                        startDelaySec: 0.16
                    }),
                    animateNavbarSlotMachine()
                ]);
            } catch (err) {
                console.error('Post-load entrance animation error:', err);
            } finally {
                tabs.forEach((el) => {
                    el.style.opacity = '';
                    el.style.transform = '';
                });
                headlineTargets.forEach((el) => {
                    el.style.opacity = '';
                    el.style.transform = '';
                });
                document.documentElement.classList.remove('intro-pending', 'intro-animating');
                window.dispatchEvent(new Event('site:entrance-complete'));
            }
        }

        // Respect reduced motion: brief non-flashing reveal without curtain sweep
        if (prefersReducedMotion) {
            nameEl.style.opacity = '1';
            dashEl.style.opacity = '1';
            pageTransition.style.display = 'none';

            wait(220).then(() => {
                const fadeAnim = hasMotion
                    ? window.Motion.animate(preloader, { opacity: 0 }, { duration: 0.2, ease: 'easeOut' }).finished
                    : preloader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished;
                return fadeAnim.catch(() => {});
            }).finally(finishLoader);
            return;
        }

        function animateFlashElement(el, motionKeyframes, waapiKeyframes, durationSec) {
            if (hasMotion) {
                return window.Motion.animate(el, motionKeyframes, {
                    duration: durationSec,
                    times: [0, 0.24, 0.54, 1],
                    ease: 'easeOut'
                }).finished.then(() => {
                    el.style.opacity = '1';
                    el.style.transform = 'none';
                });
            }
            return el.animate(waapiKeyframes, {
                duration: durationSec * 1000,
                easing: 'ease-out',
                fill: 'forwards'
            }).finished.then(() => {
                el.style.opacity = '1';
                el.style.transform = 'none';
            });
        }

        const REVEAL_DURATION_SEC = 0.9;
        const REVEAL_STAGGER_SEC = 0.09;

        async function runLoaderSequence() {
            let entranceStarted = false;
            let entrancePromise = null;

            const startEntranceOnce = () => {
                if (!entranceStarted) {
                    entranceStarted = true;
                    entrancePromise = playEntranceAnimations();
                }
                return entrancePromise;
            };

            try {
                // Wait briefly for web fonts so the name renders crisp without FOUT
                if (document.fonts && document.fonts.ready) {
                    await Promise.race([document.fonts.ready, wait(300)]);
                }
                await wait(60);

                // 1. Flash "Randolf Amaranto" first
                await animateFlashElement(
                    nameEl,
                    { opacity: [0, 1, 0.14, 1], y: [6, 0, 0, 0] },
                    [
                        { opacity: 0, transform: 'translateY(6px)', offset: 0 },
                        { opacity: 1, transform: 'translateY(0)', offset: 0.24 },
                        { opacity: 0.14, transform: 'translateY(0)', offset: 0.54 },
                        { opacity: 1, transform: 'translateY(0)', offset: 1 }
                    ],
                    0.42
                );

                await wait(90);

                // 2. Flash the Em dash "—" right after the name
                await animateFlashElement(
                    dashEl,
                    { opacity: [0, 1, 0.14, 1], scaleX: [0.3, 1, 1, 1] },
                    [
                        { opacity: 0, transform: 'scaleX(0.3)', offset: 0 },
                        { opacity: 1, transform: 'scaleX(1)', offset: 0.24 },
                        { opacity: 0.14, transform: 'scaleX(1)', offset: 0.54 },
                        { opacity: 1, transform: 'scaleX(1)', offset: 1 }
                    ],
                    0.36
                );

                await wait(280);

                // 3. Olive green blocks sweep over the dirty white screen
                await coverWithCurtain({ durationSec: 0.72, staggerSec: 0.075 });

                // 4. Dismiss preloader behind the curtain, split blocks open to reveal HTML,
                //    and launch navbar + intro entrance when reveal is 70% complete
                preloader.style.display = 'none';
                await wait(60);
                const revealTotalMs = (REVEAL_DURATION_SEC + Math.max(0, curtainRow1.length - 1) * REVEAL_STAGGER_SEC) * 1000;
                const revealPromise = revealFromCurtain({ durationSec: REVEAL_DURATION_SEC, staggerSec: REVEAL_STAGGER_SEC });
                wait(Math.round(revealTotalMs * 0.7)).then(startEntranceOnce);
                await revealPromise;
            } catch (err) {
                console.error('Page loader transition error:', err);
            } finally {
                finishLoader();
            }

            await startEntranceOnce();
        }

        runLoaderSequence();
    })();

    // ── 04. Randomized Olive-Green Curtain Section Jump ─────────
    let isSectionTransitioning = false;

    function blockScrollDuringTransition(e) {
        if (isSectionTransitioning) {
            e.preventDefault();
        }
    }

    window.addEventListener('wheel', blockScrollDuringTransition, { passive: false, capture: true });
    window.addEventListener('touchmove', blockScrollDuringTransition, { passive: false, capture: true });

    function jumpToSectionTarget(scrollTarget, scrollOffset) {
        const targetRect = scrollTarget.getBoundingClientRect();
        const targetPos = Math.max(0, Math.round(targetRect.top + window.pageYOffset + scrollOffset));

        isVirtualScrolling = false;
        currentScrollY = targetPos;
        targetScrollY = targetPos;

        window.scrollTo({
            top: targetPos,
            behavior: 'instant'
        });

        if (lenisInstance) {
            lenisInstance.scrollTo(targetPos, {
                immediate: true,
                force: true
            });
        }

        if (window.ScrollTrigger && typeof window.ScrollTrigger.update === 'function') {
            window.ScrollTrigger.update();
        }
        updateActiveNav();
    }

    async function smoothScrollTo(targetSelector) {
        const targetElement = document.querySelector(targetSelector);
        if (!targetElement || isSectionTransitioning) return;

        const spacer = targetElement.parentElement;
        const childSpacer = targetElement.querySelector(':scope > .pin-spacer');
        const isPinned = Boolean(
            (spacer && spacer.classList.contains('pin-spacer')) || childSpacer
        );
        const scrollTarget = (spacer && spacer.classList.contains('pin-spacer')) ? spacer : targetElement;
        const scrollOffset = isPinned ? 0 : -20;

        if (prefersReducedMotion || curtainBlocks.length === 0) {
            jumpToSectionTarget(scrollTarget, scrollOffset);
            return;
        }

        isSectionTransitioning = true;

        try {
            await coverWithCurtain({ durationSec: 0.42, staggerSec: 0.055, randomize: true });
            jumpToSectionTarget(scrollTarget, scrollOffset);
            await wait(45);
            const revealPromise = revealFromCurtain({ durationSec: 0.48, staggerSec: 0.055, randomize: true });
            wait(220).then(() => window.dispatchEvent(new Event('site:section-revealed')));
            await revealPromise;
        } finally {
            isSectionTransitioning = false;
            window.dispatchEvent(new Event('site:section-revealed'));
        }
    }

    // Attach to left-nav desktop links
    sideNavLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            smoothScrollTo(targetId);
        });
    });

    // Attach to mobile drawer links (with auto close)
    drawerLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            closeMobileDrawer();
            setTimeout(() => {
                smoothScrollTo(targetId);
            }, 300);
        });
    });

    // ── 05. Active Section ScrollSpy ────────────────────────────
    function updateActiveNav() {
        const scrollPosition = (window.pageYOffset || currentScrollY) + (window.innerHeight * 0.35);
        let activeSectionId = 'intro';

        sections.forEach(section => {
            // GSAP wraps pinned sections in a .pin-spacer; measure the spacer
            // so the nav stays in sync with the real scroll range.
            const spacer = section.parentElement;
            const isPinned = spacer && spacer.classList.contains('pin-spacer');
            const sectionTop = isPinned ? spacer.offsetTop : section.offsetTop;
            const sectionHeight = isPinned ? spacer.offsetHeight : section.offsetHeight;

            if (scrollPosition >= sectionTop && scrollPosition < (sectionTop + sectionHeight)) {
                activeSectionId = section.getAttribute('id');
            }
        });

        // Activate contact when near the bottom
        const totalHeight = document.documentElement.scrollHeight;
        if ((window.innerHeight + (window.pageYOffset || currentScrollY)) >= (totalHeight - 50)) {
            activeSectionId = 'contact';
        }

        // Sync left-nav desktop links
        sideNavLinks.forEach(link => {
            if (link.dataset.section === activeSectionId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Sync mobile drawer links
        drawerLinks.forEach(link => {
            if (link.dataset.section === activeSectionId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    // Native scroll listener fallback
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    updateActiveNav();

    // ── 06. Audience Persona Switcher (Billy Sweeney Style) ─────
    audienceTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const selectedAudience = tab.getAttribute('data-audience');

            // Update Tab States & ARIA
            audienceTabs.forEach(t => {
                const isActive = (t === tab);
                t.classList.toggle('active', isActive);
                t.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            // Transition Content Panes
            audiencePanes.forEach(pane => {
                const isTarget = (pane.id === `panel-${selectedAudience}`);
                if (isTarget) {
                    pane.removeAttribute('hidden');
                    pane.classList.add('active');
                    pane.setAttribute('aria-hidden', 'false');
                } else {
                    pane.classList.remove('active');
                    pane.setAttribute('aria-hidden', 'true');
                    // Keep in DOM (no hidden attr) so absolute positioning works;
                    // opacity + pointer-events handle the visual hide.
                }
            });
        });
    });

    // Keyboard navigation for audience tabs (Left/Right arrows)
    const audienceSelector = document.querySelector('.audience-selector');
    if (audienceSelector) {
        audienceSelector.addEventListener('keydown', (e) => {
            const tabsArray = Array.from(audienceTabs);
            const currentIndex = tabsArray.indexOf(document.activeElement);

            if (currentIndex === -1) return;

            let nextIndex = null;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                nextIndex = (currentIndex + 1) % tabsArray.length;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                nextIndex = (currentIndex - 1 + tabsArray.length) % tabsArray.length;
            }

            if (nextIndex !== null) {
                e.preventDefault();
                tabsArray[nextIndex].focus();
                tabsArray[nextIndex].click();
            }
        });
    }

    // ── 07. Mobile Navigation Drawer Controls ───────────────────
    function openMobileDrawer() {
        mobileToggle.classList.add('active');
        mobileToggle.setAttribute('aria-expanded', 'true');
        mobileDrawer.classList.add('open');
        mobileDrawer.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeMobileDrawer() {
        mobileToggle.classList.remove('active');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileDrawer.classList.remove('open');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    if (mobileToggle && mobileDrawer) {
        mobileToggle.addEventListener('click', () => {
            const isOpen = mobileDrawer.classList.contains('open');
            if (isOpen) {
                closeMobileDrawer();
            } else {
                openMobileDrawer();
            }
        });

        if (drawerBackdrop) {
            drawerBackdrop.addEventListener('click', closeMobileDrawer);
        }

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
                closeMobileDrawer();
            }
        });
    }

    // ── 08. Audience Headline — Scroll-Driven Word Parallax ─────
    //
    //  Each word in the active audience-pane's h1 drifts left or right
    //  as the user scrolls away from the intro section. The direction is
    //  randomly seeded per word-index so adjacent words diverge gently.
    //  Stagger depth increases toward the end of the word list.
    //  Respects prefers-reduced-motion — no-op when set.
    //
    (function initHeadlineParallax() {
        if (prefersReducedMotion) return;

        const introSection = document.getElementById('intro');
        if (!introSection) return;

        // Deterministic pseudo-random direction per word index
        // Returns 1 (right) or -1 (left) based on a simple hash.
        function wordDirection(idx) {
            // Prime-mix: gives a scattered left/right pattern
            return ((idx * 7 + 3) % 5 < 2) ? -1 : 1;
        }

        // Split an h1's text nodes into inline <span> words,
        // preserving child elements (e.g. <span class="solutions">).
        function splitIntoWordSpans(headline) {
            // Walk child nodes; split text nodes, leave elements intact
            const originalNodes = Array.from(headline.childNodes);
            headline.innerHTML = '';

            let wordIdx = 0;

            originalNodes.forEach(node => {
                if (node.nodeType === Node.TEXT_NODE) {
                    const text = node.textContent;
                    // Split on whitespace boundaries, keeping spaces
                    const parts = text.split(/(\s+)/);
                    parts.forEach(part => {
                        if (/^\s+$/.test(part)) {
                            // Plain whitespace — keep as text
                            headline.appendChild(document.createTextNode(part));
                        } else if (part.length > 0) {
                            const span = document.createElement('span');
                            span.textContent = part;
                            span.classList.add('hl-word');
                            span.dataset.wordIdx = wordIdx;
                            headline.appendChild(span);
                            wordIdx++;
                        }
                    });
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    // Wrap the existing element as a word unit too
                    node.classList.add('hl-word');
                    node.dataset.wordIdx = wordIdx;
                    headline.appendChild(node);
                    wordIdx++;
                }
            });

            return Array.from(headline.querySelectorAll('.hl-word'));
        }

        // Build word-span arrays for all panes, indexed by pane id
        const paneWordMap = new Map();
        document.querySelectorAll('.audience-pane').forEach(pane => {
            const h1 = pane.querySelector('.intro-headline');
            if (!h1) return;
            const words = splitIntoWordSpans(h1);
            paneWordMap.set(pane.id, words);
        });

        // Max X travel (px) a word can drift at the edge of the section.
        // Keep it subtle — heavier words drift more.
        const BASE_DRIFT = 18; // px for the last word in the stagger

        // Compute parallax for all words in the currently active pane
        function applyParallax(scrollY) {
            const activePane = document.querySelector('.audience-pane.active');
            if (!activePane) return;

            const words = paneWordMap.get(activePane.id);
            if (!words || words.length === 0) return;

            // How far has the intro scrolled out of view?
            // progress: 0 = intro fully visible, 1 = intro fully scrolled past
            const rect = introSection.getBoundingClientRect();
            const viewH = window.innerHeight;

            // Drive from the moment the section starts leaving the viewport
            // until it's completely gone above.
            const sectionH = introSection.offsetHeight;
            // raw progress: 0 when section top == viewport top, 1 when section bottom == viewport top
            let progress = -rect.top / (sectionH || viewH);
            progress = Math.max(0, Math.min(1, progress));

            words.forEach((word, i) => {
                const totalWords = words.length;
                // Stagger: words later in the list drift more
                const staggerMult = 0.4 + (i / totalWords) * 0.6;
                const dir = wordDirection(i);
                const drift = progress * BASE_DRIFT * staggerMult * dir;

                word.style.transform = `translateX(${drift.toFixed(2)}px)`;
            });
        }

        // Re-attach parallax after a tab switch (new active pane)
        function resetParallaxOnSwitch() {
            // Reset all word transforms first
            paneWordMap.forEach(words => {
                words.forEach(w => { w.style.transform = ''; });
            });
            // Re-apply for current scroll position
            applyParallax(window.pageYOffset);
        }

        // Hook into Lenis scroll events (when active) plus native scroll & entrance completion
        if (lenisInstance) {
            lenisInstance.on('scroll', (e) => applyParallax(e.scroll));
        }
        window.addEventListener('scroll', () => applyParallax(window.pageYOffset), { passive: true });
        window.addEventListener('site:entrance-complete', () => applyParallax(window.pageYOffset));

        // Initial apply
        applyParallax(window.pageYOffset);

        // Re-apply on tab switch (after the existing switcher logic runs)
        audienceTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Brief delay so the active class has been toggled
                requestAnimationFrame(resetParallaxOnSwitch);
            });
        });
    })();

    // ── 09. Copy Email to Clipboard Feature ─────────────────────
    if (copyEmailBtn && copyToast) {
        copyEmailBtn.addEventListener('click', async () => {
            const emailAddress = 'hello@randolfamaranto.com';
            
            try {
                if (navigator.clipboard && window.isSecureContext) {
                    await navigator.clipboard.writeText(emailAddress);
                } else {
                    // Fallback for older browsers
                    const textArea = document.createElement('textarea');
                    textArea.value = emailAddress;
                    textArea.style.position = 'fixed';
                    textArea.style.opacity = '0';
                    document.body.appendChild(textArea);
                    textArea.focus();
                    textArea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textArea);
                }

                // Show button feedback
                const copyText = copyEmailBtn.querySelector('.copy-text');
                const originalText = copyText ? copyText.textContent : 'copy';
                copyEmailBtn.classList.add('copied');
                if (copyText) copyText.textContent = 'copied!';

                // Trigger toast notification
                copyToast.classList.add('show');

                setTimeout(() => {
                    copyEmailBtn.classList.remove('copied');
                    if (copyText) copyText.textContent = originalText;
                    copyToast.classList.remove('show');
                }, 2200);

            } catch (err) {
                console.error('Failed to copy email:', err);
            }
        });
    }

    // ── 10. Craft — Pinned Project Spotlight ────────────────────
    //
    //  One pinned ScrollTrigger drives three moving parts in sync:
    //   · the project counter (bottom left)
    //   · the vertical image stack (center)
    //   · the project titles (far right)
    //
    (function initCraftSpotlight() {
        const section = document.getElementById('craft');
        if (!section) return;

        const stage = document.getElementById('craftStage');
        const track = document.getElementById('craftTrack');
        const names = document.getElementById('craftNames');
        const currentEl = document.getElementById('craftCurrent');
        const totalEl = document.getElementById('craftTotal');
        const projectLabelEl = document.getElementById('craftProjectLabel');
        const projectMetaEl = document.getElementById('craftProjectMeta');
        if (!stage || !track) return;

        const slides = Array.from(track.querySelectorAll('.craft-slide'));
        const images = slides.map((slide) => slide.querySelector('.craft-slide-media')).filter(Boolean);
        const titles = names ? Array.from(names.querySelectorAll('.craft-name')) : [];
        const total = Math.min(slides.length, images.length);
        if (total === 0) return;

        if (totalEl) totalEl.textContent = String(total).padStart(2, '0');

        const gsapLib = window.gsap;
        const ScrollTriggerLib = window.ScrollTrigger;

        // No motion, or the CDN failed: keep the readable static layout.
        if (prefersReducedMotion || !gsapLib || !ScrollTriggerLib) {
            section.classList.add('is-static');
            return;
        }

        section.classList.add('is-spotlight');
        gsapLib.registerPlugin(ScrollTriggerLib);
        gsapLib.ticker.lagSmoothing(0);

        const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
        const pad = (value) => String(value).padStart(2, '0');

        let stageHeight = 0;
        let centerLine = 0;
        let startY = 0;
        let endY = 0;
        let namesTravel = 0;
        let imageCenters = [];
        let activeIndex = 0;

        function measure() {
            stageHeight = stage.clientHeight || window.innerHeight;
            centerLine = stageHeight * 0.47;

            // Measure with the track reset so its current transform cannot skew it.
            const previousTransform = track.style.transform;
            track.style.transform = 'translate3d(-50%, 0px, 0px)';
            const trackRect = track.getBoundingClientRect();
            imageCenters = images.map((image) => {
                const rect = image.getBoundingClientRect();
                return (rect.top - trackRect.top) + rect.height / 2;
            });
            track.style.transform = previousTransform;

            startY = centerLine - (imageCenters[0] || 0);
            endY = centerLine - (imageCenters[imageCenters.length - 1] || 0);

            if (names && titles.length) {
                const namesHeight = names.offsetHeight;
                const namesBottom = parseFloat(window.getComputedStyle(names).bottom) || 0;
                const topInset = Math.max(48, stageHeight * 0.09);
                namesTravel = Math.max(0, stageHeight - namesHeight - namesBottom - topInset);
            }
        }

        function render(progress) {
            const p = clamp(progress, 0, 1);
            const y = startY + (endY - startY) * p;
            track.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0)`;

            // Whichever project image is nearest the center line owns the state.
            let nearest = activeIndex;
            let nearestDistance = Infinity;
            for (let i = 0; i < total; i++) {
                const imageCenter = y + imageCenters[i];
                const distance = Math.abs(imageCenter - centerLine);
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearest = i;
                }
            }

            if (nearest !== activeIndex) {
                activeIndex = nearest;
                slides.forEach((slide, i) => slide.classList.toggle('is-active', i === nearest));
                titles.forEach((title, i) => title.classList.toggle('is-active', i === nearest));
                const activeSlide = slides[nearest];
                if (projectLabelEl) projectLabelEl.textContent = activeSlide.dataset.label || '';
                if (projectMetaEl) projectMetaEl.textContent = activeSlide.dataset.meta || '';
            }
            if (currentEl) currentEl.textContent = pad(activeIndex + 1);

            // Each right-side title climbs through its own slice of the timeline.
            if (titles.length) {
                const slice = 1 / total;
                for (let i = 0; i < titles.length; i++) {
                    const local = clamp((p - i * slice) / slice, 0, 1);
                    titles[i].style.transform = `translate3d(0, ${(-local * namesTravel).toFixed(2)}px, 0)`;
                }
            }
        }

        measure();
        if (projectLabelEl) projectLabelEl.textContent = slides[0].dataset.label || '';
        if (projectMetaEl) projectMetaEl.textContent = slides[0].dataset.meta || '';
        render(0);

        const trigger = ScrollTriggerLib.create({
            trigger: stage,
            start: 'top top',
            end: () => '+=' + Math.round(window.innerHeight * Math.max(2.5, total * 0.85)),
            pin: true,
            pinSpacing: true,
            scrub: 0.8,
            anticipatePin: 0,
            fastScrollEnd: false,
            preventOverlaps: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => { render(self.progress); },
            onRefresh: (self) => {
                measure();
                render(self.progress);
            }
        });

        // Keep ScrollTrigger locked to Lenis (single RAF owner).
        if (lenisInstance && typeof lenisInstance.on === 'function') {
            lenisInstance.on('scroll', ScrollTriggerLib.update);
        }

        window.addEventListener('site:loader-complete', () => ScrollTriggerLib.refresh());
        window.addEventListener('load', () => ScrollTriggerLib.refresh());
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => ScrollTriggerLib.refresh());
        }

        requestAnimationFrame(() => {
            measure();
            render(trigger ? trigger.progress : 0);
            ScrollTriggerLib.refresh();
        });

        // Keep a reference for debugging without affecting the page.
        section._craftTrigger = trigger;
    })();

    // ── 10b. Craft — Data Pipelines Text & Arrow Pop-Up ─────────
    (function initCraftPipelinesReveal() {
        const section = document.getElementById('craft');
        const container = document.getElementById('craftPipelines');
        if (!section || !container) return;

        const headline = container.querySelector('.craft-pipelines-headline');
        const arrow = container.querySelector('.craft-pipelines-arrow');
        const label = container.querySelector('.craft-pipelines-cta-label');
        if (!headline || !arrow) return;

        if (prefersReducedMotion) return;

        section.classList.add('has-pipelines-reveal');

        let revealed = false;
        let pendingReveal = false;

        function lockRevealedElement(el, ctrlOrAnim) {
            if (!el) return;
            el.style.opacity = '1';
            el.style.transform = 'none';
            if (!ctrlOrAnim) return;
            try {
                if (typeof ctrlOrAnim.cancel === 'function') ctrlOrAnim.cancel();
                else if (typeof ctrlOrAnim.stop === 'function') ctrlOrAnim.stop();
            } catch (_) {}
        }

        function animateArrowPop() {
            const promises = [];

            if (hasMotion) {
                const arrowCtrl = window.Motion.animate(
                    arrow,
                    {
                        opacity: [0, 1, 1, 1],
                        y: [24, -4, 1, 0],
                        scale: [0.35, 1.14, 0.96, 1]
                    },
                    {
                        duration: 0.62,
                        times: [0, 0.58, 0.82, 1],
                        ease: 'easeOut'
                    }
                );
                promises.push(
                    arrowCtrl.finished.finally(() => {
                        lockRevealedElement(arrow, arrowCtrl);
                    })
                );
            } else {
                const anim = arrow.animate(
                    [
                        { opacity: 0, transform: 'translate3d(0, 24px, 0) scale(0.35)', offset: 0 },
                        { opacity: 1, transform: 'translate3d(0, -4px, 0) scale(1.14)', offset: 0.58 },
                        { opacity: 1, transform: 'translate3d(0, 1px, 0) scale(0.96)', offset: 0.82 },
                        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 1 }
                    ],
                    {
                        duration: 620,
                        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                        fill: 'forwards'
                    }
                );
                promises.push(
                    anim.finished.then(() => {
                        lockRevealedElement(arrow, anim);
                    }).catch(() => {
                        lockRevealedElement(arrow, anim);
                    })
                );
            }

            if (label) {
                if (hasMotion) {
                    const labelCtrl = window.Motion.animate(
                        label,
                        { opacity: [0, 1], x: [-10, 0] },
                        { duration: 0.45, delay: 0.14, ease: INTRO_EASE }
                    );
                    promises.push(
                        labelCtrl.finished.finally(() => {
                            lockRevealedElement(label, labelCtrl);
                        })
                    );
                } else {
                    const labelAnim = label.animate(
                        [
                            { opacity: 0, transform: 'translate3d(-10px, 0, 0)' },
                            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
                        ],
                        {
                            duration: 450,
                            delay: 140,
                            easing: INTRO_CSS_EASE,
                            fill: 'forwards'
                        }
                    );
                    promises.push(
                        labelAnim.finished.then(() => {
                            lockRevealedElement(label, labelAnim);
                        }).catch(() => {
                            lockRevealedElement(label, labelAnim);
                        })
                    );
                }
            }

            return Promise.all(promises);
        }

        function triggerPipelinesReveal() {
            if (revealed) return;
            revealed = true;

            const headlineDone = hasMotion
                ? (() => {
                    const ctrl = window.Motion.animate(
                        headline,
                        { opacity: [0, 1], y: [28, 0] },
                        { duration: 0.72, ease: INTRO_EASE }
                    );
                    return ctrl.finished.finally(() => {
                        lockRevealedElement(headline, ctrl);
                    });
                })()
                : (() => {
                    const anim = headline.animate(
                        [
                            { opacity: 0, transform: 'translate3d(0, 28px, 0)' },
                            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
                        ],
                        {
                            duration: 720,
                            easing: INTRO_CSS_EASE,
                            fill: 'forwards'
                        }
                    );
                    return anim.finished.then(() => {
                        lockRevealedElement(headline, anim);
                    }).catch(() => {
                        lockRevealedElement(headline, anim);
                    });
                })();

            const arrowDone = wait(240).then(() => animateArrowPop());

            Promise.all([headlineDone, arrowDone]).finally(() => {
                section.classList.add('is-pipelines-revealed');
                [headline, arrow, label].forEach((el) => {
                    if (!el) return;
                    el.style.opacity = '';
                    el.style.transform = '';
                });
            });
        }

        const passionBlock = document.getElementById('craftPassion');
        const passionHeadline = passionBlock ? passionBlock.querySelector('.craft-passion-headline') : null;
        let passionWords = [];
        let passionRevealed = false;
        let pendingPassion = false;

        function splitPassionHeadline(el) {
            if (!el || el.dataset.splitReady === 'true') {
                return el ? Array.from(el.querySelectorAll('.passion-word')) : [];
            }

            const rawText = (el.textContent || '').replace(/\s+/g, ' ').trim();
            el.setAttribute('aria-label', rawText);
            el.textContent = '';

            const words = rawText.split(' ').filter(Boolean);
            const spans = [];
            const frag = document.createDocumentFragment();

            words.forEach((word, index) => {
                const mask = document.createElement('span');
                mask.className = 'passion-word-mask';
                mask.setAttribute('aria-hidden', 'true');

                const span = document.createElement('span');
                span.className = 'passion-word';
                span.textContent = word;
                span.style.opacity = '0';
                span.style.transform = 'translate3d(0, 115%, 0)';

                mask.appendChild(span);
                frag.appendChild(mask);
                spans.push(span);

                if (index < words.length - 1) {
                    frag.appendChild(document.createTextNode(' '));
                }
            });

            el.appendChild(frag);
            el.dataset.splitReady = 'true';
            return spans;
        }

        if (passionHeadline) {
            passionWords = splitPassionHeadline(passionHeadline);
            section.classList.add('has-passion-reveal');
        }

        function triggerPassionReveal() {
            if (passionRevealed || !passionHeadline) return;
            passionRevealed = true;

            if (passionWords.length === 0) {
                section.classList.add('is-passion-revealed');
                return;
            }

            const animDone = (hasMotion && typeof window.Motion.stagger === 'function')
                ? (() => {
                    const ctrl = window.Motion.animate(
                        passionWords,
                        { opacity: [0, 1], y: ['115%', '0%'] },
                        {
                            duration: 0.65,
                            delay: window.Motion.stagger(0.055),
                            ease: INTRO_EASE
                        }
                    );
                    return ctrl.finished.finally(() => {
                        passionWords.forEach((w) => {
                            w.style.opacity = '1';
                            w.style.transform = 'none';
                        });
                        try {
                            if (typeof ctrl.cancel === 'function') ctrl.cancel();
                            else if (typeof ctrl.stop === 'function') ctrl.stop();
                        } catch (_) {}
                    });
                })()
                : Promise.all(
                    passionWords.map((word, index) => {
                        const anim = word.animate(
                            [
                                { opacity: 0, transform: 'translate3d(0, 115%, 0)' },
                                { opacity: 1, transform: 'translate3d(0, 0, 0)' }
                            ],
                            {
                                duration: 650,
                                delay: index * 55,
                                easing: INTRO_CSS_EASE,
                                fill: 'forwards'
                            }
                        );
                        return anim.finished.then(() => {
                            word.style.opacity = '1';
                            word.style.transform = 'none';
                            anim.cancel();
                        }).catch(() => {});
                    })
                );

            animDone.finally(() => {
                section.classList.add('is-passion-revealed');
            });
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    observer.unobserve(entry.target);

                    if (entry.target === container) {
                        if (isSectionTransitioning) {
                            pendingReveal = true;
                        } else {
                            triggerPipelinesReveal();
                        }
                    } else if (entry.target === passionBlock) {
                        if (isSectionTransitioning) {
                            pendingPassion = true;
                        } else {
                            triggerPassionReveal();
                        }
                    }
                });
            },
            { threshold: 0.25 }
        );

        function startObserving() {
            observer.observe(container);
            if (passionBlock && passionHeadline) {
                observer.observe(passionBlock);
            }
        }

        window.addEventListener('site:section-revealed', () => {
            if (pendingReveal) {
                pendingReveal = false;
                triggerPipelinesReveal();
            }
            if (pendingPassion) {
                pendingPassion = false;
                triggerPassionReveal();
            }
        });

        if (document.documentElement.classList.contains('is-loading')) {
            window.addEventListener('site:loader-complete', startObserving, { once: true });
        } else {
            startObserving();
        }
    })();

    // ── 11. Values — Pixel Disintegration & Split-Text Reveal ───
    //
    //  When each value enters the viewport:
    //   · Value-name (.value-hero) rasterizes onto a crisp pixel canvas,
    //     disintegrates outward, then staggers each pixel back into place
    //     letter-by-letter before handing off to the crisp DOM heading.
    //   · Value-description (.value-detail) splits into masked words and
    //     cascades up line-by-line via WAAPI / Motion.
    //
    (function initValuesReveal() {
        const section = document.getElementById('values');
        if (!section) return;

        const items = Array.from(section.querySelectorAll('.value-item'));
        if (items.length === 0) return;

        if (prefersReducedMotion) return;

        section.classList.add('has-values-reveal');

        const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
        const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

        function splitDetailIntoWords(detailEl) {
            if (detailEl.dataset.splitReady === 'true') {
                return Array.from(detailEl.querySelectorAll('.split-word'));
            }

            const rawText = (detailEl.textContent || '').replace(/\s+/g, ' ').trim();
            detailEl.setAttribute('aria-label', rawText);
            detailEl.textContent = '';

            const words = rawText.split(' ').filter(Boolean);
            const wordSpans = [];
            const frag = document.createDocumentFragment();

            words.forEach((word, index) => {
                const mask = document.createElement('span');
                mask.className = 'split-word-mask';
                mask.setAttribute('aria-hidden', 'true');

                const span = document.createElement('span');
                span.className = 'split-word';
                span.textContent = word;
                span.style.opacity = '0';
                span.style.transform = 'translate3d(0, 115%, 0)';

                mask.appendChild(span);
                frag.appendChild(mask);
                wordSpans.push(span);

                if (index < words.length - 1) {
                    frag.appendChild(document.createTextNode(' '));
                }
            });

            detailEl.appendChild(frag);
            detailEl.dataset.splitReady = 'true';
            return wordSpans;
        }

        function animateSplitDetail(item, detailEl) {
            const wordSpans = splitDetailIntoWords(detailEl);
            item.classList.add('is-detail-revealed');
            if (wordSpans.length === 0) return;

            // Group words by rendered line using mask offsetTop for a clean line-by-line wave
            let lineIndex = -1;
            let lastTop = -Infinity;
            let wordInLine = 0;

            const delays = wordSpans.map((span) => {
                const top = span.parentElement.offsetTop;
                if (Math.abs(top - lastTop) > 4) {
                    lineIndex += 1;
                    lastTop = top;
                    wordInLine = 0;
                } else {
                    wordInLine += 1;
                }
                return lineIndex * 75 + wordInLine * 16;
            });

            if (hasMotion) {
                wordSpans.forEach((span, idx) => {
                    window.Motion.animate(
                        span,
                        { opacity: [0, 1], y: ['115%', '0%'] },
                        {
                            duration: 0.62,
                            delay: delays[idx] / 1000,
                            ease: INTRO_EASE
                        }
                    ).finished.then(() => {
                        span.style.opacity = '1';
                        span.style.transform = 'none';
                    }).catch(() => {});
                });
                return;
            }

            wordSpans.forEach((span, idx) => {
                const anim = span.animate(
                    [
                        { opacity: 0, transform: 'translate3d(0, 115%, 0)' },
                        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
                    ],
                    {
                        duration: 620,
                        delay: delays[idx],
                        easing: INTRO_CSS_EASE,
                        fill: 'forwards'
                    }
                );
                anim.finished.then(() => {
                    span.style.opacity = '1';
                    span.style.transform = 'none';
                    anim.cancel();
                }).catch(() => {});
            });
        }

        function sampleHeroPixels(heroEl, padX, padY) {
            const heroRect = heroEl.getBoundingClientRect();
            const heroW = Math.ceil(heroRect.width);
            const heroH = Math.ceil(heroRect.height);
            if (heroW <= 0 || heroH <= 0) return null;

            const offW = heroW + padX * 2;
            const offH = heroH + padY * 2;
            const offCanvas = document.createElement('canvas');
            offCanvas.width = offW;
            offCanvas.height = offH;
            const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
            if (!offCtx) return null;

            const cs = window.getComputedStyle(heroEl);
            offCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            offCtx.fillStyle = '#ffffff';
            offCtx.textBaseline = 'alphabetic';
            offCtx.textAlign = 'left';

            const sampleMetrics = offCtx.measureText('Hg');
            const fontSizePx = parseFloat(cs.fontSize) || 48;
            const ascent = sampleMetrics.fontBoundingBoxAscent || fontSizePx * 0.8;
            const descent = sampleMetrics.fontBoundingBoxDescent || fontSizePx * 0.2;

            const textNode = heroEl.firstChild;
            const charBoxes = [];

            if (textNode && textNode.nodeType === Node.TEXT_NODE) {
                const text = textNode.textContent || '';
                const range = document.createRange();
                let nonSpaceIdx = 0;

                for (let i = 0; i < text.length; i++) {
                    const ch = text[i];
                    if (/\s/.test(ch)) continue;

                    range.setStart(textNode, i);
                    range.setEnd(textNode, i + 1);
                    const charRect = range.getBoundingClientRect();
                    if (charRect.width <= 0 || charRect.height <= 0) continue;

                    const cx = padX + (charRect.left - heroRect.left);
                    const leading = (charRect.height - (ascent + descent)) / 2;
                    const cy = padY + (charRect.top - heroRect.top) + leading + ascent;

                    offCtx.fillText(ch.toUpperCase(), cx, cy);
                    charBoxes.push({
                        left: cx - 2,
                        right: cx + charRect.width + 2,
                        top: padY + (charRect.top - heroRect.top) - 2,
                        bottom: padY + (charRect.bottom - heroRect.top) + 2,
                        centerX: cx + charRect.width * 0.5,
                        centerY: padY + (charRect.top - heroRect.top) + charRect.height * 0.5,
                        index: nonSpaceIdx++
                    });
                }
                range.detach();
            } else {
                offCtx.fillText(heroEl.textContent || '', padX, padY + ascent);
            }

            const totalChars = Math.max(1, charBoxes.length);
            const imgData = offCtx.getImageData(0, 0, offW, offH).data;
            const step = heroW < 440 ? 3 : 4;
            const drawSize = heroW < 440 ? 2.1 : 2.85;
            const pixels = [];

            for (let y = 0; y < offH; y += step) {
                for (let x = 0; x < offW; x += step) {
                    const alpha = imgData[(y * offW + x) * 4 + 3];
                    if (alpha < 90) continue;

                    let charIdx = 0;
                    if (charBoxes.length > 0) {
                        let matched = false;
                        for (let c = 0; c < charBoxes.length; c++) {
                            const box = charBoxes[c];
                            if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
                                charIdx = box.index;
                                matched = true;
                                break;
                            }
                        }
                        if (!matched) {
                            let bestDist = Infinity;
                            for (let c = 0; c < charBoxes.length; c++) {
                                const box = charBoxes[c];
                                const dx = x - box.centerX;
                                const dy = y - box.centerY;
                                const d = dx * dx + dy * dy;
                                if (d < bestDist) {
                                    bestDist = d;
                                    charIdx = box.index;
                                }
                            }
                        }
                    }

                    const charNorm = totalChars > 1 ? charIdx / (totalChars - 1) : 0;

                    pixels.push({
                        tx: x,
                        ty: y,
                        litStart: 0.08 + charNorm * 0.36 + Math.random() * 0.24,
                        litDur: 0.14
                    });
                }
            }

            return { pixels, offW, offH, drawSize };
        }

        function animateHeroPixels(item, heroEl) {
            const padX = 4;
            const padY = 4;
            const sampled = sampleHeroPixels(heroEl, padX, padY);
            if (!sampled || sampled.pixels.length === 0) {
                item.classList.add('is-hero-settled');
                return;
            }

            const { pixels, offW, offH, drawSize } = sampled;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            const canvas = document.createElement('canvas');
            canvas.className = 'value-pixel-canvas';
            canvas.width = Math.round(offW * dpr);
            canvas.height = Math.round(offH * dpr);
            canvas.style.width = `${offW}px`;
            canvas.style.height = `${offH}px`;
            canvas.style.left = `${heroEl.offsetLeft - padX}px`;
            canvas.style.top = `${heroEl.offsetTop - padY}px`;
            canvas.setAttribute('aria-hidden', 'true');

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                item.classList.add('is-hero-settled');
                return;
            }

            ctx.scale(dpr, dpr);
            item.appendChild(canvas);

            const totalDuration = 1350;
            let startTime = null;
            let settledDom = false;

            function frame(now) {
                if (startTime === null) startTime = now;
                const t = clamp((now - startTime) / totalDuration, 0, 1);

                ctx.clearRect(0, 0, offW, offH);

                for (let i = 0; i < pixels.length; i++) {
                    const p = pixels[i];
                    const u = easeOutCubic(clamp((t - p.litStart) / p.litDur, 0, 1));

                    if (u <= 0) {
                        // Dim unlit pixel grid
                        ctx.globalAlpha = 0.85;
                        ctx.fillStyle = '#d4d2cc';
                    } else if (u < 0.45) {
                        // Olive-green ignition spark as each pixel lights up
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = '#556b2f';
                    } else {
                        // Lit pure black pixel
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = '#000000';
                    }

                    ctx.fillRect(p.tx, p.ty, drawSize, drawSize);
                }

                if (t >= 0.84 && !settledDom) {
                    settledDom = true;
                    item.classList.add('is-hero-settled');
                }

                if (t >= 0.84) {
                    canvas.style.opacity = String(1 - clamp((t - 0.84) / 0.16, 0, 1));
                }

                if (t < 1) {
                    requestAnimationFrame(frame);
                } else {
                    ctx.globalAlpha = 1;
                    canvas.remove();
                }
            }

            requestAnimationFrame(frame);
        }

        function triggerItem(item) {
            if (item.dataset.revealed === 'true') return;
            item.dataset.revealed = 'true';

            const heroEl = item.querySelector('.value-hero');
            const detailEl = item.querySelector('.value-detail');

            if (heroEl) {
                animateHeroPixels(item, heroEl);
            } else {
                item.classList.add('is-hero-settled');
            }

            if (detailEl) {
                setTimeout(() => {
                    animateSplitDetail(item, detailEl);
                }, 680);
            }
        }

        const pendingItems = new Set();

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const item = entry.target;
                    observer.unobserve(item);

                    if (isSectionTransitioning) {
                        pendingItems.add(item);
                    } else {
                        triggerItem(item);
                    }
                });
            },
            { threshold: 0.25 }
        );

        function startObserving() {
            items.forEach((item) => {
                const detailEl = item.querySelector('.value-detail');
                if (detailEl) splitDetailIntoWords(detailEl);
                observer.observe(item);
            });
        }

        window.addEventListener('site:section-revealed', () => {
            if (pendingItems.size === 0) return;
            const queued = Array.from(pendingItems);
            pendingItems.clear();
            queued.forEach((item) => triggerItem(item));
        });

        const initWhenFontsReady = () => {
            if (document.fonts && document.fonts.ready) {
                Promise.race([document.fonts.ready, wait(400)]).then(startObserving);
            } else {
                startObserving();
            }
        };

        if (document.documentElement.classList.contains('is-loading')) {
            window.addEventListener('site:loader-complete', initWhenFontsReady, { once: true });
        } else {
            initWhenFontsReady();
        }
    })();

    // ── 11. Contact — center icon & repelling contact stream ────
    //
    //  All 5 contact rows are visible in pure black SF Pro Display,
    //  ordered in a diamond with the longest line in the middle.
    //  As the section scrolls, rows pass the centered black icon,
    //  parting around it and swapping the icon cleanly.
    //
    (function initContactStream() {
        const section = document.getElementById('contact');
        const pin = document.getElementById('contactPin');
        const stage = document.getElementById('contactStage');
        const track = document.getElementById('contactTrack');
        const orb = document.getElementById('contactOrb');
        const icon = document.getElementById('contactOrbIcon');
        if (!section || !pin || !stage || !track || !orb || !icon) return;

        const baseRows = Array.from(track.querySelectorAll('.contact-row'));
        const baseCount = baseRows.length;
        if (!baseCount) return;

        const entryByKey = new Map();
        baseRows.forEach((row) => {
            entryByKey.set(row.dataset.key, {
                key: row.dataset.key,
                icon: row.dataset.icon || ''
            });
        });

        // ── Live PHT clock ──────────────────────────────────────
        let timeFormatter = null;
        try {
            timeFormatter = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Asia/Manila',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
        } catch (err) {
            timeFormatter = null;
        }

        function paintClock() {
            const value = timeFormatter
                ? timeFormatter.format(new Date())
                : new Date().toLocaleTimeString('en-GB', { hour12: false });
            section.querySelectorAll('.js-contact-time').forEach((el) => {
                if (el.textContent !== value) el.textContent = value;
            });
        }

        paintClock();
        window.setInterval(paintClock, 1000);

        // Preload hub icons.
        entryByKey.forEach((entry) => {
            if (!entry.icon) return;
            const preload = new Image();
            preload.src = entry.icon;
        });

        // ── Icon swap ───────────────────────────────────────────
        let swapTimer = 0;
        let activeKey = null;

        function setIcon(src) {
            if (!src || icon.getAttribute('src') === src) return;
            orb.classList.add('is-swapping');
            window.clearTimeout(swapTimer);
            swapTimer = window.setTimeout(() => {
                icon.src = src;
                window.requestAnimationFrame(() => orb.classList.remove('is-swapping'));
            }, 110);
        }

        function setRow(row) {
            if (!row) return;
            const key = row.dataset.key;
            if (key === activeKey) return;
            activeKey = key;
            const entry = entryByKey.get(key);
            if (entry) setIcon(entry.icon);
        }

        track.addEventListener('pointerover', (event) => {
            const row = event.target.closest('.contact-row');
            if (row) setRow(row);
        });

        track.addEventListener('pointerleave', () => {
            setRow(activeRow || baseRows[0]);
        });

        track.addEventListener('focusin', (event) => {
            const row = event.target.closest('.contact-row');
            if (row) setRow(row);
        });

        track.addEventListener('focusout', (event) => {
            if (event.relatedTarget && track.contains(event.relatedTarget)) return;
            setRow(activeRow || baseRows[0]);
        });

        // ── Stream choreography ─────────────────────────────────
        const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
        const canStream = () => window.innerWidth >= 700 && !prefersReducedMotion;

        let streaming = false;
        let rowHeight = 0;
        let activeRow = null;
        let currentProgress = 0;
        let targetProgress = 0;
        let animRaf = 0;
        let animRunning = false;
        let resizeTimer = 0;

        function measureStream() {
            if (!baseRows.length) return;
            rowHeight = baseRows[0].getBoundingClientRect().height || 1;
        }

        function computeProgress() {
            const scrollable = Math.max(1, pin.offsetHeight - stage.clientHeight);
            return clamp(-pin.getBoundingClientRect().top / scrollable, 0, 1);
        }

        function applyContact(p) {
            if (!streaming) return;

            const stageHeight = stage.clientHeight || window.innerHeight || 1;
            const centerRow0Y = stageHeight / 2 - rowHeight / 2;
            const centerLastRowY = centerRow0Y - (baseCount - 1) * rowHeight;
            const translateY = centerRow0Y + (centerLastRowY - centerRow0Y) * p;
            track.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;

            const center = stageHeight / 2;
            const maxFocusDistance = rowHeight * 1.9;
            let nearestRow = null;
            let nearestDistance = Infinity;

            for (let i = 0; i < baseRows.length; i++) {
                const row = baseRows[i];
                const distance = Math.abs(translateY + i * rowHeight + rowHeight / 2 - center);
                let focus = 1 - (distance / maxFocusDistance);
                focus = focus > 0 ? focus : 0;
                focus = focus * focus * (3 - 2 * focus);
                row.style.setProperty('--focus', focus.toFixed(3));

                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestRow = row;
                }
            }

            if (nearestRow && nearestRow !== activeRow) {
                if (activeRow) activeRow.classList.remove('is-active');
                activeRow = nearestRow;
                activeRow.classList.add('is-active');
            }
            setRow(activeRow || baseRows[0]);
        }

        function tick() {
            const delta = targetProgress - currentProgress;
            currentProgress += delta * 0.26;
            if (Math.abs(delta) < 0.0005) currentProgress = targetProgress;

            applyContact(currentProgress);

            if (Math.abs(targetProgress - currentProgress) > 0.0005) {
                animRaf = window.requestAnimationFrame(tick);
            } else {
                animRunning = false;
                animRaf = 0;
            }
        }

        function queueUpdate() {
            if (!streaming) return;
            targetProgress = computeProgress();
            if (animRunning) return;
            animRunning = true;
            animRaf = window.requestAnimationFrame(tick);
        }

        function setStreaming(enabled) {
            streaming = enabled;
            section.classList.toggle('is-contact-stream', enabled);

            if (!enabled) {
                track.style.transform = '';
                baseRows.forEach((row) => {
                    row.style.removeProperty('--focus');
                    row.classList.remove('is-active');
                });
                activeRow = null;
                activeKey = null;
                setIcon(baseRows[0].dataset.icon);
                return;
            }

            measureStream();
            currentProgress = computeProgress();
            targetProgress = currentProgress;
            applyContact(currentProgress);
        }

        function handleResize() {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
                setStreaming(canStream());
            }, 140);
        }

        // ── Reduced motion: static list, visible hub ────────────
        if (prefersReducedMotion) {
            setIcon(baseRows[0].dataset.icon);
            return;
        }

        setStreaming(canStream());

        window.addEventListener('scroll', queueUpdate, { passive: true });
        window.addEventListener('resize', handleResize);
        if (lenisInstance) lenisInstance.on('scroll', queueUpdate);

        window.addEventListener('site:loader-complete', () => {
            if (streaming) {
                measureStream();
                queueUpdate();
            }
        }, { once: true });

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                if (streaming) {
                    measureStream();
                    currentProgress = computeProgress();
                    targetProgress = currentProgress;
                    applyContact(currentProgress);
                }
            });
        }
    })();

    // ── 12. Direct return to craft (from project/pipelines pages) ─
    //
    //  The intro loader was skipped above. Reveal the page already
    //  positioned where the user left craft, so "back to craft" behaves
    //  like returning to the same spot rather than restarting the page.
    if (isCraftReturnNavigation) {
        const preloader = document.getElementById('preloader');
        const craftSection = document.getElementById('craft');
        const craftTrigger = craftSection ? craftSection._craftTrigger : null;
        const savedCraftPosition = readSavedCraftPosition();

        // Make the document scrollable again before measuring / scrolling.
        document.documentElement.classList.remove('is-loading', 'intro-pending', 'intro-animating');
        document.body.style.paddingRight = '';

        if (lenisInstance && typeof lenisInstance.resize === 'function') {
            lenisInstance.resize();
        }

        if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
            window.ScrollTrigger.refresh();
        }

        // Prefer the saved pinned-stage progress (robust across viewport
        // changes); fall back to the saved raw scroll for the callouts above.
        // If there is nothing saved, land at the start of the photo stage.
        let targetPos = NaN;
        if (savedCraftPosition) {
            const savedProgress = Number(savedCraftPosition.progress);
            const canUseProgress = Boolean(
                craftTrigger &&
                Number.isFinite(craftTrigger.start) &&
                Number.isFinite(craftTrigger.end) &&
                Number.isFinite(savedProgress) &&
                savedProgress > 0.0001
            );

            if (canUseProgress) {
                const progress = Math.max(0, Math.min(1, savedProgress));
                targetPos = craftTrigger.start + (craftTrigger.end - craftTrigger.start) * progress;
            } else {
                targetPos = savedCraftPosition.scrollY;
            }
        }

        if (!Number.isFinite(targetPos)) {
            if (craftTrigger && Number.isFinite(craftTrigger.start)) {
                targetPos = craftTrigger.start;
            } else {
                const stage = document.getElementById('craftStage');
                if (stage) {
                    targetPos = stage.getBoundingClientRect().top + (window.pageYOffset || 0);
                }
            }
        }

        const maxScroll = Math.max(
            0,
            (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight
        );
        targetPos = Math.max(0, Math.min(Math.round(targetPos || 0), maxScroll));

        isVirtualScrolling = false;
        currentScrollY = targetPos;
        targetScrollY = targetPos;

        window.scrollTo({ top: targetPos, left: 0, behavior: 'instant' });
        if (lenisInstance) {
            lenisInstance.scrollTo(targetPos, { immediate: true, force: true });
        }
        if (window.ScrollTrigger && typeof window.ScrollTrigger.update === 'function') {
            window.ScrollTrigger.update();
        }

        // Drop the preloader without animating it. The section-jump curtain
        // stays intact so navbar transitions continue to animate normally.
        if (preloader) preloader.remove();

        clearSavedCraftPosition();

        updateActiveNav();
        window.dispatchEvent(new Event('site:loader-complete'));
    }

});
