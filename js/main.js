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


const USHI_BALANCE_KEY = 'ushi_burmalda_balance';
const USHI_DEFAULT_BALANCE = 10;

window.ushiBank = {
    get() {
        const v = parseInt(localStorage.getItem(USHI_BALANCE_KEY), 10);
        return Number.isFinite(v) && v >= 0 ? v : USHI_DEFAULT_BALANCE;
    },
    set(amount) {
        const safe = Math.max(0, Math.floor(Number(amount) || 0));
        localStorage.setItem(USHI_BALANCE_KEY, String(safe));
        this.renderBadge();
        return safe;
    },
    add(delta) {
        return this.set(this.get() + delta);
    },
    renderBadge() {
        const badge = document.getElementById('nav-chekun-count');
        if (badge) badge.textContent = String(this.get());
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelector('.nav-links');
    if (navLinks && !document.getElementById('nav-chekun-badge')) {
        const isSubPage = window.location.pathname.includes('/pages/');
        const iconPath = isSubPage ? '../img/chekun.png' : 'img/chekun.png';

        const badge = document.createElement('span');
        badge.id = 'nav-chekun-badge';
        badge.className = 'nav-chekun-badge';
        badge.innerHTML = `
            <span>ЧЕКУНЫ:</span>
            <strong id="nav-chekun-count">0</strong>
            <img src="${iconPath}" alt="Чекун" class="chekun-icon">
        `;
        navLinks.appendChild(badge);
    }
    window.ushiBank.renderBadge();
});

const USHI_LOGS_KEY = 'ushi_live_logs';
const USHI_MAX_LOGS = 25;

window.ushiLogs = {
    getAll() {
        try {
            const raw = JSON.parse(localStorage.getItem(USHI_LOGS_KEY));
            return Array.isArray(raw) ? raw : [];
        } catch (e) {
            return [];
        }
    },
    add(type, title, text, severity = 'MEDIUM') {
        const now = new Date();
        const time = now.toTimeString().slice(0, 8);
        const list = this.getAll();
        list.unshift({
            time,
            type,     
            title,
            text,
            severity   
        });
        if (list.length > USHI_MAX_LOGS) list.length = USHI_MAX_LOGS;
        localStorage.setItem(USHI_LOGS_KEY, JSON.stringify(list));
    },
    clear() {
        localStorage.removeItem(USHI_LOGS_KEY);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const logList = document.getElementById('log-list');
    if (!logList) return;

    const liveLogs = window.ushiLogs.getAll();
    if (!liveLogs.length) return;

    const typeLabels = {
        chekun: { cls: 'type-chekun', label: 'ЧЕКУН' },
        water:  { cls: 'type-water',  label: 'ВОДА' },
        ritual: { cls: 'type-ritual', label: 'ШАМАНСТВО' }
    };

    const sevClasses = {
        HIGH: 'sev-high',
        MEDIUM: 'sev-med',
        LOW: 'sev-low'
    };

    const fragment = document.createDocumentFragment();
    liveLogs.forEach((item) => {
        const t = typeLabels[item.type] || typeLabels.ritual;
        const sevCls = sevClasses[item.severity] || 'sev-med';

        const article = document.createElement('article');
        article.className = 'log-entry live-entry';
        article.setAttribute('data-type', item.type);
                article.innerHTML = `
            <div class="log-time">${item.time}</div>
            <div><span class="incident-type ${t.cls}">${t.label}</span></div>
            <div class="log-msg">
                <h3>${item.title}</h3>
                <p>${item.text}</p>
            </div>
            <div class="log-severity ${sevCls}">${item.severity}</div>
        `;

        fragment.appendChild(article);
    });

    logList.prepend(fragment);

  
    const filtersBar = document.querySelector('.log-filters');
    if (filtersBar && !document.getElementById('btn-clear-logs')) {
        const clearBtn = document.createElement('button');
        clearBtn.id = 'btn-clear-logs';
        clearBtn.className = 'filter-btn';
        clearBtn.style.marginLeft = 'auto';
        clearBtn.textContent = 'ОЧИСТИТЬ LIVE';
        clearBtn.addEventListener('click', () => {
            window.ushiLogs.clear();
            document.querySelectorAll('.live-entry').forEach((el) => el.remove());
            clearBtn.remove();
        });
        filtersBar.appendChild(clearBtn);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const liveLogs = window.ushiLogs.getAll();
    if (!liveLogs.length) return;

    const typeLabels = {
        chekun: { cls: 'type-chekun', label: 'ЧЕКУН' },
        water:  { cls: 'type-water',  label: 'ВОДА' },
        ritual: { cls: 'type-ritual', label: 'ШАМАНСТВО' }
    };

    const sevClasses = {
        HIGH: 'sev-high',
        MEDIUM: 'sev-med',
        LOW: 'sev-low'
    };

    
    const logList = document.getElementById('log-list');
    if (logList) {
        const fragment = document.createDocumentFragment();
        liveLogs.forEach((item) => {
            const t = typeLabels[item.type] || typeLabels.ritual;
            const sevCls = sevClasses[item.severity] || 'sev-med';

            const article = document.createElement('article');
            article.className = 'log-entry live-entry';
            article.setAttribute('data-type', item.type);
            article.innerHTML = `
                <div class="log-time">${item.time}</div>
                <div><span class="incident-type ${t.cls}">${t.label}</span></div>
                <div class="log-msg">
                    <h3>${item.title}</h3>
                    <p>${item.text}</p>
                </div>
                <div class="log-severity ${sevCls}">${item.severity}</div>
            `;
            fragment.appendChild(article);
        });

        logList.prepend(fragment);

        const filtersBar = document.querySelector('.log-filters');
        if (filtersBar && !document.getElementById('btn-clear-logs')) {
            const clearBtn = document.createElement('button');
            clearBtn.id = 'btn-clear-logs';
            clearBtn.className = 'filter-btn';
            clearBtn.style.marginLeft = 'auto';
            clearBtn.textContent = 'ОЧИСТИТЬ LIVE';
            clearBtn.addEventListener('click', () => {
                window.ushiLogs.clear();
                document.querySelectorAll('.live-entry').forEach((el) => el.remove());
                clearBtn.remove();
            });
            filtersBar.appendChild(clearBtn);
        }
    }

    
    const firstIncident = document.querySelector('.incident-card');
    if (firstIncident) {
        const grid = firstIncident.parentElement;
        const recent = liveLogs.slice(0, 4);

        recent.slice().reverse().forEach((item) => {
            const t = typeLabels[item.type] || typeLabels.ritual;
            const card = document.createElement('div');
            card.className = 'card incident-card';
            card.innerHTML = `
                <div class="incident-meta">
                    <span class="incident-type ${t.cls}">${t.label}</span>
                    <span class="incident-time">${item.time.slice(0, 5)}</span>
                </div>
                <h3>${item.title}</h3>
                <p>${item.text}</p>
            `;
            grid.prepend(card);
        });

       
        while (grid.children.length > 4) {
            grid.lastElementChild.remove();
        }

        
        document.querySelectorAll('.status-card').forEach((card) => {
            const label = card.querySelector('.status-card-label');
            if (label && label.textContent.trim() === 'ПОСЛЕДНИЙ ПЕРЕХВАТ') {
                const val = card.querySelector('.status-card-value');
                const note = card.querySelector('.status-card-note');
                if (val) val.textContent = recent[0].time.slice(0, 5);
                if (note) note.textContent = recent[0].title;
            }
        });
    }
});


document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('ushi-terminal')) return;

    const modal = document.createElement('div');
    modal.id = 'ushi-terminal';
    modal.className = 'ushi-terminal hidden';
    modal.innerHTML = `
        <div class="ushi-terminal-window">
            <div class="ushi-terminal-header">
                <span>USHI.HACK // UNIX ДЭМОН SHELL v6.3</span>
                <button type="button" id="ushi-term-close" aria-label="Закрыть">[ESC]</button>
            </div>
            <div class="ushi-terminal-body" id="ushi-term-output">
                <div>[SYSTEM] Соединение с серверной ЮПК установлено.</div>
                <div>Введите <strong>help</strong> для списка доступных ритуалов.</div>
            </div>
            <form class="ushi-terminal-form" id="ushi-term-form">
                <span class="ushi-term-prompt">root@upk-server:~#</span>
                <input type="text" id="ushi-term-input" autocomplete="off" spellcheck="false" placeholder="введите команду...">
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    const output = document.getElementById('ushi-term-output');
    const form = document.getElementById('ushi-term-form');
    const input = document.getElementById('ushi-term-input');
    const closeBtn = document.getElementById('ushi-term-close');

    function printLine(html, cls = '') {
        const line = document.createElement('div');
        if (cls) line.className = cls;
        line.innerHTML = html;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    }

    function toggleTerminal(forceState) {
        const shouldOpen = typeof forceState === 'boolean'
            ? forceState
            : modal.classList.contains('hidden');
        modal.classList.toggle('hidden', !shouldOpen);
        if (shouldOpen) {
            setTimeout(() => input.focus(), 30);
        }
    }

    window.addEventListener('keydown', (e) => {
        if (e.code === 'Backquote') {
            e.preventDefault();
            toggleTerminal();
        } else if (e.code === 'Escape' && !modal.classList.contains('hidden')) {
            toggleTerminal(false);
        }
    });

    const logo = document.querySelector('.logo');
    if (logo) {
        logo.addEventListener('dblclick', (e) => {
            e.preventDefault();
            toggleTerminal(true);
        });
    }

    closeBtn.addEventListener('click', () => toggleTerminal(false));
    modal.addEventListener('click', (e) => {
        if (e.target === modal) toggleTerminal(false);
    });

    const PROMO_KEY = 'ushi_term_promo_used';

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = input.value.trim();
        if (!raw) return;
        input.value = '';

        printLine(`<span class="term-cmd">root@upk-server:~# ${raw.replace(/</g, '&lt;')}</span>`);
        const cmd = raw.toLowerCase();

        if (cmd === 'help') {
            printLine('Доступные команды:');
            printLine('• <strong>status</strong> — сводка по балансу чекунов и датчикам Ушастого');
            printLine('• <strong>demons</strong> — проверить статус 13 демонов UNIX');
            printLine('• <strong>chekun</strong> — запросить секретный донат у Хокаге пойзоныча');
            printLine('• <strong>wash</strong> — попытаться помыться в серверной');
            printLine('• <strong>clear</strong> — очистить экран терминала');
        } else if (cmd === 'status') {
            const bal = window.ushiBank ? window.ushiBank.get() : 0;
            printLine(`[OK] Активный баланс общака: <strong>${bal} чекун.</strong> | Модуль JARVIS: ONLINE`);
        } else if (cmd === 'demons') {
            printLine('[UNIX] Опрос 13 демонов серверной... Все 13/13 на посту. Шаманство стабильно.', 'term-accent');
            if (window.ushiLogs) {
                window.ushiLogs.add(
                    'ritual',
                    'Ручной опрос демонов через консоль',
                    'Оператор проверил состояние 13 демонов UNIX через скрытый терминал. Отклонений нет.',
                    'LOW'
                );
            }
        } else if (cmd === 'chekun') {
            if (localStorage.getItem(PROMO_KEY)) {
                printLine('[DENIED] Краснолицый: «Ты уже забирал долю. Иди лови ушей в EXAM.»', 'term-danger');
            } else {
                localStorage.setItem(PROMO_KEY, '1');
                const newBal = window.ushiBank ? window.ushiBank.add(5) : 5;
                printLine(`[GRANTED] Хокаге пойзоныч подкинул <strong>+5 чекунов</strong>! Текущий баланс: ${newBal}.`, 'term-accent');
                if (window.ushiLogs) {
                    window.ushiLogs.add(
                        'chekun',
                        'Консольный донат: +5 чекунов из резерва',
                        'Активирован протокол снабжения через UNIX Shell. Баланс пополнен на 5 чекун.',
                        'LOW'
                    );
                }
            }
        } else if (cmd === 'wash') {
            printLine('[CRITICAL // JARVIS] Обнаружена попытка водных процедур! Вызов главного шутера...', 'term-danger');
            const washCounter = document.getElementById('wash-counter');
            if (washCounter) washCounter.textContent = '0';
            if (window.ushiLogs) {
                window.ushiLogs.add(
                    'water',
                    'Попытка помыться через терминал — пресечена',
                    'JARVIS заблокировал команду wash. Александро Жук выехал в сектор, счётчик обнулён.',
                    'HIGH'
                );
            }
        } else if (cmd === 'clear') {
            output.innerHTML = '';
        } else {
            printLine(`[ERR] Неизвестная команда «${raw.replace(/</g, '&lt;')}». Введите <strong>help</strong>.`, 'term-danger');
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const navContainer = document.querySelector('.nav-container');
    const navLinks = document.querySelector('.nav-links');
    if (!navContainer || !navLinks || document.getElementById('nav-burger')) return;

    const actions = document.createElement('div');
    actions.className = 'nav-mobile-actions';

    const badge = document.getElementById('nav-chekun-badge');
    if (badge) {
        actions.appendChild(badge);
    }

    const burger = document.createElement('button');
    burger.id = 'nav-burger';
    burger.type = 'button';
    burger.className = 'nav-burger';
    burger.setAttribute('aria-label', 'Открыть меню');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span><span></span>';

    actions.appendChild(burger);
    navContainer.appendChild(actions);

    function closeMenu() {
        navLinks.classList.remove('open');
        burger.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
    }

    burger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = navLinks.classList.toggle('open');
        burger.classList.toggle('active', isOpen);
        burger.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (e) => {
        if (!navContainer.contains(e.target)) {
            closeMenu();
        }
    });
});


document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelector('.nav-links');
    const navContainer = document.querySelector('.nav-container');
    const burger = document.getElementById('nav-burger');
    const terminal = document.getElementById('ushi-terminal');
    const termInput = document.getElementById('ushi-term-input');

    if (!navLinks || !terminal || document.getElementById('nav-mobile-term')) return;

    const termBtn = document.createElement('button');
    termBtn.id = 'nav-mobile-term';
    termBtn.type = 'button';
    termBtn.className = 'nav-mobile-term-btn';
    termBtn.textContent = 'TERMINAL';

    termBtn.addEventListener('click', () => {
        navLinks.classList.remove('open');
        if (burger) {
            burger.classList.remove('active');
            burger.setAttribute('aria-expanded', 'false');
        }
        terminal.classList.remove('hidden');
        setTimeout(() => {
            if (termInput) termInput.focus();
        }, 50);
    });

    navLinks.appendChild(termBtn);
});
