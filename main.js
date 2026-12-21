document.addEventListener('DOMContentLoaded', () => {
    const elementsToAnimate = document.querySelectorAll(
        '.hero-grid > div, .media-frame, .metric-item, .section-header, .card, .team-card, .leader-card, .staff-card, .member-card, .exam-wrapper, footer'
    );

    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.08
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, observerOptions);

    elementsToAnimate.forEach((el) => {
        el.classList.add('reveal');

        if (
            el.classList.contains('card') ||
            el.classList.contains('metric-item') ||
            el.classList.contains('team-card') ||
            el.classList.contains('leader-card') ||
            el.classList.contains('staff-card')
        ) {
            const siblingIndex = Array.from(el.parentElement.children).indexOf(el);
            el.style.transitionDelay = `${siblingIndex * 0.1}s`;
        }

        observer.observe(el);
    });
});

document.addEventListener('DOMContentLoaded', function() {
    const elementsToAnimate = document.querySelectorAll(
        '.hero-grid > div, .media-frame, .metric-item, .section-header, .card, .team-card, .leader-card, .staff-card, .member-card, .spec-table, .simulator, .exam-wrapper, footer'
    );

    const observer = new IntersectionObserver(function(entries, obs) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

    elementsToAnimate.forEach(function(el) {
        el.classList.add('reveal');
        if (
            el.classList.contains('card') ||
            el.classList.contains('metric-item') ||
            el.classList.contains('team-card') ||
            el.classList.contains('leader-card') ||
            el.classList.contains('staff-card')
        ) {
            const siblingIndex = Array.from(el.parentElement.children).indexOf(el);
            el.style.transitionDelay = (siblingIndex * 0.1) + 's';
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

    setTimeout(function() {
        const randomLog = logs[Math.floor(Math.random() * logs.length)];
        output.textContent = randomLog;
        output.style.opacity = '1';
    }, 320);
}
