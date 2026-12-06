/**
 * Calc — Smart Mobile Calculator
 * Original JavaScript Engine
 */

class Engine {
    static fact(value) {
        if (!Number.isInteger(value) || value < 0 || value > 170) return NaN;
        let result = 1;
        for (let n = 2; n <= value; n++) result *= n;
        return result;
    }

    static compute(raw) {
        if (typeof raw !== 'string' || raw.length > 500) return null;
        const expression = raw.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        const tokens = expression.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|sin|cos|tan|sqrt|log|ln|abs|[πe+*/^%()!\-]/gi) || [];
        if (tokens.join('') !== expression) return null;
        const functions = new Map(Object.entries({
            sin: Math.sin, cos: Math.cos, tan: Math.tan,
            sqrt: Math.sqrt, log: Math.log10, ln: Math.log, abs: Math.abs,
        }));
        let cursor = 0;
        const peek = () => tokens[cursor];
        const take = (token) => peek() === token && Boolean(tokens[cursor++]);
        const close = () => {
            // Preserve the UI's automatic closing for unfinished parentheses.
            if (!take(')') && cursor < tokens.length) throw new Error('Expected a closing parenthesis');
        };

        function primary() {
            if (take('(')) {
                const result = sum();
                close();
                return result;
            }
            const token = tokens[cursor++];
            if (token === 'π') return Math.PI;
            if (token === 'e') return Math.E;
            if (functions.has(token)) {
                if (!take('(')) throw new Error('Expected function parentheses');
                const result = functions.get(token)(sum());
                close();
                return result;
            }
            if (token && /^[.\d]/.test(token)) return Number(token);
            throw new Error('Expected a number');
        }
        function power() {
            let value = primary();
            while (peek() === '!' || peek() === '%') value = take('!') ? Engine.fact(value) : (cursor++, value / 100);
            return take('^') ? value ** unary() : value;
        }
        function unary() {
            if (take('-')) return -unary();
            if (take('+')) return unary();
            return power();
        }
        function product() {
            let value = unary();
            for (;;) {
                if (take('*')) value *= unary();
                else if (take('/')) value /= unary();
                else if (peek() && (/^[\d.(πe]/.test(peek()) || functions.has(peek()))) value *= unary();
                else return value;
            }
        }
        function sum() {
            let value = product();
            for (;;) {
                if (take('+')) value += product();
                else if (take('-')) value -= product();
                else return value;
            }
        }
        try {
            const value = sum();
            return cursor === tokens.length && Number.isFinite(value) ? Number(value.toPrecision(12)) : null;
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
            const saved = JSON.parse(localStorage.getItem('calc_hist'));
            return Array.isArray(saved) ? saved.filter(item => typeof item?.expr === 'string' && Number.isFinite(item.result)) : [];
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
            '+':'+','-':'-','*':'*','/':'/','(':  '(', ')':')','.':'.','%':'%', '^':'^', '!':'!'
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
        const list = this._dom.histList;
        list.replaceChildren();
        if (this.history.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            empty.textContent = 'No calculations yet.';
            list.append(empty);
            return;
        }
        this.history.forEach((item, i) => {
            const button = document.createElement('button');
            button.className = 'history-item';
            button.setAttribute('aria-label', `Reuse: ${item.expr} = ${item.result}`);
            button.addEventListener('click', () => this._useHistory(i));
            const expression = document.createElement('div');
            expression.className = 'hist-expr';
            expression.textContent = item.expr;
            const result = document.createElement('div');
            result.className = 'hist-result';
            result.textContent = `= ${item.result}`;
            button.append(expression, result);
            list.append(button);
        });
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
