/**
 * Calc — Smart Mobile Calculator
 * Original JavaScript Engine
 */

class Engine {
    /** Sanitize and transform a human-typed expression into evaluable JS */
    static prepare(input) {
        let s = input
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/π/g, 'Math.PI')
            .replace(/\be\b/g, 'Math.E')
            .replace(/%/g, '/100');

        // Implicit multiplication: 2( → 2*(
        s = s.replace(/(\d)([a-zA-Z(])/g, '$1*$2');
        s = s.replace(/([a-zA-Z)])(\d)/g, '$1*$2');

        const fnMap = {
            sin: 'Math.sin', cos: 'Math.cos', tan: 'Math.tan',
            sqrt: 'Math.sqrt', log: 'Math.log10', ln: 'Math.log',
            abs: 'Math.abs'
        };
        for (const [k, v] of Object.entries(fnMap)) {
            s = s.replace(new RegExp(`\\b${k}\\b(?=\\()`, 'g'), v);
        }

        // Factorial: 5! → Engine.fact(5)
        s = s.replace(/(\d+)!/g, 'Engine.fact($1)');

        // Power: ^ → **
        s = s.replace(/\^/g, '**');

        return s;
    }

    static fact(n) {
        if (n < 0 || !Number.isInteger(n)) return NaN;
        if (n <= 1) return 1;
        let r = 1;
        for (let i = 2; i <= n; i++) r *= i;
        return r;
    }

    static compute(raw) {
        try {
            let s = this.prepare(raw);

            // Auto-close unmatched parentheses
            const open = (s.match(/\(/g) || []).length;
            const close = (s.match(/\)/g) || []).length;
            s += ')'.repeat(Math.max(0, open - close));

            /* eslint-disable-next-line no-new-func */
            const val = new Function(`return (${s})`)();
            if (typeof val !== 'number' || isNaN(val) || !isFinite(val)) return null;

            // Return clean number
            return parseFloat(parseFloat(val.toPrecision(12)).toString());
        } catch {
            return null;
        }
    }
}

/* =============================================
   Calc App Controller
   ============================================= */
class Calc {
    constructor() {
        this.expr = '';
        this.memory = parseFloat(localStorage.getItem('calc_mem')) || 0;
        this.history = this._loadHistory();
        this.themeIndex = parseInt(localStorage.getItem('calc_theme')) || 0;
        this.themes = ['theme-dark', 'theme-light', 'theme-amoled'];

        this._dom = {
            result:    document.getElementById('result-line'),
            preview:   document.getElementById('expr-preview'),
            clock:     document.getElementById('live-time'),
            memBadge:  document.getElementById('mem-flag'),
            drawer:    document.getElementById('history-hub'),
            histList:  document.getElementById('history-list'),
            overlay:   document.getElementById('drawer-overlay'),
            bootScreen: document.getElementById('boot-screen'),
        };

        this._init();
    }

    _loadHistory() {
        try {
            return JSON.parse(localStorage.getItem('calc_hist')) || [];
        } catch {
            return [];
        }
    }

    _init() {
        this._applyTheme();
        this._refreshMemBadge();
        this._renderHistory();
        this._bindEvents();
        this._startClock();

        // Hide boot screen after short delay
        setTimeout(() => {
            this._dom.bootScreen.classList.add('hidden');
        }, 900);
    }

    _startClock() {
        const update = () => {
            const now = new Date();
            this._dom.clock.textContent = now.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
        };
        update();
        setInterval(update, 10000);
    }

    _bindEvents() {
        // Keypad buttons
        document.querySelectorAll('.key').forEach(btn => {
            btn.addEventListener('click', e => {
                this._ripple(btn, e);
                this._handleKey(btn.dataset.val, btn.dataset.action);
            });
        });

        // Scientific row
        document.querySelectorAll('.sci-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                this._ripple(btn, e);
                this._handleKey(btn.dataset.val);
            });
        });

        // Memory strip
        document.querySelectorAll('.mem-btn').forEach(btn => {
            btn.addEventListener('click', () => this._handleMem(btn.dataset.action));
        });

        // History drawer controls
        document.getElementById('btn-history').addEventListener('click', () => this._openDrawer());
        document.getElementById('close-history').addEventListener('click', () => this._closeDrawer());
        document.getElementById('drawer-overlay').addEventListener('click', () => this._closeDrawer());
        document.getElementById('clear-history').addEventListener('click', () => this._clearHistory());

        // Theme toggle
        document.getElementById('btn-theme').addEventListener('click', () => this._nextTheme());

        // Keyboard support
        window.addEventListener('keydown', e => this._onKeyboard(e));
    }

    _ripple(btn, event) {
        const r = document.createElement('span');
        r.classList.add('ripple-effect');
        const rect = btn.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        r.style.left = `${x}px`;
        r.style.top = `${y}px`;
        btn.appendChild(r);
        r.addEventListener('animationend', () => r.remove());
    }

    _onKeyboard(e) {
        const map = {
            '0':'0','1':'1','2':'2','3':'3','4':'4',
            '5':'5','6':'6','7':'7','8':'8','9':'9',
            '+':'+','-':'-','*':'*','/':'/','(':  '(', ')':')','.':'.','%':'%'
        };
        if (map[e.key]) { this._handleKey(map[e.key]); return; }
        if (e.key === 'Enter') this._handleKey(null, 'calc');
        if (e.key === 'Backspace') this._handleKey(null, 'delete');
        if (e.key === 'Escape') this._handleKey(null, 'clear');
    }

    _handleKey(val, action) {
        if (action === 'clear') {
            this.expr = '';
        } else if (action === 'delete') {
            this.expr = this.expr.slice(0, -1);
        } else if (action === 'calc') {
            if (!this.expr.trim()) return;
            const answer = Engine.compute(this.expr);
            if (answer !== null) {
                this._addToHistory(this.expr, answer);
                this.expr = String(answer);
            } else {
                this._flashError();
                return;
            }
        } else if (val) {
            this.expr += val;
        }
        this._render();
    }

    _handleMem(action) {
        const currentNum = parseFloat(this._dom.result.textContent) || 0;
        switch (action) {
            case 'mc':      this.memory = 0; break;
            case 'mr':      this.expr = String(this.memory); break;
            case 'ms':      this.memory = currentNum; break;
            case 'm-plus':  this.memory += currentNum; break;
            case 'm-minus': this.memory -= currentNum; break;
        }
        localStorage.setItem('calc_mem', this.memory);
        this._refreshMemBadge();
        this._render();
    }

    _render() {
        let display = this.expr || '0';

        // Scientific notation for very large/small numbers
        if (!isNaN(display) && display.length > 12) {
            const n = parseFloat(display);
            if (Math.abs(n) > 1e12 || (Math.abs(n) < 1e-6 && n !== 0)) {
                display = n.toExponential(5);
            } else {
                display = display.slice(0, 12);
            }
        }

        this._dom.result.textContent = display;
        this._dom.preview.textContent = this.expr;

        // Responsive font size
        const len = display.length;
        if (len > 14) {
            this._dom.result.style.fontSize = 'clamp(1.4rem, 5vw, 2rem)';
        } else if (len > 9) {
            this._dom.result.style.fontSize = 'clamp(1.8rem, 7vw, 2.8rem)';
        } else {
            this._dom.result.style.fontSize = '';
        }
    }

    _flashError() {
        this._dom.result.textContent = 'Error';
        this._dom.result.style.color = '#ff6b6b';
        this.expr = '';
        setTimeout(() => {
            this._dom.result.style.color = '';
            this._render();
        }, 900);
    }

    _refreshMemBadge() {
        if (this.memory !== 0) {
            this._dom.memBadge.classList.add('active');
        } else {
            this._dom.memBadge.classList.remove('active');
        }
    }

    // ---- History ----
    _addToHistory(expr, result) {
        this.history.unshift({ expr, result });
        if (this.history.length > 60) this.history.pop();
        localStorage.setItem('calc_hist', JSON.stringify(this.history));
        this._renderHistory();
    }

    _renderHistory() {
        if (this.history.length === 0) {
            this._dom.histList.innerHTML = '<div class="empty-state">No calculations yet.</div>';
            return;
        }
        this._dom.histList.innerHTML = this.history.map((item, i) => `
            <button class="history-item" onclick="window.calc._useHistory(${i})" aria-label="Reuse: ${item.expr} = ${item.result}">
                <div class="hist-expr">${this._escapeHTML(item.expr)}</div>
                <div class="hist-result">= ${item.result}</div>
            </button>
        `).join('');
    }

    _escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    _useHistory(index) {
        const item = this.history[index];
        if (!item) return;
        this.expr = String(item.result);
        this._render();
        this._closeDrawer();
    }

    _clearHistory() {
        this.history = [];
        localStorage.removeItem('calc_hist');
        this._renderHistory();
    }

    // ---- Drawer ----
    _openDrawer() {
        this._dom.drawer.classList.add('open');
        this._dom.drawer.setAttribute('aria-hidden', 'false');
        this._dom.overlay.classList.add('visible');
    }

    _closeDrawer() {
        this._dom.drawer.classList.remove('open');
        this._dom.drawer.setAttribute('aria-hidden', 'true');
        this._dom.overlay.classList.remove('visible');
    }

    // ---- Theme ----
    _nextTheme() {
        document.body.classList.remove(this.themes[this.themeIndex]);
        this.themeIndex = (this.themeIndex + 1) % this.themes.length;
        this._applyTheme();
        localStorage.setItem('calc_theme', this.themeIndex);
    }

    _applyTheme() {
        document.body.classList.add(this.themes[this.themeIndex]);
    }
}

// Bootstrap
document.addEventListener('DOMContentLoaded', () => {
    window.calc = new Calc();
});
