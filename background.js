// Fundo animado da Ficha Shinobi: folhas caindo devagar, girando ao vento.
// Algumas folhas usam a cor do elemento ativo (variável CSS --ac, definida em js/ficha.js).
// Leve de propósito: pausa com a aba escondida, poucas folhas
// e fica parado para quem pede menos movimento no sistema.
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = document.createElement('canvas');
    canvas.id = 'bg-stars';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');

    const VERDES = ['#6B8E4E', '#7FA35C', '#5A7A3F', '#94B56B'];
    let width = 0, height = 0, leaves = [], rafId = null;
    let accent = '#F47B20';

    function readAccent() {
        accent = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#F47B20';
    }
    readAccent();
    new MutationObserver(readAccent).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });

    function makeLeaf(randomY) {
        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -20,
            size: 7 + Math.random() * 9,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.02,
            vy: 0.25 + Math.random() * 0.45,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.006 + Math.random() * 0.01,
            colored: Math.random() < 0.25,
            cor: VERDES[(Math.random() * VERDES.length) | 0]
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.min(40, Math.round((width * height) / 40000));
        leaves = Array.from({ length: count }, () => makeLeaf(true));
        if (reduceMotion) draw();
    }

    function drawLeaf(l) {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(l.sway)));
        const s = l.size;
        ctx.fillStyle = l.colored ? accent : l.cor;
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(-s * 0.2, -s * 0.75, s, 0);
        ctx.quadraticCurveTo(-s * 0.2, s * 0.75, -s, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(28,26,23,0.25)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-s * 1.25, 0);
        ctx.lineTo(s * 0.85, 0);
        ctx.stroke();
        ctx.restore();
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        for (const l of leaves) {
            if (!reduceMotion) {
                l.sway += l.swaySpeed;
                l.x += Math.sin(l.sway) * 0.6 + 0.15;
                l.y += l.vy;
                l.rot += l.vr;
                if (l.y > height + 20) Object.assign(l, makeLeaf(false));
                if (l.x > width + 20) l.x = -20;
            }
            drawLeaf(l);
        }
    }

    function loop() {
        draw();
        rafId = requestAnimationFrame(loop);
    }

    function start() {
        if (reduceMotion || rafId !== null) return;
        rafId = requestAnimationFrame(loop);
    }

    function stop() {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    resize();
    start();
})();
