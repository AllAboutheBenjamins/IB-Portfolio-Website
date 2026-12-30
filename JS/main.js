(function () {
  'use strict';

  if (window.__ibMainInit) return;
  window.__ibMainInit = true;

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  var coarsePointerQuery = window.matchMedia
    ? window.matchMedia('(pointer: coarse)')
    : { matches: false };

  var IBPortfolio = {
    prefersReducedMotion: Boolean(reducedMotionQuery.matches),
    isCoarsePointer: Boolean(coarsePointerQuery.matches)
  };

  function syncMediaState() {
    IBPortfolio.prefersReducedMotion = Boolean(reducedMotionQuery.matches);
    IBPortfolio.isCoarsePointer = Boolean(coarsePointerQuery.matches);
  }

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', syncMediaState);
  }
  if (typeof coarsePointerQuery.addEventListener === 'function') {
    coarsePointerQuery.addEventListener('change', syncMediaState);
  }

  window.IBPortfolio = IBPortfolio;

  var SECTION_IDS = ['home', 'about', 'capabilities', 'work', 'growth', 'contact'];
  var CONTACT_EMAIL = 'benjaminiheanacho55@gmail.com';

  function copyWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      var succeeded = false;
      try {
        succeeded = document.execCommand('copy');
      } catch (err) {
        succeeded = false;
      }

      document.body.removeChild(textarea);
      if (succeeded) {
        resolve();
      } else {
        reject(new Error('Clipboard copy failed'));
      }
    });
  }

  function normalizeSectionId(id) {
    if (!id) return '';
    return String(id).replace(/^#/, '');
  }

  function smoothScrollToElement(target) {
    if (!target) return;
    target.scrollIntoView({
      behavior: IBPortfolio.prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  document.addEventListener('alpine:init', function () {
    if (!window.Alpine || typeof window.Alpine.data !== 'function') return;

    window.Alpine.data('portfolioApp', function () {
      return {
        activeSection: 'home',
        mobileMenuOpen: false,
        activeProject: null,
        copiedEmail: false,
        _copyTimer: null,
        _lastTriggerEl: null,
        _sectionObserver: null,
        _onKeydown: null,
        _onAnchorClick: null,

        projects: {
          'fashion-hub': {
            id: 'fashion-hub',
            number: '01',
            title: 'FASHION HUB',
            subtitle: 'Fashion and clothing e-commerce website landing page',
            role: 'Web Design & Front-End UI',
            stack: 'HTML · CSS · RESPONSIVE UI',
            tags: ['HTML', 'CSS', 'Responsive UI'],
            image: 'ASSETS/Selected work IMAGES/FASHION HUB IMG.png',
            alt: 'FASHION HUB fashion e-commerce website landing page screenshot',
            summary:
              'Full-bleed editorial fashion storefront pairing a crisp white navigation header, centered brand wordmark, search and cart pill controls, and bold serif display typography over wide-angle lookbook photography.',
            notes: [
              'Top announcement bar and structured header grouping primary collection links, pill search bar, wishlist badge, and shopping bag summary.',
              'High-contrast serif headline ("NOT JUST CLOTHES. YOUR KIND OF STYLE.") layered over full-bleed editorial photography for immediate visual hierarchy.',
              'Focused "EXPLORE THE COLLECTION" call-to-action button anchored cleanly in the lower-right foreground.'
            ]
          },
          'one-of-one': {
            id: 'one-of-one',
            number: '02',
            title: '1 OF 1 PROPERTY',
            subtitle: 'Real-estate website landing page',
            role: 'UI Design & Front-End Architecture',
            stack: 'UI DESIGN · FRONT-END ARCHITECTURE',
            tags: ['UI Design', 'Front-End Architecture'],
            image: 'ASSETS/Selected work IMAGES/1 OF 1 PROPERTY IMG.png',
            alt: '1 OF 1 PROPERTY architectural real-estate website landing page screenshot',
            summary:
              'Dark architectural real-estate showcase built on a deep black canvas with hairline dimension rules, sculpted serif display type, an electric-blue viewing CTA, and asymmetric interior photography.',
            notes: [
              'Minimalist architectural header with geometric monogram, hairline dimension divider, and pill-shaped "GET STARTED" action.',
              'Split hero grid balancing oversized serif typography ("HOMES SHAPED BY LIGHT.") and a cobalt-blue "BOOK A VIEWING" pill against coastal interior photography.',
              'Lower editorial grid pairing architectural interior cards, large numeric callouts, and uppercase monospaced micro-labels.'
            ]
          },
          muse: {
            id: 'muse',
            number: '03',
            title: 'MUSE',
            subtitle: 'Visual discovery website landing page',
            role: 'Creative Direction & Interactive Layout',
            stack: 'CREATIVE DIRECTION · INTERACTIVE LAYOUT',
            tags: ['Creative Direction', 'Interactive Layout'],
            image: 'ASSETS/Selected work IMAGES/MUSE IMG.png',
            alt: 'MUSE visual discovery website landing page screenshot',
            summary:
              'Clean white-canvas visual discovery platform combining editorial serif headlines, an integrated search bar with visual-search trigger and popular topic chips, and a high-contrast monochrome portrait card.',
            notes: [
              'Lightweight navigation bar ("Explore", "About", "Sign In") with generous whitespace keeping focus on discovery.',
              'Left-aligned search experience featuring an editorial serif title ("A world of Inspiration."), rounded search pill, camera icon, and clickable topic chips.',
              'Asymmetric right-column rounded monochrome portrait framing that balances typography and visual weight.'
            ]
          }
        },

        get currentProject() {
          if (!this.activeProject) return null;
          return this.projects[this.activeProject] || null;
        },

        init: function () {
          var self = this;

          if ('IntersectionObserver' in window) {
            var observedSections = SECTION_IDS.map(function (id) {
              return document.getElementById(id);
            }).filter(Boolean);

            if (observedSections.length > 0) {
              this._sectionObserver = new IntersectionObserver(
                function (entries) {
                  var bestEntry = null;
                  for (var i = 0; i < entries.length; i++) {
                    var entry = entries[i];
                    if (!entry.isIntersecting) continue;
                    if (
                      !bestEntry ||
                      entry.intersectionRatio > bestEntry.intersectionRatio
                    ) {
                      bestEntry = entry;
                    }
                  }
                  if (bestEntry && bestEntry.target && bestEntry.target.id) {
                    self.activeSection = bestEntry.target.id;
                  }
                },
                {
                  root: null,
                  rootMargin: '-32% 0px -52% 0px',
                  threshold: [0, 0.15, 0.35]
                }
              );

              for (var j = 0; j < observedSections.length; j++) {
                this._sectionObserver.observe(observedSections[j]);
              }
            }
          }

          this._onKeydown = function (event) {
            if (event.key !== 'Escape') return;
            if (self.activeProject) {
              event.preventDefault();
              self.closeProject();
            } else if (self.mobileMenuOpen) {
              event.preventDefault();
              self.closeMobileMenu();
            }
          };
          document.addEventListener('keydown', this._onKeydown);

          this._onAnchorClick = function (event) {
            if (event.defaultPrevented) return;
            var link = event.target && event.target.closest
              ? event.target.closest('a[href^="#"]')
              : null;
            if (!link) return;
            var href = link.getAttribute('href');
            if (!href || href === '#') return;
            var targetId = normalizeSectionId(href);
            var targetEl = document.getElementById(targetId);
            if (!targetEl) return;
            event.preventDefault();
            self.scrollToSection(targetId);
          };
          document.addEventListener('click', this._onAnchorClick);
        },

        destroy: function () {
          if (this._sectionObserver) {
            this._sectionObserver.disconnect();
            this._sectionObserver = null;
          }
          if (this._onKeydown) {
            document.removeEventListener('keydown', this._onKeydown);
            this._onKeydown = null;
          }
          if (this._onAnchorClick) {
            document.removeEventListener('click', this._onAnchorClick);
            this._onAnchorClick = null;
          }
          if (this._copyTimer) {
            clearTimeout(this._copyTimer);
            this._copyTimer = null;
          }
        },

        openProject: function (id, event) {
          if (!id || !this.projects[id]) return;

          this._lastTriggerEl =
            event && event.currentTarget
              ? event.currentTarget
              : document.activeElement;

          this.activeProject = id;
          this.mobileMenuOpen = false;

          document.documentElement.classList.add('modal-open');
          document.body.classList.add('modal-open');
          document.body.style.overflow = 'hidden';

          this.$nextTick(function () {
            var dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
            if (!dialog) return;
            var focusTarget =
              dialog.querySelector('button, [href], [tabindex]:not([tabindex="-1"])') ||
              dialog;
            if (focusTarget && typeof focusTarget.focus === 'function') {
              focusTarget.focus({ preventScroll: true });
            }
          });
        },

        closeProject: function () {
          if (!this.activeProject) return;

          this.activeProject = null;
          document.documentElement.classList.remove('modal-open');
          document.body.classList.remove('modal-open');
          document.body.style.overflow = '';

          var triggerEl = this._lastTriggerEl;
          this._lastTriggerEl = null;

          this.$nextTick(function () {
            if (
              triggerEl &&
              document.contains(triggerEl) &&
              typeof triggerEl.focus === 'function'
            ) {
              triggerEl.focus({ preventScroll: true });
            }
          });
        },

        copyEmail: function () {
          var self = this;
          copyWithFallback(CONTACT_EMAIL)
            .then(function () {
              self.copiedEmail = true;
              if (self._copyTimer) {
                clearTimeout(self._copyTimer);
              }
              self._copyTimer = setTimeout(function () {
                self.copiedEmail = false;
                self._copyTimer = null;
              }, 2400);
            })
            .catch(function () {
              self.copiedEmail = false;
            });
        },

        toggleMobileMenu: function () {
          this.mobileMenuOpen = !this.mobileMenuOpen;
        },

        closeMobileMenu: function () {
          this.mobileMenuOpen = false;
        },

        scrollToSection: function (id) {
          var cleanId = normalizeSectionId(id);
          if (!cleanId) return;
          var target = document.getElementById(cleanId);
          this.mobileMenuOpen = false;
          if (!target) return;

          if (SECTION_IDS.indexOf(cleanId) !== -1) {
            this.activeSection = cleanId;
          }
          smoothScrollToElement(target);
        }
      };
    });
  });
})();
