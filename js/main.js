document.addEventListener('DOMContentLoaded', () => {
    const elementsToAnimate = document.querySelectorAll(
        '.hero-grid > div, .media-frame, .metric-item, .section-header, .card, .team-card, .leader-card, .staff-card, .member-card, .spec-table, .simulator, .exam-wrapper, .status-card, .timeline-item, .log-entry, .log-filters, footer'
    );

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, {
        root: null,
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.08
    });

    elementsToAnimate.forEach((el) => {
        el.classList.add('reveal');

        if (
            el.classList.contains('card') ||
            el.classList.contains('metric-item') ||
            el.classList.contains('team-card') ||
            el.classList.contains('leader-card') ||
            el.classList.contains('staff-card') ||
            el.classList.contains('status-card') ||
            el.classList.contains('timeline-item') ||
            el.classList.contains('log-entry')
        ) {
            const siblingIndex = Array.from(el.parentElement.children).indexOf(el);
            el.style.transitionDelay = `${siblingIndex * 0.1}s`;
        }

        observer.observe(el);
    });
});

function runTest() {
    const output = document.getElementById('console-output');
    if (!output) return;

    const logs = [
        '[JARVIS // ALERT] Зафиксирован звон стекла на 4 парте. Координаты переданы Краснолицему.',
        '[INTERCEPTED] Попытка скрытно пронести чекун провалена. Пеленг Ушастого: 99.9%.',
        '[WARNING // SHOWER] Обнаружен шум воды. Главный шутер Александро Жук уже выехал в сектор.',
        '[USHI-LOG] Сигнал с задних рядов ИСиП перехвачен. Хокаге пойзоныч выдвинулся на точку.',
        '[JARVIS // FILTER] Отговорка «я просто помыться выходил» отклонена. Статус: НЕАТТЕСТАЦИЯ.'
    ];

    output.style.opacity = '0.4';
    output.textContent = '[SCANNING] Анализ акустического спектра серверной...';

    setTimeout(() => {
        const randomLog = logs[Math.floor(Math.random() * logs.length)];
        output.textContent = randomLog;
        output.style.opacity = '1';
    }, 320);
}


// Logs filter
document.addEventListener('DOMContentLoaded', () => {
    const filterButtons = document.querySelectorAll('[data-filter]');
    const logEntries = document.querySelectorAll('.log-entry[data-type]');
    if (!filterButtons.length || !logEntries.length) return;

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
            logEntries.forEach((entry) => {
                const type = entry.getAttribute('data-type');
                const visible = filter === 'all' || type === filter;
                entry.classList.toggle('is-hidden', !visible);
            });
        });
    });
});


// Wash counter joke
document.addEventListener('DOMContentLoaded', () => {
    const el = document.getElementById('wash-counter');
    if (!el) return;
    setInterval(() => {
        if (Math.random() < 0.35) {
            el.textContent = '1';
            setTimeout(() => { el.textContent = '0'; }, 1200);
        }
    }, 5000);
});
