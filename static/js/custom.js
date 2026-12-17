(function() {
  document.querySelector('.river-skip')?.addEventListener('click', () => {
    document.dispatchEvent(new Event('navigation:reveal'));
    document.getElementById('river-content')?.focus({ preventScroll: true });
  });
  const header = document.getElementById('site-header');
  const bottomBars = [...document.querySelectorAll('.mobile-reading-toolbar, .mobile-bottom-bar')];
  const mobileMedia = window.matchMedia('(max-width: 768px)');
  const mobileHeaderMedia = window.matchMedia('(max-width: 860px)');
  let lastY = scrollPosition();
  let hideTravel = 0;
  let revealTravel = 0;
  let ticking = false;
  let revealProtectedUntil = 0;

  function scrollPosition() {
    const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(window.scrollY, limit));
  }

  function setNavigationHidden(hidden) {
    setDesktopCompact(hidden || (!mobileHeaderMedia.matches && hideTravel >= 160));
    header?.classList.toggle('nav--hidden', hidden);
    if (header) header.inert = hidden;
    bottomBars.forEach(bar => {
      // Keep article tools available longer than the header while reading down.
      const isReadingBar = bar.matches('[data-mobile-reading-toolbar]');
      const hideDistance = isReadingBar ? 480 : 48;
      const hideBar = hidden && mobileMedia.matches && hideTravel >= hideDistance;
      bar.classList.toggle('is-hidden', hideBar);
      bar.classList.toggle('is-compact', hidden && mobileMedia.matches && isReadingBar && hideTravel >= 160 && !hideBar);
      bar.inert = hideBar;
    });
  }

  function setDesktopCompact(compact) {
    const collapsed = !mobileHeaderMedia.matches && compact;
    header?.classList.toggle('nav--compact', collapsed);
    const categoryRow = header?.querySelector('.header-nav-shell');
    if (categoryRow) categoryRow.inert = collapsed;
  }

  function revealNavigation() {
    hideTravel = revealTravel = 0;
    revealProtectedUntil = 0;
    lastY = scrollPosition();
    setNavigationHidden(false);
  }

  function interactionOpen() {
    const active = document.activeElement;
    const keyboardFocus = active?.matches(':focus-visible') &&
      (header?.contains(active) || bottomBars.some(bar => bar.contains(active)));
    return keyboardFocus || !!document.querySelector(
      '#site-header.mobile-nav-open, #site-header.search-is-open, #site-header .nav-group.is-open, [data-floating-toc].is-open, .mobile-reading-toolbar__toast.is-visible'
    );
  }

  function updateNavigation() {
    const y = scrollPosition();
    const diff = y - lastY;
    header?.classList.toggle('is-scrolled', y > 8);
    if (y <= 120 || interactionOpen()) {
      revealNavigation();
    } else if (mobileHeaderMedia.matches && Math.abs(diff) < 3) {
      // Keep the anchor so slow intentional scrolling still accumulates.
      ticking = false;
      return;
    } else if (diff > 0) {
      if (performance.now() < revealProtectedUntil) {
        // Discard rebound movement; count fresh downward travel after protection.
        hideTravel = 0;
      } else {
        revealTravel = 0;
        hideTravel += diff;
        if (!mobileHeaderMedia.matches && hideTravel >= 160) setDesktopCompact(true);
        if (hideTravel >= (mobileHeaderMedia.matches ? 80 : 400)) setNavigationHidden(true);
      }
    } else if (diff < 0) {
      const previousRevealTravel = revealTravel;
      revealTravel -= diff;
      hideTravel = 0;
      const stagedReveal = mobileMedia.matches && bottomBars.some(bar => bar.matches('[data-mobile-reading-toolbar]'));
      const headerHidden = header?.classList.contains('nav--hidden');
      if (!mobileHeaderMedia.matches) {
        if (revealTravel >= 240) {
          const wasCollapsed = headerHidden || header?.classList.contains('nav--compact');
          setNavigationHidden(false);
          if (wasCollapsed) revealProtectedUntil = performance.now() + 400;
        } else if (revealTravel >= 80 && headerHidden) {
          setNavigationHidden(false);
          setDesktopCompact(true);
          revealProtectedUntil = performance.now() + 400;
        }
      } else if (stagedReveal && headerHidden && revealTravel >= 80 && revealTravel < 240) {
        bottomBars.filter(bar => bar.matches('[data-mobile-reading-toolbar]')).forEach(bar => {
          bar.classList.remove('is-hidden');
          bar.classList.add('is-compact');
          bar.inert = false;
        });
        if (previousRevealTravel < 80) revealProtectedUntil = performance.now() + 400;
      } else if (revealTravel >= (stagedReveal ? 240 : 32)) {
        if (mobileHeaderMedia.matches && header?.classList.contains('nav--hidden')) {
          revealProtectedUntil = performance.now() + 400;
        }
        setNavigationHidden(false);
        setDesktopCompact(false);
      }
    }
    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateNavigation);
  }, { passive: true });
  window.addEventListener('resize', revealNavigation, { passive: true });
  window.addEventListener('pageshow', revealNavigation);
  document.addEventListener('navigation:reveal', revealNavigation);
  document.addEventListener('focusin', () => {
    if (interactionOpen()) revealNavigation();
  });
  // Panels can open without a scroll event. Reveal both bars immediately.
  const panelObserver = new MutationObserver(() => {
    if (interactionOpen()) revealNavigation();
  });
  document.querySelectorAll('#site-header, #site-header .nav-group, [data-floating-toc], .mobile-reading-toolbar__toast')
    .forEach(panel => panelObserver.observe(panel, { attributes: true, attributeFilter: ['class'] }));
  revealNavigation();

  const groups = document.querySelectorAll('.nav-group');
  document.documentElement.classList.add('navigation-ready');

  function setDesktopGroupOpen(group, open) {
    group.classList.toggle('is-open', open);
    group.querySelector('.nav-group-trigger')?.setAttribute('aria-expanded', String(open));
    const panel = group.querySelector('.nav-group-menu');
    if (panel) panel.inert = !open;
  }

  function closeGroups() {
    groups.forEach(group => setDesktopGroupOpen(group, false));
  }
  closeGroups();

  groups.forEach(group => {
    const button = group.querySelector('.nav-group-trigger');
    if (!button) return;
    let closeTimer;
    let hoverOpened = false;
    group.addEventListener('pointerenter', event => {
      clearTimeout(closeTimer);
      if (event.pointerType !== 'mouse' || group.classList.contains('is-open')) return;
      closeGroups();
      hoverOpened = true;
      setDesktopGroupOpen(group, true);
    });
    group.addEventListener('pointerleave', () => {
      closeTimer = setTimeout(() => {
        if (!group.contains(document.activeElement)) setDesktopGroupOpen(group, false);
      }, 180);
    });
    group.addEventListener('focusout', event => {
      if (!group.contains(event.relatedTarget) && !group.matches(':hover')) setDesktopGroupOpen(group, false);
    });
    button.addEventListener('click', () => {
      const open = hoverOpened || !group.classList.contains('is-open');
      hoverOpened = false;
      closeGroups();
      setDesktopGroupOpen(group, open);
    });
    group.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        hoverOpened = false;
        closeGroups();
        button.focus();
      } else if (event.key === 'ArrowDown' && event.target === button) {
        event.preventDefault();
        closeGroups();
        setDesktopGroupOpen(group, true);
        requestAnimationFrame(() => group.querySelector('.nav-group-menu a')?.focus());
      }
    });
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.nav-group')) closeGroups();
  });

  // Desktop flyouts use native details for keyboard/click support; mobile stays inline.
  document.querySelectorAll('.desktop-nav .header-submenu').forEach(submenu => {
    const panel = submenu.querySelector('.header-submenu__links');
    let closeTimer;
    function positionFlyout() {
      if (!submenu.open || !window.matchMedia('(min-width: 861px)').matches) return;
      submenu.style.removeProperty('--submenu-top');
      const anchor = submenu.getBoundingClientRect();
      submenu.classList.toggle('header-submenu--left', anchor.right + 16 + 260 > window.innerWidth - 12);
      const box = panel.getBoundingClientRect();
      const offset = Math.max(12 - anchor.top, Math.min(0, window.innerHeight - 12 - box.bottom));
      submenu.style.setProperty('--submenu-top', `${offset}px`);
    }
    submenu.addEventListener('pointerenter', event => {
      window.clearTimeout(closeTimer);
      if (event.pointerType !== 'mouse') return;
      submenu.open = true;
      positionFlyout();
    });
    submenu.addEventListener('pointerleave', () => {
      closeTimer = window.setTimeout(() => {
        if (!submenu.contains(document.activeElement)) submenu.open = false;
      }, 180);
    });
    submenu.addEventListener('focusout', event => {
      if (!submenu.contains(event.relatedTarget) && !submenu.matches(':hover')) submenu.open = false;
    });
    submenu.addEventListener('toggle', positionFlyout);
    window.addEventListener('resize', positionFlyout);
  });

  const themeToggle = document.getElementById('theme-toggle');
  const html = document.documentElement;

  function syncThemeToggleState() {
    if (!themeToggle) return;

    const isDark = html.dataset.theme === 'dark';
    const nextModeLabel = isDark ? '切換為淺色模式' : '切換為深色模式';
    themeToggle.setAttribute('aria-label', nextModeLabel);
    themeToggle.setAttribute('title', nextModeLabel + ' (Alt + T)');
  }

  syncThemeToggleState();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      window.setTimeout(syncThemeToggleState, 0);
    });
  }

  if (window.matchMedia) {
    const darkSchemeMedia = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof darkSchemeMedia.addEventListener === 'function') {
      darkSchemeMedia.addEventListener('change', syncThemeToggleState);
    } else if (typeof darkSchemeMedia.addListener === 'function') {
      darkSchemeMedia.addListener(syncThemeToggleState);
    }
  }

  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileNavBackdrop = document.querySelector('.mobile-nav-backdrop');
  const mobileMenuToggle = document.querySelector('.header-mobile-menu-toggle');
  const mobileNavCloseButtons = document.querySelectorAll('[data-mobile-nav-close]');
  const mobileNavGroups = document.querySelectorAll('.mobile-nav-group');
  const scrollTopButtons = document.querySelectorAll('[data-scroll-top]');
  const mobileTocShortcut = document.querySelector('[data-mobile-toc-shortcut]');
  const mobileBackButtons = document.querySelectorAll('[data-mobile-back]');
  const readingProgressBar = document.querySelector('[data-reading-progress]');
  const searchToggle = document.querySelector('.header-search-toggle');
  const inlineSearch = document.querySelector('.header-inline-search');
  const inlineSearchInput = inlineSearch ? inlineSearch.querySelector('input[type="search"]') : null;
  const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastMobileMenuTrigger = null;

  function toggleInert(element, inert) {
    if (!element) return;
    if (inert) {
      element.setAttribute('inert', '');
    } else {
      element.removeAttribute('inert');
    }
  }

  function setMobileNavOpen(open) {
    if (!header || !mobileDrawer || !mobileMenuToggle) return;

    if (open) {
      header.classList.remove('nav--hidden');
      header.style.setProperty('--mobile-nav-top', `${Math.max(0, header.querySelector('.header-top-shell').getBoundingClientRect().bottom)}px`);
      mobileDrawer.scrollTop = 0;
      mobileNavGroups.forEach((group) => {
        const current = group.classList.contains('is-current');
        group.classList.toggle('is-open', current);
        group.querySelector('.mobile-nav-group-trigger')?.setAttribute('aria-expanded', String(current));
        group.querySelectorAll('.header-submenu').forEach((submenu) => {
          submenu.open = current && submenu.classList.contains('is-active');
        });
      });
    }
    revealNavigation();
    header.classList.toggle('mobile-nav-open', open);
    document.body.classList.toggle('mobile-nav-locked', open);
    mobileDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    mobileMenuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleInert(mobileDrawer, !open);
    if (mobileNavBackdrop) {
      mobileNavBackdrop.hidden = !open;
    }

    if (open) {
      const firstFocusable = mobileDrawer.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      window.requestAnimationFrame(() => {
        (firstFocusable || mobileDrawer).focus?.({ preventScroll: true });
      });
    } else if (lastMobileMenuTrigger) {
      window.requestAnimationFrame(() => {
        lastMobileMenuTrigger.focus({ preventScroll: true });
      });
    }
  }

  if (mobileDrawer && mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', () => {
      lastMobileMenuTrigger = mobileMenuToggle;
      const willOpen = !header.classList.contains('mobile-nav-open');
      setMobileNavOpen(willOpen);
    });

    mobileNavCloseButtons.forEach((button) => {
      button.addEventListener('click', () => {
        setMobileNavOpen(false);
      });
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        setMobileNavOpen(false);
      });
    });

    mobileNavGroups.forEach((group) => {
      const trigger = group.querySelector('.mobile-nav-group-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        const willOpen = !group.classList.contains('is-open');
        mobileNavGroups.forEach((item) => {
          item.classList.remove('is-open');
          item.querySelectorAll('.header-submenu').forEach((submenu) => { submenu.open = false; });
          const itemTrigger = item.querySelector('.mobile-nav-group-trigger');
          if (itemTrigger) itemTrigger.setAttribute('aria-expanded', 'false');
        });

        if (willOpen) {
          group.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860) {
        setMobileNavOpen(false);
      } else if (header.classList.contains('mobile-nav-open')) {
        header.style.setProperty('--mobile-nav-top', `${Math.max(0, header.querySelector('.header-top-shell').getBoundingClientRect().bottom)}px`);
      }
    }, { passive: true });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.classList.contains('mobile-nav-open')) {
        setMobileNavOpen(false);
      }
    });
  }

  function setHeaderSearchOpen(open) {
    if (!header || !searchToggle || !inlineSearch) return;

    if (open) {
      header.classList.remove('nav--hidden');
    }
    revealNavigation();
    header.classList.toggle('search-is-open', open);
    searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    inlineSearch.hidden = !open;

    if (open && inlineSearchInput && window.innerWidth > 768) {
      if (reducedMotionMedia.matches) {
        inlineSearchInput.focus();
      } else {
        window.setTimeout(() => inlineSearchInput.focus(), 80);
      }
    }
  }

  if (searchToggle && inlineSearch) {
    searchToggle.addEventListener('click', () => {
      setHeaderSearchOpen(!header.classList.contains('search-is-open'));
    });
  }

  if (inlineSearch && inlineSearchInput) {
    inlineSearch.addEventListener('submit', (event) => {
      const query = inlineSearchInput.value.trim();
      if (!query) {
        event.preventDefault();
        window.location.href = inlineSearch.action;
        return;
      }

      inlineSearchInput.value = query;
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setHeaderSearchOpen(false);
    }
  });

  scrollTopButtons.forEach((button) => {
    button.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
      document.getElementById('river-content')?.focus({ preventScroll: true });
    });
  });

  if (scrollTopButtons.length) {
    const updateScrollTopButtons = () => {
      const visible = window.scrollY > Math.max(600, window.innerHeight * 0.8);

      scrollTopButtons.forEach((button) => {
        button.classList.toggle('is-visible', visible);
        button.setAttribute('aria-hidden', visible ? 'false' : 'true');
        button.tabIndex = visible ? 0 : -1;
      });
    };

    updateScrollTopButtons();
    window.addEventListener('scroll', updateScrollTopButtons, { passive: true });
    window.addEventListener('resize', updateScrollTopButtons, { passive: true });
  }

  mobileBackButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const fallbackUrl = button.getAttribute('data-fallback-url') || '/';
      const referrer = document.referrer;
      const hasSameOriginReferrer = !!referrer && (() => {
        try {
          return new URL(referrer).origin === window.location.origin;
        } catch (error) {
          return false;
        }
      })();

      if (window.history.length > 1 && hasSameOriginReferrer) {
        window.history.back();
        return;
      }

      window.location.href = fallbackUrl;
    });
  });

  if (readingProgressBar) {
    const progressSource = document.querySelector('.post-content');
    const updateReadingProgress = () => {
      if (!progressSource) {
        readingProgressBar.style.width = '0%';
        return;
      }

      const viewportHeight = window.innerHeight;
      const contentTop = progressSource.offsetTop;
      const fullHeight = progressSource.scrollHeight;
      const contentBottom = contentTop + fullHeight;
      const scrolled = window.scrollY + viewportHeight * 0.18;
      const available = Math.max(contentBottom - contentTop - viewportHeight * 0.42, 1);
      const ratio = Math.max(0, Math.min((scrolled - contentTop) / available, 1));
      readingProgressBar.style.width = (ratio * 100).toFixed(2) + '%';
    };

    updateReadingProgress();
    window.addEventListener('scroll', updateReadingProgress, { passive: true });
    window.addEventListener('resize', updateReadingProgress, { passive: true });
  }

  initReaderMediaEnhancements();

  const floatingToc = document.querySelector('[data-floating-toc]');
  if (floatingToc) {
    const tocButton = floatingToc.querySelector('.floating-toc-toggle');
    const tocLinks = floatingToc.querySelectorAll('.floating-toc-body a');

    function closeToc() {
      floatingToc.classList.remove('is-open');
      if (tocButton) tocButton.setAttribute('aria-expanded', 'false');
      if (mobileTocShortcut) mobileTocShortcut.setAttribute('aria-expanded', 'false');
    }

    function openToc() {
      floatingToc.classList.add('is-open');
      if (tocButton) tocButton.setAttribute('aria-expanded', 'true');
      if (mobileTocShortcut) mobileTocShortcut.setAttribute('aria-expanded', 'true');
    }

    if (tocButton) {
      tocButton.addEventListener('click', event => {
        event.preventDefault();
        const willOpen = !floatingToc.classList.contains('is-open');
        closeToc();
        if (willOpen) openToc();
      });
    }

    if (mobileTocShortcut) {
      mobileTocShortcut.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const willOpen = !floatingToc.classList.contains('is-open');
        closeToc();

        if (willOpen) {
          openToc();
        }
      });
    }

    tocLinks.forEach(link => {
      link.addEventListener('click', () => {
        closeToc();
      });
    });

    syncActiveTocLink(tocLinks);

    document.addEventListener('click', event => {
      if (!event.target.closest('.nav-group')) closeGroups();
      if (!event.target.closest('[data-floating-toc]') && !event.target.closest('[data-mobile-toc-shortcut]')) closeToc();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeGroups();
        closeToc();
      }
    });
  } else {
    if (mobileTocShortcut) {
      mobileTocShortcut.classList.add('is-disabled');
      mobileTocShortcut.setAttribute('aria-disabled', 'true');
      mobileTocShortcut.setAttribute('aria-expanded', 'false');
    }

    document.addEventListener('click', event => {
      if (!event.target.closest('.nav-group')) closeGroups();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeGroups();
    });
  }

  const interactionRoot = document.querySelector('[data-post-interactions]');
  if (interactionRoot) {
    initPostInteractions(interactionRoot);
  }

  function initPostInteractions(root) {
    const apiBase = normalizeApiBase(root.dataset.apiBase || '');
    const postPath = root.dataset.postPath || window.location.pathname;
    const commentsPath = normalizeCommentPath(postPath);
    const commentPathCandidates = Array.from(new Set([
      commentsPath,
      commentsPath === '/' ? '/' : commentsPath + '/'
    ]));
    const likeButtons = Array.from(document.querySelectorAll('[data-post-like-button]'));
    const commentButtons = Array.from(document.querySelectorAll('[data-post-comments-button]'));
    const viewsValues = Array.from(document.querySelectorAll('[data-post-views]'));
    const likesValues = Array.from(document.querySelectorAll('[data-post-likes]'));
    const commentValues = Array.from(document.querySelectorAll('[data-post-comments]'));
    const floatingBar = root.querySelector('[data-post-floating-bar]');
    const commentsEnabled = root.dataset.commentsEnabled === 'true';
    const commentsServerUrl = normalizeApiBase(root.dataset.commentsServerUrl || '');
    const commentsAnchor = document.querySelector('[data-comments-anchor]');
    const content = document.querySelector('.post-content');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rabbitImageSrc = '/images/post-rabbit.webp';
    let decodedRabbitImage = null;
    let rabbitImageReady;
    const prepareRabbitImage = () => {
      if (!rabbitImageReady) {
        const image = new Image(44, 44);
        image.alt = '';
        image.src = rabbitImageSrc;
        rabbitImageReady = image.decode().then(() => {
          decodedRabbitImage = image;
          return image;
        }).catch(() => {
          rabbitImageReady = null;
          return null;
        });
      }
      return rabbitImageReady;
    };
    const viewedSessionKey = 'listenriver:view:' + postPath;
    const likedSessionKey = 'listenriver:like:' + postPath;
    const status = root.querySelector('[data-post-interactions-status]');
    const announce = message => { if (status) { status.textContent = message; status.hidden = !message; } };
    let isLikePending = false;
    let likeRevision = 0;
    let feedbackSequence = 0;
    const activeRabbits = new Map();
    let rabbitFrame = 0;
    const cancelRabbitFeedback = () => {
      feedbackSequence += 1;
      cancelAnimationFrame(rabbitFrame);
      rabbitFrame = 0;
      activeRabbits.forEach(cleanup => cleanup());
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelRabbitFeedback();
    });
    window.addEventListener('pagehide', cancelRabbitFeedback);
    const scheduleIdle = window.requestIdleCallback || function(callback) {
      window.setTimeout(callback, 700);
    };

    commentValues.forEach((node) => {
      node.dataset.path = commentsPath;
    });

    if (!likeButtons.length || !viewsValues.length || !likesValues.length) return;

    if (!apiBase) {
      root.classList.add('post-interactions--offline');
      announce('喜歡功能目前無法使用。');
      likeButtons.forEach((button) => {
        button.setAttribute('aria-disabled', 'true');
        button.title = '尚未設定統計 API';
      });
      setCountText(viewsValues, '--');
      setCountText(likesValues, '--');
    } else {
      scheduleIdle(prepareRabbitImage, { timeout: 1500 });
      scheduleIdle(() => {
        loadStats();
        if (!sessionStorage.getItem(viewedSessionKey)) {
          window.setTimeout(() => {
            recordView();
          }, 1200);
        }
      });
    }

    if (commentsEnabled && commentsServerUrl && commentValues.length) {
      scheduleIdle(loadCommentCount);
      document.addEventListener('listenriver:comments-updated', handleCommentsUpdated);
    } else if (commentValues.length) {
      setCountText(commentValues, '--');
    }

    if (sessionStorage.getItem(likedSessionKey)) {
      likeButtons.forEach((button) => button.classList.add('is-liked'));
    }

    // Begin feedback on press; only an activated click submits a like.
    function showPressFeedback(button) {
      if (!apiBase) return;
      const sequence = ++feedbackSequence;
      const feedbackDeadline = performance.now() + 150;
      const preparedRabbit = prepareRabbitImage();

      const icon = button.querySelector('.post-like-button__icon, .post-floating-tools__icon');
      if (icon) {
        icon.getAnimations().forEach(animation => animation.cancel());
        icon.animate(prefersReducedMotion.matches
          ? [{ opacity: 0.5 }, { opacity: 1 }]
          : [{ transform: 'scale(0.92)' }, { transform: 'scale(1.1)', offset: 0.45 }, { transform: 'scale(1)' }],
        { duration: prefersReducedMotion.matches ? 160 : 180, easing: 'ease' });
      }

      // Acknowledge the press without waiting for the interaction API.
      // Counts and the saved liked state still require a successful response.
      const launch = image => {
        if (!image || document.hidden || !button.isConnected || sequence !== feedbackSequence
          || performance.now() > feedbackDeadline || rabbitFrame) return;
        rabbitFrame = requestAnimationFrame(() => { rabbitFrame = 0; });
        const reduce = prefersReducedMotion.matches;
        launchRabbitBurst(button, image, reduce ? 1 : 6, reduce, activeRabbits);
      };
      if (decodedRabbitImage) launch(decodedRabbitImage);
      else preparedRabbit.then(launch);
    }

    likeButtons.forEach((button) => {
      button.addEventListener('pointerenter', prepareRabbitImage, { passive: true });
      button.addEventListener('focus', prepareRabbitImage);
      let pointerFeedback = false;
      button.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0 || !apiBase) return;
        pointerFeedback = true;
        showPressFeedback(button);
      }, { passive: true });
      button.addEventListener('pointercancel', () => {
        pointerFeedback = false;
        feedbackSequence += 1;
      }, { passive: true });
      button.addEventListener('click', async event => {
        if (!apiBase) return;
        if (!pointerFeedback || event.detail === 0) showPressFeedback(button);
        pointerFeedback = false;

        if (isLikePending) return;
        isLikePending = true;
        likeRevision += 1;
        announce('');
        likeButtons.forEach((item) => {
          item.classList.add('is-busy');
          item.setAttribute('aria-busy', 'true');
        });

        try {
          const payload = await postJson(apiBase + '/like', { post: postPath });
          const stats = extractStats(payload);
          if (stats.likes !== null) {
            setCountText(likesValues, formatCount(stats.likes));
          }
          if (stats.views !== null) {
            setCountText(viewsValues, formatCount(stats.views));
          }
          likeButtons.forEach((item) => item.classList.add('is-liked'));
          try { sessionStorage.setItem(likedSessionKey, '1'); } catch {}
          announce('');
          likeButtons.forEach(item => item.removeAttribute('title'));
          root.classList.remove('post-interactions--offline');
        } catch (error) {
          likeButtons.forEach((item) => {
            item.title = '按讚暫時失敗，請稍後再試';
            announce('喜歡暫時無法送出，請再按一次重試。');
          });
        } finally {
          isLikePending = false;
          likeButtons.forEach((item) => {
            item.classList.remove('is-busy');
            item.removeAttribute('aria-busy');
          });
        }
      });
    });

    commentButtons.forEach((button) => {
      button.addEventListener('click', () => {
        if (!commentsAnchor) return;

        commentsAnchor.scrollIntoView({
          behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
          block: 'start'
        });
      });
    });

    if (floatingBar && content) {
      const updateFloatingBar = () => {
        const contentRect = content.getBoundingClientRect();
        const commentsRect = commentsAnchor ? commentsAnchor.getBoundingClientRect() : null;
        const passedIntro = contentRect.top < -160;
        const beforeComments = commentsRect ? commentsRect.top > window.innerHeight * 0.72 : contentRect.bottom > 220;
        const hasReadableSpace = contentRect.bottom > window.innerHeight * 0.45;
        const visible = passedIntro && beforeComments && hasReadableSpace;

        floatingBar.classList.toggle('is-visible', visible);
        floatingBar.setAttribute('aria-hidden', visible ? 'false' : 'true');
        toggleInert(floatingBar, !visible);
      };

      updateFloatingBar();
      window.addEventListener('scroll', updateFloatingBar, { passive: true });
      window.addEventListener('resize', updateFloatingBar, { passive: true });
    }

    async function loadStats() {
      const revision = likeRevision;
      const canUpdateLikes = !isLikePending;
      try {
        const response = await fetch(apiBase + '/stats?post=' + encodeURIComponent(postPath), {
          headers: { Accept: 'application/json' },
          credentials: 'omit'
        });
        if (!response.ok) throw new Error('stats request failed');

        const payload = await response.json();
        const stats = extractStats(payload);
        setCountText(viewsValues, formatCount(stats.views));
        if (canUpdateLikes && !isLikePending && revision === likeRevision) {
          setCountText(likesValues, formatCount(stats.likes));
        }
      } catch (error) {
        if (revision !== likeRevision || isLikePending) return;
        root.classList.add('post-interactions--offline');
        announce('目前無法載入統計；仍可嘗試送出喜歡。');
        setCountText(viewsValues, '--');
        setCountText(likesValues, '--');
      }
    }

    async function recordView() {
      const revision = likeRevision;
      const canUpdateLikes = !isLikePending;
      sessionStorage.setItem(viewedSessionKey, '1');

      try {
        const payload = await postJson(apiBase + '/view', { post: postPath }, true);
        const stats = extractStats(payload);
        if (stats.views !== null) {
          setCountText(viewsValues, formatCount(stats.views));
        }
        if (stats.likes !== null && canUpdateLikes && !isLikePending && revision === likeRevision) {
          setCountText(likesValues, formatCount(stats.likes));
        }
      } catch (error) {
        if (navigator.sendBeacon) {
          const blob = new Blob([JSON.stringify({ post: postPath })], { type: 'application/json' });
          if (navigator.sendBeacon(apiBase + '/view', blob)) {
            return;
          }
        }

        sessionStorage.removeItem(viewedSessionKey);
      }
    }

    function handleCommentsUpdated(event) {
      const updatedPath = normalizeCommentPath(event.detail && event.detail.path);
      if (updatedPath === commentsPath || updatedPath === commentsPath + '/') {
        loadCommentCount();
      }
    }

    async function loadCommentCount() {
      try {
        let numericValue = 0;

        for (const candidatePath of commentPathCandidates) {
          const value = await fetchCommentCount(commentsServerUrl, candidatePath);
          numericValue = value;
          if (value > 0) break;
        }

        setCountText(commentValues, formatCount(numericValue));
      } catch (error) {
        setCountText(commentValues, '--');
      }
    }
  }

  function normalizeApiBase(value) {
    return value.replace(/\/+$/, '');
  }

  function normalizeCommentPath(value) {
    const rawValue = value || window.location.pathname;

    try {
      return decodeURIComponent(rawValue).replace(/\/$/, '') || '/';
    } catch (error) {
      return rawValue.replace(/\/$/, '') || '/';
    }
  }

  async function fetchCommentCount(serverUrl, path) {
    const response = await fetch(serverUrl + '/api/comment?type=count&url=' + encodeURIComponent(path), {
      headers: { Accept: 'application/json' },
      credentials: 'omit'
    });

    if (!response.ok) {
      throw new Error('comment count request failed');
    }

    const payload = await response.json();
    const value = typeof payload === 'number'
      ? payload
      : Array.isArray(payload)
        ? payload[0]
        : Array.isArray(payload?.data)
          ? payload.data[0]
          : payload?.data ?? payload?.result ?? 0;

    return typeof value === 'number' ? value : Number(value) || 0;
  }

  async function postJson(url, body, keepalive) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(body),
      keepalive: !!keepalive,
      credentials: 'omit'
    });

    if (!response.ok) {
      throw new Error('request failed');
    }

    return response.json();
  }

  function extractStats(payload) {
    const source = payload && typeof payload === 'object' && payload.result && typeof payload.result === 'object'
      ? payload.result
      : payload;

    return {
      views: typeof source?.views === 'number' ? source.views : null,
      likes: typeof source?.likes === 'number' ? source.likes : null
    };
  }

  function formatCount(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return '--';
    }

    return new Intl.NumberFormat('zh-TW').format(value);
  }

  function setCountText(nodes, value) {
    nodes.forEach((node) => {
      node.textContent = value;
    });
  }

  function launchRabbitBurst(button, preparedImage, amount, reducedMotion, activeRabbits) {
    const rect = button.getBoundingClientRect();
    const baseX = rect.left + rect.width * 0.5;
    const baseY = rect.top + rect.height * 0.45;
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;

    const fragment = document.createDocumentFragment();

    // Preserve active trajectories; skip overload without queueing a late celebration.
    if (activeRabbits.size + amount > 48) {
      return;
    }

    for (let index = 0; index < amount; index += 1) {
      const burst = document.createElement('span');
      burst.className = 'post-rabbit-burst';
      burst.setAttribute('aria-hidden', 'true');
      if (reducedMotion) burst.classList.add('post-rabbit-burst--reduced');
      burst.style.left = baseX - 22 + 'px';
      burst.style.top = baseY - 22 + 'px';
      burst.style.setProperty('--burst-x', randomInRange(-140, 140) + 'px');
      burst.style.setProperty('--burst-y', randomInRange(-170, -70) + 'px');

      const image = preparedImage.cloneNode();
      burst.appendChild(image);
      fragment.appendChild(burst);

      const cleanup = () => {
        burst.remove();
        window.clearTimeout(cleanupTimer);
        activeRabbits.delete(burst);
      };
      const cleanupTimer = window.setTimeout(cleanup, 1500);
      activeRabbits.set(burst, cleanup);
      burst.addEventListener('animationend', cleanup, { once: true });
      burst.addEventListener('animationcancel', cleanup, { once: true });
    }
    document.body.appendChild(fragment);
  }

  function randomInRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  const currentPath = window.location.pathname;
  const pathSegments = currentPath.split('/').filter(Boolean);
  if (pathSegments.length >= 2) {
    const sectionBase = '/' + pathSegments.slice(0, -1).join('/') + '/';
    document.querySelectorAll('.post-content a[href$=".md"]').forEach(link => {
      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('http') || rawHref.startsWith('#')) return;
      try {
        const resolved = new URL(rawHref, window.location.origin + sectionBase);
        let fixedPath = resolved.pathname.replace(/\.md$/i, '/');
        fixedPath = fixedPath.replace(/\/index\/$/i, '/');
        link.setAttribute('href', fixedPath + resolved.search + resolved.hash);
      } catch (error) {
      }
    });
  }

  function initReaderMediaEnhancements() {
    const articleRoot = document.querySelector('.post-single');
    if (!articleRoot) return;

    const figures = Array.from(articleRoot.querySelectorAll('.post-figure, .post-single > .entry-cover'));
    const images = figures
      .map((figure) => figure.querySelector('img'))
      .filter((image) => image && !image.closest('.post-content-image--missing'));

    if (!images.length) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const imageMeta = images.map((image, index) => {
      const figure = image.closest('.post-figure, .entry-cover');
      const captionNode = figure ? figure.querySelector('figcaption') : null;
      const alt = image.getAttribute('alt') || '';

      image.classList.add('is-zoomable');
      image.setAttribute('tabindex', '0');
      image.setAttribute('role', 'button');
      image.setAttribute('draggable', 'false');
      image.setAttribute('aria-label', alt ? `放大圖片：${alt}` : '放大圖片');

      image.addEventListener('contextmenu', (event) => event.preventDefault());
      image.addEventListener('dragstart', (event) => event.preventDefault());

      return {
        image,
        alt,
        caption: captionNode ? captionNode.textContent.trim() : '',
        index
      };
    });

    const lightbox = document.createElement('div');
    lightbox.className = 'reader-lightbox';
    lightbox.setAttribute('aria-hidden', 'true');
    lightbox.setAttribute('inert', '');
    lightbox.innerHTML = `
      <div class="reader-lightbox-backdrop" data-reader-lightbox-close></div>
      <div class="reader-lightbox-dialog" role="dialog" aria-modal="true" aria-label="圖片預覽">
        <button class="reader-lightbox-close" type="button" aria-label="關閉圖片預覽" data-reader-lightbox-close>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 6l12 12"></path>
            <path d="M18 6l-12 12"></path>
          </svg>
        </button>
        <figure class="reader-lightbox-figure">
          <img class="reader-lightbox-image" alt="">
          <figcaption class="reader-lightbox-caption"></figcaption>
        </figure>
      </div>
    `;
    document.body.appendChild(lightbox);

    const lightboxImage = lightbox.querySelector('.reader-lightbox-image');
    const lightboxCaption = lightbox.querySelector('.reader-lightbox-caption');
    const lightboxDialog = lightbox.querySelector('.reader-lightbox-dialog');
    const lightboxClose = lightbox.querySelector('.reader-lightbox-close');
    let activeIndex = -1;
    let returnFocus = null;
    const backgroundInert = new Map();

    lightboxImage.setAttribute('draggable', 'false');
    lightboxImage.addEventListener('contextmenu', (event) => event.preventDefault());
    lightboxImage.addEventListener('dragstart', (event) => event.preventDefault());

    function openLightbox(index) {
      const target = imageMeta[index];
      if (!target) return;

      if (!lightbox.classList.contains('is-open')) {
        returnFocus = target.image;
        Array.from(document.body.children).forEach((element) => {
          if (element === lightbox || element.matches('script, style, link')) return;
          backgroundInert.set(element, element.hasAttribute('inert'));
          toggleInert(element, true);
        });
      }
      activeIndex = index;
      lightboxImage.src = target.image.currentSrc || target.image.src;
      lightboxImage.alt = target.alt;
      lightboxCaption.textContent = target.caption || target.alt || '';
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      toggleInert(lightbox, false);
      document.body.classList.add('reader-lightbox-open');
      lightboxClose.focus({ preventScroll: true });

      if (prefersReducedMotion) {
        lightboxImage.style.transition = 'none';
      }
    }

    function closeLightbox() {
      if (!lightbox.classList.contains('is-open')) return;

      lightbox.classList.remove('is-open');
      document.body.classList.remove('reader-lightbox-open');
      backgroundInert.forEach((wasInert, element) => toggleInert(element, wasInert));
      backgroundInert.clear();
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
      lightbox.setAttribute('aria-hidden', 'true');
      toggleInert(lightbox, true);
      activeIndex = -1;
      window.setTimeout(() => {
        if (!lightbox.classList.contains('is-open')) {
          lightboxImage.removeAttribute('src');
        }
      }, 180);
    }

    function moveLightbox(step) {
      if (activeIndex === -1 || imageMeta.length < 2) return;
      const nextIndex = (activeIndex + step + imageMeta.length) % imageMeta.length;
      openLightbox(nextIndex);
    }

    imageMeta.forEach((item) => {
      item.image.addEventListener('click', () => openLightbox(item.index));
      item.image.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox(item.index);
        }
      });
    });

    lightbox.addEventListener('click', (event) => {
      if (event.target.closest('[data-reader-lightbox-close]') || event.target === lightboxDialog || event.target === lightboxCaption || event.target === lightboxImage.closest('figure')) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!lightbox.classList.contains('is-open')) return;

      if (event.key === 'Tab') {
        // Currently the close button is the dialog's only interactive control.
        event.preventDefault();
        lightboxClose.focus({ preventScroll: true });
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        moveLightbox(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        moveLightbox(-1);
      }
    });
    document.addEventListener('focusin', (event) => {
      if (lightbox.classList.contains('is-open') && !lightboxDialog.contains(event.target)) {
        lightboxClose.focus({ preventScroll: true });
      }
    });
  }

  function syncActiveTocLink(links) {
    if (!links || !links.length || typeof IntersectionObserver !== 'function') return;

    const headingMap = new Map();
    links.forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#')) return;
      const target = document.getElementById(decodeURIComponent(href.slice(1)));
      if (target) headingMap.set(target, link);
    });

    if (!headingMap.size) return;

    let currentId = '';

    const setActive = (id) => {
      if (!id || currentId === id) return;
      currentId = id;
      links.forEach((link) => {
        const active = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('is-active', active);
        if (active) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const observer = new IntersectionObserver((entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];

      if (visibleEntry?.target?.id) {
        setActive(visibleEntry.target.id);
      }
    }, {
      rootMargin: '-18% 0px -62% 0px',
      threshold: [0, 0.25, 0.6, 1]
    });

    headingMap.forEach((_, heading) => observer.observe(heading));

    const firstHeading = headingMap.keys().next().value;
    if (firstHeading?.id) {
      setActive(firstHeading.id);
    }
  }

  document.querySelectorAll('[data-gallery-slider]').forEach((slider) => {
    const section = slider.closest('.home-gallery-section');
    const track = slider.querySelector('[data-gallery-track]');
    const prev = slider.querySelector('[data-gallery-prev]');
    const next = slider.querySelector('[data-gallery-next]');
    const dots = Array.from(section.querySelectorAll('[data-gallery-dot]'));
    const slides = track ? Array.from(track.children) : [];
    const total = slides.length;
    if (!track || !prev || !next || total < 2 || dots.length !== total) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0, timer = null, visible = false, hovered = false, focused = false;
    function renderGallery() {
      if (slides[index].dataset.galleryRatio) slider.style.setProperty('--gallery-ratio', slides[index].dataset.galleryRatio);
      track.style.transform = `translateX(-${index * 100}%)`;
      slides.forEach((slide, i) => {
        slide.inert = i !== index;
        slide.setAttribute('aria-hidden', String(i !== index));
        if (visible && (i === index || i === (index + 1) % total)) {
          const image = slide.querySelector('img');
          if (image) image.loading = 'eager';
        }
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }
    function schedule() {
      window.clearTimeout(timer);
      const playing = visible && !hovered && !focused && !reducedMotion.matches && !document.hidden && document.body.dataset.riverMotion !== "paused";
      section.dataset.galleryPlaying = String(playing);
      if (playing) timer = window.setTimeout(() => { index = (index + 1) % total; renderGallery(); schedule(); }, 3000);
    }
    function manual(nextIndex) {
      index = (nextIndex + total) % total;
      renderGallery();
      schedule();
    }
    prev.addEventListener('click', () => manual(index - 1));
    next.addEventListener('click', () => manual(index + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => manual(i)));
    section.addEventListener('mouseenter', () => { hovered = true; schedule(); });
    section.addEventListener('mouseleave', () => { hovered = false; schedule(); });
    section.addEventListener('focusin', () => { focused = true; schedule(); });
    section.addEventListener('focusout', () => { queueMicrotask(() => { focused = section.contains(document.activeElement); schedule(); }); });
    document.addEventListener('visibilitychange', schedule);
    document.addEventListener('river:motion-change', schedule);
    reducedMotion.addEventListener('change', schedule);
    section.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      manual(index + (event.key === 'ArrowRight' ? 1 : -1));
    });
    renderGallery();
    schedule();
    new IntersectionObserver(entries => { visible = entries[0].intersectionRatio >= .25; if (visible) renderGallery(); schedule(); }, { threshold: .25 }).observe(slider);
  });

  document.querySelectorAll('[data-clubhouse-slider]').forEach((slider) => {
    const rail = slider.querySelector('[data-home-clubhouse-scroll]');
    const prev = slider.querySelector('[data-clubhouse-prev]');
    const next = slider.querySelector('[data-clubhouse-next]');

    if (!rail || !prev || !next) {
      return;
    }

    function getStep() {
      const card = rail.querySelector('.home-clubhouse-card');
      if (!card) return rail.clientWidth * 0.8;
      const gap = Number.parseFloat(window.getComputedStyle(rail).gap || '0');
      const cardStep = card.getBoundingClientRect().width + gap;
      const visibleCards = window.innerWidth >= 1200 ? 2 : window.innerWidth >= 768 ? 1.5 : 1;
      return Math.min(rail.clientWidth * 0.9, cardStep * visibleCards);
    }

    function syncButtons() {
      const atStart = rail.scrollLeft <= 4;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      prev.classList.toggle('is-disabled', atStart);
      next.classList.toggle('is-at-end', atEnd);
    }

    prev.addEventListener('click', () => {
      rail.scrollBy({ left: -getStep(), behavior: 'smooth' });
    });

    next.addEventListener('click', () => {
      rail.scrollBy({ left: getStep(), behavior: 'smooth' });
    });

    rail.addEventListener('scroll', syncButtons, { passive: true });
    window.addEventListener('resize', syncButtons);
    syncButtons();
  });

  document.querySelectorAll('[data-mobile-clubhouse-toggle]').forEach((button) => {
    const section = button.closest('.home-discovery-section-clubhouse');
    if (!section) return;

    button.addEventListener('click', () => {
      section.classList.add('is-expanded');
      button.setAttribute('aria-expanded', 'true');
    });
  });
})();
