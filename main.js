/* 打字效果 */
    (() => {
      const tagline = document.getElementById('profile-tagline');
      const text = document.getElementById('profile-tagline-text');
      const toggle = document.getElementById('profile-tagline-toggle');
      const segments = Array.from(text.childNodes, node => ({ node, value: node.textContent }));
      const phrase = segments.map(segment => segment.value).join('');
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      let characterCount = 0;
      let paused = false;
      let visible = true;
      let timer;

      const renderText = count => {
        let remaining = count;
        segments.forEach(segment => {
          if (segment.node.nodeName === 'BR') {
            segment.node.hidden = remaining <= 0;
            return;
          }
          const value = segment.value.slice(0, Math.max(remaining, 0));
          if (segment.node.textContent !== value) segment.node.textContent = value;
          remaining -= segment.value.length;
        });
      };
      const tick = () => {
        renderText(++characterCount);
        if (characterCount === phrase.length) sync();
        else timer = window.setTimeout(tick, 65);
      };
      const sync = () => {
        window.clearTimeout(timer);
        if (motion.matches) {
          characterCount = phrase.length;
          renderText(characterCount);
          paused = false;
        }
        const complete = characterCount === phrase.length;
        const running = !complete && !paused && visible && !document.hidden;
        const action = complete ? 'Replay' : paused ? 'Resume' : 'Pause';
        toggle.hidden = motion.matches;
        toggle.toggleAttribute('data-paused', paused);
        toggle.setAttribute('aria-label', action + ' animated research tagline');
        toggle.title = action + ' animation';
        tagline.toggleAttribute('data-animating', running);
        tagline.toggleAttribute('data-complete', complete);
        if (running) timer = window.setTimeout(tick, 65);
      };
      toggle.addEventListener('click', () => {
        if (characterCount === phrase.length) {
          characterCount = 0;
          renderText(0);
          paused = false;
        } else {
          paused = !paused;
        }
        sync();
      });
      motion.addEventListener('change', sync);
      document.addEventListener('visibilitychange', sync);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
          visible = entries[0].isIntersecting;
          sync();
        }).observe(tagline);
      }
      renderText(characterCount);
      sync();
      tagline.setAttribute('data-ready', '');
    })();
  
/* 导航、深色模式、新闻 */
    document.addEventListener("DOMContentLoaded", () => {
      const topNav = document.querySelector('.top-nav');
      const navToggle = document.getElementById('nav-toggle');
      const navLinks = document.getElementById('primary-navigation');
      const mobileNav = window.matchMedia('(max-width: 768px)');
      const setNavOpen = (open, restoreFocus = false) => {
        navToggle.setAttribute('aria-expanded', String(open));
        topNav.toggleAttribute('data-menu-open', open);
        if (restoreFocus) navToggle.focus({ preventScroll: true });
      };
      navToggle.addEventListener('click', () => {
        setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
      });
      navLinks.addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link || !mobileNav.matches) return;
        setNavOpen(false);
        const destination = document.getElementById(link.hash.slice(1));
        if (destination) {
          destination.tabIndex = -1;
          destination.focus({ preventScroll: true });
        }
      });
      topNav.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
          event.preventDefault();
          setNavOpen(false, true);
        }
      });
      document.addEventListener('click', event => {
        if (!topNav.contains(event.target) && navToggle.getAttribute('aria-expanded') === 'true') {
          setNavOpen(false, navLinks.contains(document.activeElement));
        }
      });
      document.addEventListener('focusin', event => {
        if (!topNav.contains(event.target)) setNavOpen(false);
      });
      mobileNav.addEventListener('change', () => setNavOpen(false));
      topNav.setAttribute('data-menu-ready', '');

      const themeToggle = document.getElementById('theme-toggle');
      const syncThemeToggle = () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        themeToggle.setAttribute('aria-pressed', String(dark));
        themeToggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      };
      syncThemeToggle();

      themeToggle.addEventListener('click', () => {
        const root = document.documentElement;
        const newTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', newTheme);
        try { localStorage.setItem('theme', newTheme); } catch (e) {}
        syncThemeToggle();
      });
    });

    function toggleNews(action = 'toggle', year = 'all') {
      const news = document.querySelector('.section-card[aria-labelledby="news"]');
      const button = document.getElementById('news-toggle-btn');
      const filters = news.querySelector('.news-year-filters');
      const choices = [...filters.querySelectorAll('[data-news-year]')];
      const groups = [...news.querySelectorAll('.news-year-group')];
      let selectedYear = news.dataset.newsYear || 'all';
      let expanded = button.getAttribute('aria-expanded') === 'true';

      if (!news.dataset.newsReady) {
        choices.forEach(choice => {
          choice.addEventListener('click', () => toggleNews('filter', choice.dataset.newsYear));
        });
        news.dataset.newsReady = 'true';
        filters.hidden = false;
      }
      if (action === 'filter') {
        selectedYear = year;
        expanded = false;
      } else if (action === 'toggle') {
        expanded = !expanded;
      }
      news.dataset.newsYear = selectedYear;
      choices.forEach(choice => {
        choice.setAttribute('aria-pressed', String(choice.dataset.newsYear === selectedYear));
      });

      let total = 0;
      let visible = 0;
      groups.forEach(group => {
        const matches = selectedYear === 'all' || group.dataset.newsGroup === selectedYear;
        let groupVisible = 0;
        group.querySelectorAll('.news-list > li').forEach(item => {
          if (matches) total += 1;
          const show = matches && (selectedYear !== 'all' || expanded || visible < 5);
          item.hidden = !show;
          if (show) {
            visible += 1;
            groupVisible += 1;
          }
        });
        group.hidden = groupVisible === 0;
      });
      button.hidden = selectedYear !== 'all' || total <= 5;
      button.textContent = expanded ? 'Show Less' : 'Show More';
      button.setAttribute('aria-expanded', String(expanded));
      const period = selectedYear === 'all' ? (expanded ? 'all years' : 'latest updates') : selectedYear;
      document.getElementById('news-filter-status').textContent =
        `Showing ${visible} of ${total} news items, ${period}.`;
    }
  
    document.addEventListener('DOMContentLoaded', () => toggleNews('init'), { once: true });


/* Topic disclosures stay independent from the shared camera viewport. */
(() => {
  const root = document.getElementById('research-map');
  if (!root) return;
  root.querySelectorAll('.rm-toggle-all').forEach(button => {
    const axis = button.closest('.rm-axis');
    const disclosures = [...axis.querySelectorAll('.rm-topics details')];
    const topics = [...axis.querySelectorAll('.rm-topics > .rm-topic')];
    const meter = axis.querySelector('.rm-viewfinder-meter');
    const range = meter.querySelector('.rm-focus-range');
    const ticks = [...meter.querySelectorAll('[data-rm-focus]')];
    const readout = meter.querySelector('.rm-focus-readout');
    const viewfinder = axis.querySelector('.rm-axis-header');
    const focalDisplay = viewfinder.querySelector('.rm-focal-display');
    const focusBrackets = viewfinder.querySelector('.rm-focus-brackets');
    let previousFocused = null;
    let topicFocus = Number(range.value) || 0;
    let focusAnimation = null;
    const names = topics.map(topic => topic.querySelector('.rm-topic-title').textContent.trim());
    const focalLengths = ticks.map(tick => tick.dataset.rmFocal || 'Overview');
    const syncControls = (force = false) => {
      const allOpen = disclosures.every(item => item.open);
      button.setAttribute('aria-expanded', String(allOpen));
      button.replaceChildren(document.createTextNode(allOpen ? 'Collapse all ' : 'Expand all '));
      const sign = document.createElement('span');
      sign.setAttribute('aria-hidden', 'true');
      sign.textContent = allOpen ? '−' : '+';
      button.append(sign);

      const linked = viewfinder.dataset.rmLinkedReady === 'true';
      const openIndices = topics.flatMap((topic, index) => topic.open ? [index + 1] : []);
      let focused = topicFocus;
      if (!openIndices.includes(focused)) focused = openIndices[0] || 0;
      topicFocus = focused;
      if (!linked) range.value = String(focused);
      topics.forEach((topic, index) => topic.toggleAttribute('data-rm-focused', index + 1 === focused));
      ticks.forEach(tick => {
        const index = Number(tick.dataset.rmFocus);
        const active = index === 0 ? !openIndices.length : openIndices.includes(index);
        if (!linked) tick.toggleAttribute('data-rm-active', active);
        if (index) tick.setAttribute('aria-expanded', String(active));
      });
      const count = openIndices.length;
      if (!viewfinder.querySelector('.rm-live-viewfinder')) {
        focalDisplay.textContent = focused
          ? `${focalLengths[focused]}${count > 1 ? ` +${count - 1}` : ''}`
          : `${focalLengths[0]} · Overview`;
      }
      viewfinder.toggleAttribute('data-rm-focus-locked', count > 0);
      const frameSize = 100 * parseFloat(focalLengths[0]) / parseFloat(focalLengths[focused]);
      viewfinder.style.setProperty('--rm-frame-size', `${frameSize}%`);
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion || previousFocused !== focused) {
        if (focusAnimation) focusAnimation.cancel();
        focusAnimation = null;
        if (!reduceMotion && previousFocused !== null && focused && focusBrackets.animate) {
          focusAnimation = focusBrackets.animate([
            { transform: 'scale(1.055, 1.12)', opacity: .25 },
            { transform: 'scale(.99, .98)', opacity: 1, offset: .65 },
            { transform: 'scale(1)', opacity: .9 }
          ], { duration: 260, easing: 'ease-out' });
        }
      }
      viewfinder.dataset.rmSceneFocus = String(focused);
      if (force === true || previousFocused !== focused) {
        viewfinder.dispatchEvent(new CustomEvent('viewfinderfocuschange', { detail: { focus: focused } }));
      }
      previousFocused = focused;
      const selection = focused ? `${focalLengths[focused]} · ${names[focused - 1]}` : `${focalLengths[0]} · Overview`;
      const status = count === topics.length ? 'All topics open' : `${count} topics open`;
      const description = count > 1 ? status : focused ? selection : `${selection} · click or drag to explore`;
      if (!linked) {
        if (readout.textContent !== description) readout.textContent = description;
        range.setAttribute('aria-valuetext', focused
          ? `${selection}; ${count === 1 ? '1 topic open' : status}`
          : `${focalLengths[0]} · Overview; all topics collapsed`);
      }
    };
    const focusTopic = index => {
      topicFocus = index;
      topics.forEach((topic, topicIndex) => { topic.open = topicIndex + 1 === index; });
      syncControls(true);
    };
    ticks.forEach(tick => {
      const index = Number(tick.dataset.rmFocus);
      const label = index ? `Focus ${focalLengths[index]}: ${names[index - 1]}` : `${focalLengths[0]} · Overview: collapse all topics`;
      tick.setAttribute('aria-label', label);
      tick.title = label;
      tick.setAttribute('aria-controls', index ? topics[index - 1].id : button.getAttribute('aria-controls'));
      tick.addEventListener('click', () => focusTopic(index));
    });
    range.addEventListener('input', () => focusTopic(Number(range.value)));
    button.hidden = false;
    meter.hidden = false;
    button.addEventListener('click', () => {
      const open = !disclosures.every(item => item.open);
      disclosures.forEach(item => { item.open = open; });
      syncControls();
    });
    disclosures.forEach(item => item.addEventListener('toggle', syncControls));
    syncControls();
  });
  root.querySelectorAll('[data-rm-open]').forEach(link => {
    link.addEventListener('click', event => {
      const target = root.querySelector('#' + link.dataset.rmOpen);
      if (!target) return;
      event.preventDefault();
      target.open = true;
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
      target.querySelector('summary').focus({ preventScroll: true });
    });
  });
})();

  
/* 研究标签页 */
(() => {
  const rvInit = () => {
    const rvRoot = document.getElementById('research-map');
    if (!rvRoot || rvRoot.dataset.rvReady) return;
    const rvTabs = [...rvRoot.querySelectorAll('.rv-view-tab')];
    const rvPanels = rvTabs.map(rvTab => document.getElementById(rvTab.getAttribute('aria-controls')));
    const rvOverview = document.getElementById('rv-overview-panel');
    const rvHeading = document.getElementById('rv-title');
    const rvEqualNote = document.getElementById('rv-equal-note');
    if (rvTabs.length !== 6 || rvPanels.some(rvPanel => !rvPanel) ||
        !rvOverview || !rvHeading || !rvEqualNote) return;
    rvRoot.dataset.rvReady = 'true';

    const rvWriteHash = (rvHash, rvPush = false) => {
      if (location.hash === rvHash) return;
      history[rvPush ? 'pushState' : 'replaceState'](null, '', rvHash);
    };
    const rvSelect = (rvView, rvFocus = false, rvUpdateHash = false) => {
      if (!rvTabs.some(rvTab => rvTab.dataset.rvView === rvView)) return;
      rvTabs.forEach(rvTab => {
        const rvSelected = rvTab.dataset.rvView === rvView;
        rvTab.setAttribute('aria-selected', String(rvSelected));
        rvTab.tabIndex = rvSelected ? 0 : -1;
        document.getElementById(rvTab.getAttribute('aria-controls')).hidden = !rvSelected;
        if (rvSelected && rvFocus) rvTab.focus({ preventScroll: true });
      });
      rvEqualNote.hidden = rvView === 'overview';
      if (rvUpdateHash) rvWriteHash(rvView === 'overview' ? '#research-map' : '#' + rvView);
    };
    const rvNavigate = (rvHash, rvFocus = false, rvScroll = false) => {
      let rvId;
      try { rvId = decodeURIComponent(rvHash.replace(/^#/, '')); } catch (_) { return false; }
      let rvTarget = document.getElementById(rvId);
      if (!rvTarget) return false;
      if (rvTarget === rvRoot || rvTarget === rvHeading) {
        rvSelect('overview');
        rvTarget = rvHeading;
      } else if (rvId === 'publications') {
        // Preserve the publications alias and keep the shared title/tabs in view.
        rvSelect('highlight');
        rvTarget = rvHeading;
      } else if (rvTabs.includes(rvTarget)) {
        rvSelect(rvTarget.dataset.rvView);
      } else {
        const rvPanelIndex = rvPanels.findIndex(rvPanel => rvPanel === rvTarget || rvPanel.contains(rvTarget));
        if (rvPanelIndex < 0) return false;
        rvSelect(rvTabs[rvPanelIndex].dataset.rvView);
        if (rvOverview.contains(rvTarget)) {
          for (let rvNode = rvTarget; rvNode && rvOverview.contains(rvNode); rvNode = rvNode.parentElement) {
            if (rvNode.tagName === 'DETAILS') rvNode.open = true;
          }
          if (rvTarget.tagName === 'DETAILS') rvTarget = rvTarget.querySelector('summary') || rvTarget;
        }
      }
      if (rvFocus) {
        if (!rvTarget.matches('a, button, input, select, textarea, summary, [tabindex]')) rvTarget.tabIndex = -1;
        rvTarget.focus({ preventScroll: true });
      }
      if (rvScroll) rvTarget.scrollIntoView({ block: 'start', behavior: 'auto' });
      return true;
    };

    rvTabs.forEach((rvTab, rvIndex) => {
      rvTab.addEventListener('click', () => rvSelect(rvTab.dataset.rvView, true, true));
      rvTab.addEventListener('keydown', rvEvent => {
        if (rvEvent.altKey || rvEvent.ctrlKey || rvEvent.metaKey) return;
        let rvNext;
        if (rvEvent.key === 'ArrowRight') rvNext = (rvIndex + 1) % rvTabs.length;
        else if (rvEvent.key === 'ArrowLeft') rvNext = (rvIndex - 1 + rvTabs.length) % rvTabs.length;
        else if (rvEvent.key === 'Home') rvNext = 0;
        else if (rvEvent.key === 'End') rvNext = rvTabs.length - 1;
        else return;
        rvEvent.preventDefault();
        rvSelect(rvTabs[rvNext].dataset.rvView, true, true);
      });
    });

    // Handle existing anchors, including the overview's publications link.
    document.addEventListener('click', rvEvent => {
      if (rvEvent.defaultPrevented || rvEvent.button !== 0 ||
          rvEvent.metaKey || rvEvent.ctrlKey || rvEvent.shiftKey || rvEvent.altKey) return;
      const rvAnchor = rvEvent.target.closest && rvEvent.target.closest('a[href]');
      if (!rvAnchor || rvAnchor.hasAttribute('download') ||
          (rvAnchor.target && rvAnchor.target !== '_self')) return;
      const rvURL = new URL(rvAnchor.href, location.href);
      if (!rvURL.hash || rvURL.origin !== location.origin ||
          rvURL.pathname !== location.pathname || rvURL.search !== location.search) return;
      if (rvNavigate(rvURL.hash, true, true)) {
        rvEvent.preventDefault();
        rvWriteHash(rvURL.hash, true);
      }
    });
    window.addEventListener('hashchange', () => rvNavigate(location.hash, true, true));
    rvSelect('overview');
    if (location.hash) {
      rvNavigate(location.hash);
      requestAnimationFrame(() => rvNavigate(location.hash, false, true));
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rvInit, { once: true });
  else rvInit();
})();

/* 首屏两张示意动画（点击重播） */
(() => {
  const kg = document.getElementById('fig-kg');
  const drawKg = () => {
    let s = '';
    [['Cup-to-disc ratio', 16], ['Rim thinning', 34], ['RNFL defect', 52], ['Disc hemorrhage', 70]].forEach(([name, y], i) => {
      s += `<path class="draw" pathLength="1" style="--w:${0.3 + i * 0.25}s" d="M124 ${y}C166 ${y} 166 43 206 43" fill="none" stroke="#ff9a5c" stroke-width="1.5"/>` +
        `<g class="pop" style="--w:${i * 0.25}s"><circle cx="120" cy="${y}" r="3.5" fill="#ffc08f"/><text x="110" y="${y + 3.6}" text-anchor="end">${name}</text></g>`;
    });
    s += '<g class="pop" style="--w:1.4s"><rect x="206" y="24" width="98" height="38" rx="19" fill="#c94f10"/><text x="255" y="47" text-anchor="middle" style="font-size:12px;fill:#fff">Glaucoma risk</text></g>';
    kg.innerHTML = s;
  };
  const vessel = document.getElementById('fig-vessel');
  const drawVessel = () => {
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let s = '<rect width="320" height="86" fill="#5a2110"/><circle cx="214" cy="46" r="18" fill="#3d140b"/>';
    const grow = (x, y, a, w, t, depth) => {
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      const n = 5 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        a += (rnd() - 0.5) * 0.42;
        const px = x, py = y;
        x += Math.cos(a) * 11; y += Math.sin(a) * 6;
        d += ` Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + x) / 2).toFixed(1)} ${((py + y) / 2).toFixed(1)}`;
      }
      s += `<path class="draw" pathLength="1" style="--w:${t.toFixed(2)}s;--d:.45s" d="${d} L${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#ffb27d" stroke-linecap="round" stroke-width="${w.toFixed(1)}"/>`;
      if (depth) {
        grow(x, y, a - 0.25 - rnd() * 0.35, w * 0.68, t + 0.4, depth - 1);
        grow(x, y, a + 0.25 + rnd() * 0.35, w * 0.62, t + 0.4, depth - 1);
      }
    };
    [-0.7, 0.7, -2.4, 2.4].forEach(a => grow(84, 43, a, 3, 0.1, 3));
    vessel.innerHTML = s + '<circle cx="84" cy="43" r="10" fill="#ffd9a8"/><circle cx="84" cy="43" r="4.5" fill="#fff3dd"/>';
  };
  [[kg, drawKg], [vessel, drawVessel]].forEach(([el, draw]) => {
    draw();
    el.closest('details').addEventListener('toggle', draw);
  });
})();

/* 彩蛋：头像连点 5 次出 NASA 徽章；SMU Research Assistant 连点 5 次出 NASA 经历 */
(() => {
  const egg = (trigger, target) => {
    let clicks = 0;
    trigger.addEventListener('click', event => {
      if (event.target.closest('a')) return;
      if (++clicks >= 5) target.classList.add('on');
    });
    trigger.addEventListener('mouseleave', () => { clicks = 0; target.classList.remove('on'); });
  };
  egg(document.getElementById('avatar'), document.getElementById('avatar'));
  egg(document.getElementById('nasa-trigger'), document.getElementById('nasa-secret'));
})();
