document.addEventListener('DOMContentLoaded', () => {
  // 0. Heroスクロールボタン → #concept をゆっくり移動
  const scrollBtn = document.querySelector(
    '[data-scroll-to="#concept"], .p-hero__scroll a, a[href="#concept"]'
  );
  const conceptTarget = document.querySelector('#concept');

  if (scrollBtn && conceptTarget) {
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const headerOffset = document.querySelector('.l-header')?.offsetHeight || 0;
      const targetY =
        conceptTarget.getBoundingClientRect().top + window.scrollY - headerOffset;

      if (prefersReduced) {
        window.scrollTo(0, targetY);
        return;
      }

      const startY = window.scrollY;
      const distance = targetY - startY;
      const duration = 1800; // 速度調整用（ms）
      let startTime = null;

      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * eased);

        if (progress < 1) {
          window.requestAnimationFrame(step);
        }
      };

      window.requestAnimationFrame(step);
    });
  }

  // 1. PLAN タブ切り替え
  const planTabs = document.querySelectorAll('[data-plan-tab]');
  const planPanels = document.querySelectorAll('[data-plan-panel], [id^="panel-type-"]');

  const activatePlan = (target) => {
    if (!target) return;

    planTabs.forEach((tab) => {
      const isActive = tab.dataset.planTab === target;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });

    planPanels.forEach((panel) => {
      const panelKey = panel.dataset.planPanel || panel.id.replace('panel-', '');
      const isActive = panelKey === target;
      panel.classList.toggle('is-active', isActive);
      panel.hidden = !isActive;
      panel.setAttribute('aria-hidden', String(!isActive));
    });
  };

  planTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activatePlan(tab.dataset.planTab);
    });
  });

  const initialTab =
    document.querySelector('[data-plan-tab].is-active')?.dataset.planTab ||
    planTabs[0]?.dataset.planTab;
  if (initialTab) {
    activatePlan(initialTab);
  }

  // 2. 資料請求・来場予約モーダル
  const modal = document.getElementById('modal-reserve');
  const modalTitle = document.getElementById('modal-title');
  const openButtons = document.querySelectorAll('[data-open-modal]');
  const closeButtons = document.querySelectorAll('[data-close-modal]');
  const form = document.getElementById('reserve-form');
  const typeSelect = form?.querySelector('select[name="type"]');
  const message = document.getElementById('form-message');
  let lastFocusedElement = null;

  const openModal = (btn) => {
    if (!modal) return;
    lastFocusedElement = document.activeElement;

    const specBox = btn.closest('.p-plan-panel__spec');
    const planLabel =
      btn.dataset.planName ||
      specBox?.querySelector('.c-label')?.textContent?.trim() ||
      '';

    if (modalTitle) {
      modalTitle.textContent = planLabel
        ? `${planLabel} — 資料請求・来場予約（デモ）`
        : '資料請求・来場予約（デモ）';
    }

    const mode = btn.dataset.modalMode;
    if (typeSelect && (mode === 'catalog' || mode === 'visit' || mode === 'both')) {
      typeSelect.value = mode;
    }

    if (message) {
      message.textContent = '';
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');

    const firstInput = modal.querySelector('input, select, button:not(.c-modal__close)');
    firstInput?.focus();
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus();
    }
  };

  if (modal) {
    openButtons.forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn));
    });

    closeButtons.forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closeModal();
      }
    });
  }

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (message) {
      message.textContent = 'デモ送信が完了しました（実際の送信処理は未接続です）。';
    }
    form.reset();
  });

  // 3. スクロール演出（Concept / Architecture / Plan / Access / CTA）
  const observeOnce = (el, onEnter, options = { threshold: 0.2, rootMargin: '0px 0px -40px 0px' }) => {
    if (!el) return;
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        onEnter(entry.target);
        obs.unobserve(entry.target);
      });
    }, options);
    observer.observe(el);
  };

  const conceptMedia = document.querySelector('.p-concept__media');
  observeOnce(conceptMedia, (el) => el.classList.add('is-visible'));

  const archItems = Array.from(document.querySelectorAll('.p-arch-item'));
  if (archItems.length) {
    const sortedItems = [...archItems].sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      if (Math.abs(ra.top - rb.top) > 80) return ra.top - rb.top;
      return ra.left - rb.left;
    });

    sortedItems.forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${index * 0.14}s`);
      observeOnce(
        item,
        (target) => {
          const delayMs =
            parseFloat(getComputedStyle(target).getPropertyValue('--reveal-delay') || '0') * 1000;
          target.classList.add('is-visible');
          window.setTimeout(() => {
            target.classList.add('is-ready');
          }, 950 + delayMs);
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
      );
    });
  }

  observeOnce(document.querySelector('.p-plan__head'), (el) => el.classList.add('is-visible'));
  observeOnce(document.querySelector('.p-access__info'), (el) => el.classList.add('is-visible'));
  observeOnce(document.querySelector('.p-cta'), (el) => el.classList.add('is-visible'));
});

// 3. ハンバーガーメニュー開閉
  const hamburger = document.querySelector('.l-hamburger');
  const nav = document.getElementById('global-nav');

  const setNavOpen = (isOpen) => {
    if (!hamburger || !nav) return;
    hamburger.classList.toggle('is-open', isOpen);
    nav.classList.toggle('is-open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  if (hamburger && nav) {
    hamburger.addEventListener('click', () => {
      const isOpen = !nav.classList.contains('is-open');
      setNavOpen(isOpen);
    });

    // メニュー内リンクを押したら自動で閉じる
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setNavOpen(false));
    });

    // 「来場予約・資料請求」を押したらメニューを閉じてモーダルへ
    nav.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => setNavOpen(false));
    });

    // Escキーでも閉じる
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setNavOpen(false);
        hamburger.focus();
      }
    });
  }

