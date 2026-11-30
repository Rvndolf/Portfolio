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
                    pane.hidden = false;
                    void pane.offsetWidth; // Reflow for clean fade-in
                    pane.classList.add('active');
                } else {
                    pane.classList.remove('active');
                    pane.hidden = true;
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

    // ── 08. Copy Email to Clipboard Feature ─────────────────────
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
