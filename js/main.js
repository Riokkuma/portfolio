// Navigation and Scroll Effects
document.addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('main-nav');
    const backToTop = document.getElementById('back-to-top');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu') ||
        (mobileMenuBtn && nav && createMobileMenu(nav));
    const mobileMenuClose = document.getElementById('mobile-menu-close');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
    let lastScrollY = window.scrollY;

    const tabs = Array.from(nav?.querySelectorAll('.bear-nav-btn') ?? []);
    tabs.forEach(link => {
        link.addEventListener('click', event => selectNavItem(event, link));
    });
    restoreNavPaws(tabs, mobileMenuBtn);

    document.querySelectorAll('.bear-decoration').forEach(el => el.setAttribute('aria-hidden', 'true'));
    // Mobile Menu Logic
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.setAttribute('aria-controls', mobileMenu.id);
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.setAttribute('aria-haspopup', 'dialog');
        mobileMenu.setAttribute('role', 'dialog');
        mobileMenu.setAttribute('aria-label', 'サイトメニュー');
        mobileMenu.inert = true;
        let unlockMenu;
        const closeMenu = () => {
            if (!unlockMenu) return;
            unlockMenu();
            unlockMenu = null;
            mobileMenu.classList.remove('menu-open');
            mobileMenuBtn.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
            const trigger = mobileMenuBtn.getClientRects().length ? mobileMenuBtn : tabs[0];
            trigger?.focus({ preventScroll: true });
        };
        mobileMenuBtn.addEventListener('click', () => {
            if (unlockMenu) return;
            mobileMenuBtn.setAttribute('aria-expanded', 'true');
            mobileMenu.classList.add('menu-open');
            const content = mobileMenu.querySelector('.menu-content');
            if (content) content.scrollTop = 0;
            document.body.style.overflow = 'hidden';
            unlockMenu = focusPanel(mobileMenu, mobileMenuClose, closeMenu);
        });

        // 画面を広げてPCナビに切り替わったら、開いているメニューを閉じる。
        window.addEventListener('resize', () => {
            if (mobileMenu.classList.contains('menu-open') && getComputedStyle(mobileMenuBtn).display === 'none') {
                closeMenu();
            }
        });

        if (mobileMenuClose) {
            mobileMenuClose.addEventListener('click', closeMenu);
        }

        // リンクをクリックしたらメニューを閉じる
        mobileNavLinks.forEach(link => {
            link.addEventListener('click', event => {
                closeMenu();
                selectNavItem(event, mobileMenuBtn);
                if (link.pathname === location.pathname && link.hash) {
                    focusDestination(document.getElementById(link.hash.slice(1)));
                }
            });
        });
    }

    // Navigation and Scroll logic
    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;

        if (nav) {
            // Shadow on scroll - 高さは固定したまま影のみを切り替えてブレを防止
            if (currentScrollY > 20) {
                nav.classList.add('shadow-md');
            } else {
                nav.classList.remove('shadow-md');
            }

            // スクロールしても常にナビを表示し続けるよ🐻
            nav.style.transform = 'translateY(0)';
        }

        if (backToTop) {
            // Back to Top button visibility
            backToTop.inert = currentScrollY <= 800;
            if (currentScrollY > 800) {
                backToTop.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-10');
            } else {
                backToTop.classList.add('opacity-0', 'pointer-events-none', 'translate-y-10');
            }
        }

        lastScrollY = currentScrollY;
    });

    if (backToTop) {
        backToTop.inert = window.scrollY <= 800;
        backToTop.addEventListener('click', (e) => {
            e.preventDefault();
            focusDestination(nav?.querySelector('a[href]'));
            window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        });
    }

    // メインスレッドの強制リフロー（Forced Reflow）を防ぐため、初期描画後に非同期で安全に実行
    const initDeferredFeatures = () => {
        // 🐻 画像の簡単保存防止（右クリック禁止・ドラッグ禁止） 🐾
        document.querySelectorAll('img').forEach(img => {
            img.addEventListener('contextmenu', (e) => e.preventDefault());
            img.addEventListener('dragstart', (e) => e.preventDefault());
        });

        // 🐻 抽出ギミック 1: スクロールゲージを歩くクマ
        initWalkingBear(nav || document.body);

        // 🐻 抽出ギミック 2: マウスを目で追うクマ
        initFollowBear();
    };

    if ('requestIdleCallback' in window) {
        requestIdleCallback(initDeferredFeatures, { timeout: 1000 });
    } else {
        requestAnimationFrame(initDeferredFeatures);
    }
});


// ページ移動を待たせず、別ページへの選択だけを同じタブの遷移先に渡す。
const navPawKey = 'portfolio:nav-paws';

function selectNavItem(event, button) {
    const link = event.currentTarget;
    const mobile = button !== link;
    if (mobile) {
        setTimeout(() => showNavPaws(button), 100);
    } else {
        showNavPaws(button);
    }

    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.altKey || link.target === '_blank' || link.origin !== location.origin ||
        (link.pathname === location.pathname && link.hash)) return;

    try {
        sessionStorage.setItem(navPawKey, JSON.stringify({
            url: link.href,
            label: mobile ? null : link.textContent.trim(),
            time: Date.now()
        }));
    } catch {
        // ストレージが無効でも通常のリンク移動を続ける。
    }
}

function restoreNavPaws(tabs, mobileMenuBtn) {
    let selection;
    try {
        const saved = sessionStorage.getItem(navPawKey);
        if (!saved) return;
        sessionStorage.removeItem(navPawKey);
        selection = JSON.parse(saved);
    } catch {
        return;
    }
    if (selection?.url !== location.href || Date.now() - selection.time > 10000) return;
    const button = selection.label
        ? tabs.find(tab => tab.textContent.trim() === selection.label)
        : mobileMenuBtn;
    if (button) showNavPaws(button);
}

function showNavPaws(button) {
    const trail = document.createElement('span');
    trail.className = 'nav-paw-trail';
    trail.setAttribute('aria-hidden', 'true');
    trail.innerHTML = `
        <svg viewBox="0 0 20 20" fill="currentColor">
            <ellipse cx="10" cy="13" rx="6" ry="5"/>
            <circle cx="3" cy="8" r="2.3"/>
            <circle cx="7" cy="4" r="2.3"/>
            <circle cx="13" cy="4" r="2.3"/>
            <circle cx="17" cy="8" r="2.3"/>
        </svg>`.repeat(2);
    button.querySelector('.nav-paw-trail')?.remove();
    button.append(trail);
    setTimeout(() => trail.remove(), 900);
}

// スマホ用パネルがないページでは、既存のナビ項目を再利用する。
function createMobileMenu(nav) {
    const panel = document.createElement('div');
    panel.id = 'mobile-menu';
    panel.className = 'fixed inset-0 z-[60] bg-[#FFF9F4]/95 backdrop-blur-sm flex flex-col justify-center items-center';
    panel.innerHTML = `
        <button id="mobile-menu-close" aria-label="メニューを閉じる"
            class="absolute top-6 right-6 text-dark p-3 rounded-full bg-[#EEDCC6] shadow-md border border-primary/20">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
        </button>
        <nav class="flex flex-col gap-8 text-center menu-content"></nav>`;
    const links = panel.querySelector('nav');
    nav.querySelectorAll('a:not(.title-font)').forEach(link => {
        const item = link.cloneNode(false);
        item.className = 'mobile-nav-link text-3xl font-bold text-dark hover:text-primary transition-colors';
        item.textContent = link.textContent.trim();
        links.append(item);
    });
    nav.after(panel);
    return panel;
}

/**
 * 🐻 ギミック 1: スクロール進捗ゲージの上を歩くクマ
 */
function initWalkingBear(host) {
    // 既存コンテナがない場合、DOMに動的追加
    let container = document.getElementById('bear-scroll-container');
    let wrapper = document.getElementById('walking-bear-wrapper');

    if (!container) {
        container = document.createElement('div');
        container.id = 'bear-scroll-container';
        container.innerHTML = '<div id="bear-scroll-bar"></div>';
        host.appendChild(container);
    }

    if (!wrapper) {
        wrapper = document.createElement('div');
        wrapper.id = 'walking-bear-wrapper';
        wrapper.innerHTML = `
            <svg viewBox="0 0 62 42" class="walking-bear-svg" aria-hidden="true">
                <!-- 🐻 尻尾（左側・背中） -->
                <ellipse cx="9" cy="27" rx="5" ry="4" fill="#F0DFC8" />
                <ellipse cx="9" cy="27" rx="3" ry="2.5" fill="#FFFDFA" opacity="0.8" />
                <!-- 🐻 胴体 -->
                <g class="walking-bear-body">
                    <ellipse cx="31" cy="27" rx="16" ry="10" fill="#E2C7A9" />
                    <!-- 頭（右側） -->
                    <circle cx="48" cy="20" r="10" fill="#E2C7A9" />
                    <!-- 耳（左） -->
                    <circle cx="41" cy="11" r="5" fill="#E2C7A9" />
                    <circle cx="41" cy="11" r="2.5" fill="#F4CDD5" />
                    <!-- 耳（右） -->
                    <circle cx="53" cy="10" r="5" fill="#E2C7A9" />
                    <circle cx="53" cy="10" r="2.5" fill="#F4CDD5" />
                    <!-- マズル（口元の白い部分） -->
                    <ellipse cx="55" cy="23" rx="5" ry="3.5" fill="#FFFDFA" opacity="0.9" />
                    <!-- 鼻 -->
                    <ellipse cx="57" cy="21.5" rx="1.8" ry="1.3" fill="#4A3A31" />
                    <!-- 目 -->
                    <circle cx="49" cy="16" r="2" fill="#4A3A31" />
                    <circle cx="49.8" cy="15.2" r="0.6" fill="white" />
                </g>
                <!-- 🐾 足（左右） -->
                <rect class="walking-bear-leg-left" x="21" y="33" width="7" height="8" rx="3.5" fill="#D3B492" />
                <rect class="walking-bear-leg-right" x="35" y="33" width="7" height="8" rx="3.5" fill="#D3B492" />
            </svg>
        `;
        host.appendChild(wrapper);
    }

    const scrollBar = document.getElementById('bear-scroll-bar');
    let scrollTimeout = null;

    const updateScrollProgress = () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollHeight > 0 ? Math.min(1, Math.max(0, scrollTop / scrollHeight)) : 0;
        const percentage = progress * 100;

        if (scrollBar) {
            scrollBar.style.width = `${percentage}%`;
        }
        if (wrapper) {
            wrapper.style.left = "clamp(14px, " + percentage + "%, calc(100% - 14px))";
            wrapper.classList.add('is-scrolling');
        }

        // スクロール停止検知
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            if (wrapper) {
                wrapper.classList.remove('is-scrolling');
            }
        }, 150);
    };

    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
}

/**
 * 🐻 ギミック 2: マウスカーソルを目で追うクマ
 */
function initFollowBear() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const followBears = document.querySelectorAll('.follow-bear-svg');
    if (followBears.length === 0) return;

    window.addEventListener('pointermove', (event) => {
        followBears.forEach(svg => {
            const pupils = svg.querySelectorAll('.follow-bear-pupil');
            if (pupils.length === 0) return;

            const box = svg.getBoundingClientRect();
            const centerX = box.left + box.width / 2;
            const centerY = box.top + box.height / 2;

            const dx = event.clientX - centerX;
            const dy = event.clientY - centerY;
            const dist = Math.hypot(dx, dy) || 1;
            // 目の動きを控えめ(最大1.6px)にして優しく自然に動かす
            const reach = Math.min(1, dist / 300) * 1.6;

            const pupilX = (dx / dist) * reach;
            const pupilY = (dy / dist) * reach;

            pupils.forEach(pupil => {
                pupil.style.transform = `translate(${pupilX}px, ${pupilY}px)`;
            });
        });
    }, { passive: true });
}

// ダイアログの外側だけを一時的に操作対象から外す。
function focusPanel(panel, first, onDismiss) {
    const muted = [];
    for (let el = panel; el && el !== document.body; el = el.parentElement) {
        for (const sibling of el.parentElement.children) {
            if (sibling !== el && !sibling.inert && !sibling.matches('script, style, link')) {
                sibling.inert = true;
                muted.push(sibling);
            }
        }
    }
    panel.inert = false;
    panel.setAttribute('aria-modal', 'true');
    first.focus({ preventScroll: true });
    // 表示開始時に visibility が切り替わるブラウザでも最初の操作先を確保する。
    if (!panel.contains(document.activeElement)) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!panel.inert && !panel.contains(document.activeElement)) first.focus({ preventScroll: true });
        }));
    }
    const onKey = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            onDismiss();
        } else if (event.key === 'Tab') {
            const stops = [...panel.querySelectorAll('button:not(:disabled), a[href]')]
                .filter(el => el.getClientRects().length && el.tabIndex >= 0);
            const start = stops[0], end = stops[stops.length - 1];
            if (event.shiftKey ? document.activeElement === start : document.activeElement === end) {
                event.preventDefault();
                (event.shiftKey ? end : start).focus();
            }
        }
    };
    document.addEventListener('keydown', onKey);
    return () => {
        document.removeEventListener('keydown', onKey);
        panel.inert = true;
        panel.removeAttribute('aria-modal');
        muted.forEach(el => { el.inert = false; });
    };
}

function focusDestination(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) {
        el.tabIndex = -1;
        el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
    }
    el.focus({ preventScroll: true });
}
