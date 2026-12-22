// ===================================================================
// СТАТИЧНАЯ АВТОРИЗАЦИЯ
// Просто логин/пароль из js/config.js — без шифрования страницы.
// ===================================================================
(function () {
    const KEY = 'tk_auth_ok';

    function unlock() {
        const overlay = document.getElementById('authOverlay');
        const app = document.getElementById('app');
        if (overlay) overlay.classList.add('hidden');
        if (app) app.classList.remove('locked');
        document.body.classList.remove('no-scroll');
    }

    function lock() {
        const overlay = document.getElementById('authOverlay');
        const app = document.getElementById('app');
        if (overlay) overlay.classList.remove('hidden');
        if (app) app.classList.add('locked');
        document.body.classList.add('no-scroll');
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (sessionStorage.getItem(KEY) === '1') {
            unlock();
            return;
        }
        lock();

        const form = document.getElementById('authForm');
        const err = document.getElementById('authError');
        if (!form) return;

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const u = document.getElementById('authUser').value.trim();
            const p = document.getElementById('authPass').value;
            if (u === AUTH_CONFIG.user && p === AUTH_CONFIG.pass) {
                sessionStorage.setItem(KEY, '1');
                if (err) err.textContent = '';
                unlock();
            } else {
                if (err) err.textContent = 'Неверный логин или пароль';
            }
        });
    });

    window.Auth = {
        logout() { sessionStorage.removeItem(KEY); location.reload(); }
    };
})();
