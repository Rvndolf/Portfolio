/* ============================================================
   BILLY SWEENEY INSPIRED PORTFOLIO — INTERACTION & SMOOTH SCROLL ENGINE
   Buttery-smooth momentum scrolling (no element-level shifting)
   ============================================================ */

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

function resetScrollToIntro() {
    const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (navEntry && navEntry.type === 'reload' && window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

resetScrollToIntro();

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

    // ── 03. Initial Loading Flash & Block Reveal Transition ─────
    // Sequence on initial open:
    //  1. Black screen + white text: "Randolf Amaranto" flashes in, then "—" (em dash).
    //  2. Dark greenish 2x5 blocks wipe in (top & bottom toward center, left to right).
    //  3. Preloader is dismissed behind the blocks, then blocks split open to reveal index.html.
    (function initPageLoader() {
        const preloader = document.getElementById('preloader');
        const pageTransition = document.getElementById('pageTransition');
        const nameEl = preloader ? preloader.querySelector('.preloader-name') : null;
        const dashEl = preloader ? preloader.querySelector('.preloader-dash') : null;
        const row1Blocks = pageTransition ? Array.from(pageTransition.querySelectorAll('.row-1 .block')) : [];
        const row2Blocks = pageTransition ? Array.from(pageTransition.querySelectorAll('.row-2 .block')) : [];
        const allBlocks = [...row1Blocks, ...row2Blocks];

        if (!preloader || !pageTransition || !nameEl || !dashEl || allBlocks.length === 0) {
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

        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        const hasMotion = typeof window.Motion !== 'undefined' && typeof window.Motion.animate === 'function';
        const CURTAIN_EASE = [0.76, 0, 0.24, 1];
        const CURTAIN_CSS_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
        const INTRO_EASE = [0.16, 1, 0.3, 1];
        const INTRO_CSS_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
        const SLOT_EASE = [0.16, 1.04, 0.3, 1];
        const SLOT_CSS_EASE = 'cubic-bezier(0.16, 1.04, 0.3, 1)';

        if (!prefersReducedMotion) {
            document.documentElement.classList.add('intro-pending');
        }

        function finishLoader() {
            allBlocks.forEach((b) => { b.style.visibility = 'hidden'; });
            preloader.remove();
            pageTransition.remove();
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

        function animateRowBlocks(blocks, fromScaleY, toScaleY, durationSec, staggerSec) {
            if (hasMotion && typeof window.Motion.stagger === 'function') {
                return window.Motion.animate(
                    blocks,
                    { scaleY: [fromScaleY, toScaleY] },
                    {
                        duration: durationSec,
                        delay: window.Motion.stagger(staggerSec),
                        ease: CURTAIN_EASE
                    }
                ).finished;
            }
            return Promise.all(
                blocks.map((block, index) =>
                    block.animate(
                        [
                            { transform: `scaleY(${fromScaleY})` },
                            { transform: `scaleY(${toScaleY})` }
                        ],
                        {
                            duration: durationSec * 1000,
                            delay: index * staggerSec * 1000,
                            easing: CURTAIN_CSS_EASE,
                            fill: 'forwards'
                        }
                    ).finished
                )
            );
        }

        function animateTransition() {
            allBlocks.forEach((block) => {
                block.style.visibility = 'visible';
                block.style.transform = 'scaleY(0)';
            });
            return Promise.all([
                animateRowBlocks(row1Blocks, 0, 1, 0.72, 0.075),
                animateRowBlocks(row2Blocks, 0, 1, 0.72, 0.075)
            ]).then(() => {
                allBlocks.forEach((block) => {
                    block.style.transform = 'scaleY(1)';
                });
            });
        }

        const REVEAL_DURATION_SEC = 0.9;
        const REVEAL_STAGGER_SEC = 0.09;

        function revealTransition() {
            allBlocks.forEach((block) => {
                block.style.visibility = 'visible';
                block.style.transform = 'scaleY(1)';
            });
            return Promise.all([
                animateRowBlocks(row1Blocks, 1, 0, REVEAL_DURATION_SEC, REVEAL_STAGGER_SEC),
                animateRowBlocks(row2Blocks, 1, 0, REVEAL_DURATION_SEC, REVEAL_STAGGER_SEC)
            ]).then(() => {
                allBlocks.forEach((block) => {
                    block.style.transform = 'scaleY(0)';
                    block.style.visibility = 'hidden';
                });
            });
        }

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

                // 3. Dark greenish blocks sweep over the black screen
                await animateTransition();

                // 4. Dismiss preloader behind the curtain, split blocks open to reveal HTML,
                //    and launch navbar + intro entrance when reveal is 70% complete
                preloader.style.display = 'none';
                await wait(60);
                const revealTotalMs = (REVEAL_DURATION_SEC + Math.max(0, row1Blocks.length - 1) * REVEAL_STAGGER_SEC) * 1000;
                const revealPromise = revealTransition();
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

    // ── 04. Smooth Navigation Scroll Handler ─────────────────────
    function smoothScrollTo(targetSelector) {
        const targetElement = document.querySelector(targetSelector);
        if (!targetElement) return;

        if (lenisInstance) {
            lenisInstance.scrollTo(targetElement, {
                offset: -20,
                duration: 1.35
            });
        } else {
            const targetRect = targetElement.getBoundingClientRect();
            const targetPos = targetRect.top + window.pageYOffset - 20;

            if (!isTouchDevice && !prefersReducedMotion) {
                targetScrollY = targetPos;
                isVirtualScrolling = true;
            } else {
                window.scrollTo({
                    top: targetPos,
                    behavior: 'smooth'
                });
            }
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
            trigger: section,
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

});
