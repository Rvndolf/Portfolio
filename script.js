/* ============================================================
   BILLY SWEENEY INSPIRED PORTFOLIO — INTERACTION & SMOOTH SCROLL ENGINE
   Buttery-smooth momentum scrolling (no element-level shifting)
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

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
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;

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

        // Hook into Lenis scroll events if available, else native scroll
        if (lenisInstance) {
            lenisInstance.on('scroll', (e) => applyParallax(e.scroll));
        } else {
            window.addEventListener('scroll', () => applyParallax(window.pageYOffset), { passive: true });
        }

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

    // ── 09. Background Reveal — Video First, Scroll-Linked Side Glide + Original Lead Fill ─
    //
    //  1. Video frame is the FIRST element visible, centered & larger.
    //  2. As user scrolls into #background (p: 0 -> 0.80), the video glides
    //     smoothly to the right and sizes down to scale(1).
    //  3. Once the video clears to the side (p >= 0.82), .bg-text-revealed
    //     reveals .background-left, .section-header (h2), and .background-matrix,
    //     and .bl-animate runs the ~5s letter-by-letter opacity fill.
    //  Respects prefers-reduced-motion.
    //
    (function initBackgroundReveal() {
        const bgSection = document.getElementById('background');
        if (!bgSection || prefersReducedMotion) return;

        const bgBody   = bgSection.querySelector('.background-body');
        const bgRight  = bgSection.querySelector('.background-right');
        const videoEl  = bgSection.querySelector('.video-placeholder');
        const leadEl   = bgSection.querySelector('.background-lead');
        if (!bgBody || !bgRight || !videoEl || !leadEl) return;

        // 1. Split .background-lead into individual letter <span>s (5s sweep, 900ms per char)
        const rawText = leadEl.textContent.trim();
        const totalChars = rawText.replace(/\s/g, '').length;
        const TOTAL_DURATION_MS = 5000;
        const CHAR_FADE_MS      = 900;

        const fragment = document.createDocumentFragment();
        let charIdx = 0;

        for (let i = 0; i < rawText.length; i++) {
            const ch = rawText[i];
            if (/\s/.test(ch)) {
                fragment.appendChild(document.createTextNode(ch));
            } else {
                const span = document.createElement('span');
                span.textContent = ch;
                span.className = 'bl-char';
                const delay = (charIdx / Math.max(totalChars - 1, 1)) * (TOTAL_DURATION_MS - CHAR_FADE_MS);
                span.style.transitionDelay = `${delay.toFixed(0)}ms`;
                fragment.appendChild(span);
                charIdx++;
            }
        }

        leadEl.textContent = '';
        leadEl.appendChild(fragment);

        // 2. Compute center-to-right video geometry (parent containers never transform)
        let startX = 0;
        let startY = 0;
        let startScale = 1.44;

        function computeStartGeometry() {
            const rightRect = bgRight.getBoundingClientRect();
            if (!rightRect.width) return;

            const screenW = document.documentElement.clientWidth || window.innerWidth;

            if (window.innerWidth <= 768) {
                startX = (screenW / 2) - (rightRect.left + rightRect.width / 2);
                startY = 0;
                startScale = 1.06;
            } else {
                // Center horizontally on the full screen (viewport), not the offset .background-body
                const screenCenterX = screenW / 2;
                const rightCenterX  = rightRect.left + rightRect.width / 2;
                startX = screenCenterX - rightCenterX;
                startY = -36; // slight optical lift while hidden h2 space is empty
                startScale = Math.min(1.50, Math.max(1.25, (screenW * 0.56) / rightRect.width));
            }
        }

        // 3. Scroll progress (0 as section enters -> 1 when scrolled into #background)
        let targetP = 0;
        let currentP = 0;
        let rafId = null;
        let textRevealed = false;
        let isComplete = false;

        function computeTargetProgress() {
            if (isComplete) return;
            const secRect = bgSection.getBoundingClientRect();
            const viewH   = window.innerHeight || 900;

            const startTop = viewH * 0.74;
            const endTop   = Math.max(40, viewH * 0.08);
            const raw      = (startTop - secRect.top) / Math.max(startTop - endTop, 1);
            const clamped  = Math.max(0, Math.min(1, raw));

            // Once text has begun revealing, lock forward progress so scrolling up never replays/reverses it
            targetP = textRevealed ? Math.max(targetP, clamped) : clamped;
        }

        function applyProgress(p) {
            // Video finishes moving & sizing down by p = 0.65 (clear of left column quickly)
            const vLinear = Math.min(1, p / 0.65);
            const vEase   = vLinear < 0.5
                ? 4 * vLinear * vLinear * vLinear
                : 1 - Math.pow(-2 * vLinear + 2, 3) / 2;

            const x = startX * (1 - vEase);
            const y = startY * (1 - vEase);
            const s = 1 + (startScale - 1) * (1 - vEase);
            const shadowAlpha = 0.75 * (1 - vEase);

            videoEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
            videoEl.style.boxShadow = shadowAlpha > 0.01
                ? `0 ${(32 * (1 - vEase)).toFixed(1)}px ${(80 * (1 - vEase)).toFixed(1)}px rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`
                : 'none';

            // Reveal h2 heading, lead p, and matrix right as video clears to the side (p >= 0.58)
            if (p >= 0.58 && !textRevealed) {
                textRevealed = true;
                bgSection.classList.add('bg-text-revealed');
                leadEl.classList.add('bl-animate');
            }

            // Once video has fully landed on the right & text is revealed, lock final state permanently
            if (textRevealed && p >= 0.65 && !isComplete) {
                isComplete = true;
                videoEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
                videoEl.style.boxShadow = 'none';
                window.removeEventListener('resize', onResize);
                window.removeEventListener('scroll', onScroll);
                if (lenisInstance && typeof lenisInstance.off === 'function') {
                    lenisInstance.off('scroll', onScroll);
                }
            }
        }

        function tick() {
            if (isComplete) {
                rafId = null;
                return;
            }
            const diff = targetP - currentP;
            if (Math.abs(diff) <= 0.0005) {
                currentP = targetP;
                applyProgress(currentP);
                rafId = null;
                return;
            }
            // Responsive gentle damping so wheel ticks feel silky-smooth
            currentP += diff * 0.16;
            applyProgress(currentP);
            if (!isComplete) {
                rafId = requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        function onScroll() {
            if (isComplete) return;
            computeTargetProgress();
            if (!rafId && Math.abs(targetP - currentP) > 0.0005) {
                rafId = requestAnimationFrame(tick);
            }
        }

        function onResize() {
            if (isComplete) return;
            computeStartGeometry();
            computeTargetProgress();
            currentP = targetP;
            applyProgress(currentP);
        }

        // Initial setup (snap immediately to current scroll position without flash)
        bgSection.classList.add('bg-anim-setup');
        computeStartGeometry();
        computeTargetProgress();
        currentP = targetP;
        applyProgress(currentP);

        window.addEventListener('resize', onResize, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        if (lenisInstance) {
            lenisInstance.on('scroll', onScroll);
        }
        window.addEventListener('load', onResize, { once: true });
    })();

    // ── 10. Copy Email to Clipboard Feature ─────────────────────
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

});
