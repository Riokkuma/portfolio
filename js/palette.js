// The card link stays separate so an accidental colour tap never moves the page.
(() => {
    const palette = document.querySelector('#palette');
    const buttons = [...palette.querySelectorAll('.pigment')];
    const cards = [...document.querySelectorAll('#projects .piece')];
    const names = ['Robot', 'UX design', 'Beauty SNS', 'Campus', 'Creative'];
    const open = palette.querySelector('#pick-title');
    const mirror = palette.querySelector('.mirror-caption');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    if (cards.length !== buttons.length || cards.length !== names.length) return;
    let current = buttons.findIndex(button => button.ariaPressed === 'true');
    let pulse;
    function choose(index) {
        const next = (index + buttons.length) % buttons.length;
        if (next === current) return;
        current = next;
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === next)));
        mirror.textContent = names[next];
        open.setAttribute('href', '#' + cards[next].id);
        open.querySelector('.sample-no').textContent = String(next + 1).padStart(2, '0');
        open.querySelector('.shade-title').textContent = buttons[next].getAttribute('aria-label');
        pulse?.cancel();
        if (!reduce.matches && open.animate) {
            pulse = open.animate([{transform:'scale(.98)'}, {transform:'scale(1)'}], {duration:185, easing:'ease-out'});
        }
    }
    buttons.forEach((button, i) => {
        button.addEventListener('click', () => choose(i));
        button.addEventListener('keydown', e => {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
            const move = {ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:buttons.length-1};
            if (!Object.hasOwn(move, e.key)) return;
            e.preventDefault();
            choose(move[e.key]);
            buttons[current].focus({preventScroll:true});
        });
    });
    palette.querySelectorAll('.step-shade').forEach((btn,i) => {
        btn.addEventListener('click', () => choose(current + (i ? 1 : -1)));
    });
    palette.querySelectorAll('.d-list a').forEach((a,i) => a.addEventListener('click', () => choose(i)));
    cards.forEach((card,i) => {
        card.querySelector('.to-colors').addEventListener('click', e => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
            choose(i);
            requestAnimationFrame(() => buttons[current].focus({preventScroll:true}));
        });
    });
})();