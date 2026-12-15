(() => {
    // 大きさ・歩幅はpx。きらめきは通常何歩ごとに入れるかを指定する。
    const settings = {
        desktop: { size: 22, stride: 91 },
        mobile: { size: 12, stride: 84 },
        sparkleEvery: 9,
        maxVisible: 10,
    };
    const main = document.querySelector('main');
    const hero = main?.querySelector('header');
    if (!hero) return;
    // 美容SNS作品は両方の条件に合うが、同じリンクは一度だけ取得する。
    const goals = [...main.querySelectorAll('[data-paw-goal], :is(#projects, #activities) a.bear-btn')];
    const projectIndex = goals.findIndex(el => el.dataset.pawGoal === 'project');
    const contactIndex = goals.findIndex(el => el.dataset.pawGoal === 'contact');
    if (goals[0]?.dataset.pawGoal !== 'intro' || projectIndex < 0 || contactIndex < 0) return;

    const menu = document.getElementById('mobile-menu');
    if (new URLSearchParams(location.search).get('staticPaws') === 'off') {
        hero.setAttribute('data-hide-static-paws', '');
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!('IntersectionObserver' in window && 'ResizeObserver' in window)) return;

    const trail = document.createElement('div');
    trail.className = 'scroll-paws';
    trail.setAttribute('aria-hidden', 'true');

    // ナビと同じ輪郭。2色の足跡は透明度だけで入れ替える。
    const print = `<svg class="scroll-paw-print" viewBox="0 0 20 20">
        <ellipse cx="10" cy="13" rx="6" ry="5"/>
        <circle cx="3" cy="8" r="2.3"/><circle cx="7" cy="4" r="2.3"/>
        <circle cx="13" cy="4" r="2.3"/><circle cx="17" cy="8" r="2.3"/>
    </svg>`;
    const heart = `<svg class="scroll-paw-heart" viewBox="0 0 20 20">
        <path d="M10 18C8 16 1 11.6 1 6.9C1 1.4 7 0 10 4.8C13 0 19 1.4 19 6.9C19 11.6 12 16 10 18Z"/>
    </svg>`;
    const sparkle = `<svg class="scroll-paw-glint" viewBox="0 0 20 20">
        <path fill="#D6A36C" d="M6 1Q6.8 7 11 7.5Q6.8 8 6 14Q5.2 8 1 7.5Q5.2 7 6 1Z"/>
        <path fill="#D78186" d="M15 0Q15.5 3.5 18 4Q15.5 4.5 15 8Q14.5 4.5 12 4Q14.5 3.5 15 0Z"/>
    </svg>`;

    function makeSlot(isGoal) {
        const node = document.createElement('span');
        node.className = 'scroll-paw';
        node.innerHTML = print + (isGoal ? heart : print) + sparkle;
        if (!isGoal) node.children[1].classList.add('scroll-paw-aged');
        trail.append(node);
        return { node, point: null, light: null };
    }

    // ハートはボタンごとに残す。道中は同じ10枠を循環して使う。
    const hearts = goals.map(() => makeSlot(true));
    const pool = Array.from({ length: settings.maxVisible }, () => makeSlot(false));
    main.append(trail);

    // ホバーや登場アニメーションの移動・拡大を含まない文書座標。
    function bounds(element) {
        let left = 0;
        let top = 0;
        for (let el = element; el; el = el.offsetParent) {
            left += el.offsetLeft;
            top += el.offsetTop;
            if (el !== element) {
                left += el.clientLeft;
                top += el.clientTop;
            }
        }
        return { left, top, right: left + element.offsetWidth, bottom: top + element.offsetHeight };
    }

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const reached = new Set();
    const lit = new Set();
    let route = [];
    let origin;
    let frame = 0;
    let previousY = scrollY;
    let lastLight = -Infinity;
    let inView = false;

    function layout() {
        const mobile = matchMedia('(max-width: 767px)').matches;
        const config = mobile ? settings.mobile : settings.desktop;
        const margin = bounds(hero).left;
        const size = Math.min(config.size, margin - 8);
        const height = innerHeight;
        const stride = clamp(config.stride, height * .09, height * .14);
        const maxScroll = document.documentElement.scrollHeight - height;
        const obstacles = [...main.querySelectorAll(
            'h1, h2, h3, p, a, button, img, .bear-decoration, header .bg-card-bg, header > .float'
        )].map(el => ({
            ...bounds(el),
            // 拡大するリンク、クマ耳、キーボードのフォーカス枠も避ける。
            extra: el.matches('a.hover\\:scale-105') ? Math.ceil(el.offsetWidth * .025) + 6
                : el.matches('a, button') ? 8 : 4,
        }));
        const buttons = goals.map(bounds);
        origin = bounds(trail);
        const points = [];

        function fits(x, y, radius) {
            if (x < radius + 2 || y < radius || x + radius > innerWidth) return false;
            if (x + radius + 3 <= margin) return true;
            return !obstacles.some(b => {
                const gap = radius + b.extra;
                return x > b.left - gap && x < b.right + gap &&
                    y > b.top - gap && y < b.bottom + gap;
            });
        }

        // 余白の中を緩く蛇行。小画面でも文字側への振れ幅を制限する。
        function lane(y) {
            const room = Math.max(0, margin / 2 - size * .55 - 2.5);
            const side = points.length % 2 ? 1 : -1;
            return margin / 2 + Math.min(room, 24) * (.57 * side + .43 * Math.sin(y / 174));
        }

        function add(x, y, at, goal = -1) {
            const edge = lane(y);
            const diameter = goal < 0 ? size : config.size;
            const radius = diameter * .55;
            if (!fits(x, y, radius)) x = edge;
            if (diameter < 10 || !fits(x, y, radius)) return;
            const earliest = points.length ? points[points.length - 1].at + 30 : 1;
            points.push({ x, y, at: clamp(at, earliest, maxScroll), goal, diameter });
        }

        const targets = buttons.map((b, i) => {
            const below = i === 0 && b.left < 34;
            const distance = mobile ? [21, 16, 20] : [36, 23, 36];
            const kind = i === 0 ? 0 : i === contactIndex ? 2 : 1;
            // 連絡ボタンが折り返す幅では濃色パネルの左外側へ。
            const besidePanel = i === contactIndex && b.left < 78;
            let x = b.left - distance[kind];
            if (below) x = b.left + 18;
            if (besidePanel) x = bounds(goals[i].closest('section')).left - 12;
            return {
                x,
                y: below ? b.bottom + 26 : (b.top + b.bottom) / 2,
            };
        });

        // 冒頭は7歩。狭い画面ではボタンの下にも着地できる。
        const intro = targets[0];
        const project = targets[projectIndex];
        const contact = targets[contactIndex];
        const firstStop = Math.max(230, intro.y - height * .76);
        const startY = Math.max(1, firstStop - 6 * stride);
        const wide = buttons[0].left > 380;
        const approach = wide
            ? [[.10, -465], [.24, -370], [.41, -275], [.54, -175], [.71, -91], [.82, -14]]
            : [[0, -490], [0, -395], [0, -300], [0, -208], [.12, -116], [.37, -43]];
        approach.forEach(([fraction, dy], i) => {
            const edge = lane(intro.y + dy);
            add(edge + (intro.x - edge) * fraction, intro.y + dy, startY + (firstStop - startY) * i / 6);
        });
        add(intro.x, intro.y, firstStop, 0);

        // 歩幅を各区間に均等に割り付け、目的地の前後だけ短い弧でつなぐ。
        function walk(from, to, leave, arrive) {
            const start = from.y + leave;
            const end = to.y - arrive;
            const count = Math.max(1, Math.round((end - start) / stride));
            for (let i = 0; i <= count; i++) {
                const y = start + (end - start) * i / count;
                add(lane(y), y, y - height * .76);
            }
        }
        function near(target, fraction, dy, goal = -1) {
            const y = target.y + dy;
            const edge = lane(y);
            add(edge + fraction * (target.x - edge), y, y - height * .76, goal);
        }
        if (wide) {
            near(intro, .67, 65);
            near(intro, .32, 136);
        }
        walk(intro, project, wide ? 212 : stride, stride * 1.65);
        near(project, mobile ? .12 : .40, -stride * .76);
        near(project, 1, 0, projectIndex);
        walk(project, contact, stride, wide ? 315 : stride * 1.65);
        if (wide) {
            near(contact, .08, -205);
            near(contact, .08, -106);
            near(contact, .38, -35);
            near(contact, .71, -6);
        } else {
            near(contact, contact.x > 50 ? .50 : .12, -stride * .76);
        }
        near(contact, 1, 0, contactIndex);

        // 第2回の歩数と経路を基準に、追加のボタンに最も近い一歩と前後だけを曲げる。
        // 先に全着地点を決め、間隔の短いカードでも次のハートを動かさない。
        const stops = [];
        targets.forEach((target, goal) => {
            if (goals[goal].hasAttribute('data-paw-goal')) return;
            let index = -1;
            let nearest = Infinity;
            points.forEach((p, i) => {
                const distance = Math.abs(p.y - target.y);
                if (p.goal < 0 && distance < nearest) {
                    nearest = distance;
                    index = i;
                }
            });
            if (index < 0 || !fits(target.x, target.y, config.size * .55)) return;
            points[index] = {
                ...target, goal, diameter: config.size,
                at: clamp(target.y - height * .76, 1, maxScroll),
            };
            stops.push(index);
        });
        for (const index of stops) {
            const target = points[index];
            for (const side of [-1, 1]) {
                const step = points[index + side];
                if (!step || step.goal >= 0) continue;
                const x = step.x + (target.x - step.x) * (mobile ? .12 : .40);
                const y = target.y + side * stride * .76;
                if (!fits(x, y, step.diameter * .55)) continue;
                step.x = x;
                step.y = y;
                step.at = clamp(y - height * .76, 1, maxScroll);
            }
        }

        route = points.map((p, i) => {
            const next = points[i + 1];
            const direction = next && p.goal < 0
                ? Math.atan2(next.x - p.x, next.y - p.y) * 180 / Math.PI : 0;
            return { ...p, id: i, turn: 180 - direction + (i % 2 ? 13 : -13) };
        });
        trail.style.height = Math.ceil(buttons[contactIndex].bottom - origin.top + 24) + 'px';
        render(true);
    }
    function place(slot, p, fresh, glint) {
        if (slot.point === p) return;
        slot.point = p;
        slot.light?.cancel();
        const el = slot.node;
        if (!p) {
            el.className = 'scroll-paw';
            return;
        }
        el.style.translate = (p.x - origin.left) + 'px ' + (p.y - origin.top) + 'px';
        el.style.setProperty('--paw-size', p.diameter + 'px');
        el.style.setProperty('--paw-turn', p.turn + 'deg');
        el.className = 'scroll-paw is-shown' + (p.goal >= 0 ? ' is-heart' : '') + (fresh ? ' is-new' : '');
        if (!glint) return;
        const dim = { opacity: 0, transform: 'scale(.65)' };
        slot.light = el.querySelector('.scroll-paw-glint').animate([
            dim, { opacity: .95, transform: 'scale(1)', offset: .4 }, dim
        ], { duration: 600, delay: p.goal >= 0 ? 480 : 150, easing: 'ease-in-out' });
        lastLight = performance.now();
    }

    function render(resized = false) {
        const y = scrollY;
        const bottom = y + innerHeight;
        const delta = y - previousY;
        const moving = !resized && delta > 0 && delta < innerHeight * .6;
        const visible = [];
        const active = new Set();
        const now = performance.now();
        const still = reduced.matches || menu?.classList.contains('menu-open');

        for (const p of route) {
            const passed = p.at <= y;
            const fresh = moving && !still && passed && p.at > previousY && p.y > y + 65;
            if (p.goal >= 0) {
                const first = passed && !reached.has(p.goal);
                if (passed) reached.add(p.goal);
                const show = reached.has(p.goal);
                const sparkle = first && fresh && now - lastLight > 1200;
                place(hearts[p.goal], show ? p : null, first && fresh, sparkle);
                if (show && p.y > y && p.y < bottom) visible.push(p);
            } else if (passed && p.y > y - p.diameter && p.y < bottom) {
                visible.push(p);
            }
        }

        // 飛ばした歩は追い掛けない。上に戻ったときは桜色で復元する。
        const recent = visible.slice(-settings.maxVisible);
        for (const p of recent) {
            if (p.goal >= 0) continue;
            const slot = pool[p.id % pool.length];
            const fresh = moving && !still && p.at > previousY;
            const milestone = (p.id + 1) % settings.sparkleEvery === 0;
            const sparkle = fresh && milestone && !lit.has(p.id) && now - lastLight > 1200 &&
                !route.some(q => q.goal >= 0 && Math.abs(q.id - p.id) < 4);
            if (milestone) lit.add(p.id);
            active.add(slot);
            place(slot, p, fresh, sparkle);
        }
        for (const slot of pool) {
            if (!active.has(slot)) place(slot, null);
        }
        previousY = y;
    }

    function schedule() {
        if (frame || !inView || reduced.matches) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            render();
        });
    }

    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
            window.addEventListener('scroll', schedule, { passive: true });
            schedule();
        } else {
            window.removeEventListener('scroll', schedule);
        }
    });
    observer.observe(main);
    const resize = new ResizeObserver(layout);
    resize.observe(main);
    resize.observe(hero);
    goals.forEach(goal => resize.observe(goal));
    window.addEventListener('resize', layout);
    reduced.addEventListener('change', () => {
        for (const slot of [...pool, ...hearts]) slot.light?.cancel();
        layout();
    });
    document.fonts.ready.then(layout);
})();
