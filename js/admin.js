// ===================================================================
// АДМИНКА: внесение данных по годам
// ===================================================================
(function () {
    const KEY = 'tk_admin_ok';
    let currentYear = null;
    let currentDistrict = null;

    function unlock() {
        document.getElementById('authOverlay').classList.add('hidden');
        document.getElementById('app').classList.remove('locked');
        document.body.classList.remove('no-scroll');
    }

    function lock() {
        document.getElementById('authOverlay').classList.remove('hidden');
        document.getElementById('app').classList.add('locked');
        document.body.classList.add('no-scroll');
    }

    function setStatus(text, isErr) {
        const el = document.getElementById('adminStatus');
        el.textContent = text;
        el.classList.toggle('err', !!isErr);
    }

    function fillYears() {
        const sel = document.getElementById('adminYear');
        const years = AppStore.listYears();
        sel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
        if (currentYear && years.includes(currentYear)) sel.value = currentYear;
        else currentYear = years[years.length - 1];
        sel.value = currentYear;
    }

    function fillDistricts() {
        const sel = document.getElementById('adminDistrict');
        sel.innerHTML = DISTRICTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
        if (currentDistrict) sel.value = currentDistrict;
        else currentDistrict = DISTRICTS[0].id;
    }

    function renderTable() {
        const data = AppStore.ensureYear(currentYear);
        const district = data[currentDistrict] || (data[currentDistrict] = {
            name: (DISTRICTS.find(d => d.id === currentDistrict) || {}).name || currentDistrict,
            terrorism: Array(12).fill(0),
            homelessness: Array(12).fill(0),
            suicide: Array(12).fill(0),
            substances: Array(12).fill(0),
            cyber: Array(12).fill(0)
        });

        const head = document.getElementById('adminHead');
        head.innerHTML = '<th>Тема / месяц</th>' +
            monthLabels.map((m, i) => `<th>${m}</th>`).join('') +
            '<th>Итого</th>';

        const body = document.getElementById('adminBody');
        body.innerHTML = '';

        THEMES.forEach(theme => {
            const tr = document.createElement('tr');
            const tdName = document.createElement('td');
            tdName.textContent = theme.short;
            tdName.style.fontWeight = '600';
            tdName.style.color = theme.color;
            tr.appendChild(tdName);

            const values = district[theme.key] || (district[theme.key] = Array(12).fill(0));

            for (let i = 0; i < 12; i++) {
                const td = document.createElement('td');
                const input = document.createElement('input');
                input.type = 'number';
                input.min = '0';
                input.className = 'admin-input';
                input.value = values[i] ?? 0;
                input.dataset.theme = theme.key;
                input.dataset.month = String(i);
                input.addEventListener('input', () => {
                    const v = parseInt(input.value, 10);
                    values[i] = isNaN(v) || v < 0 ? 0 : v;
                    updateTotalRow(tr, values);
                });
                td.appendChild(input);
                tr.appendChild(td);
            }

            const tdTotal = document.createElement('td');
            tdTotal.className = 'admin-total';
            tdTotal.textContent = values.reduce((a, b) => a + (b || 0), 0);
            tr.appendChild(tdTotal);
            tr.dataset.theme = theme.key;

            body.appendChild(tr);
        });
    }

    function updateTotalRow(tr, values) {
        const totalCell = tr.querySelector('.admin-total');
        if (totalCell) totalCell.textContent = values.reduce((a, b) => a + (b || 0), 0);
    }

    async function save() {
        try {
            const result = await AppStore.save();
            setStatus(result === 'file'
                ? 'Сохранено в data/data.json'
                : 'Файл data.json скачан — положите его в папку data рядом с приложением');
        } catch (e) {
            setStatus('Ошибка сохранения: ' + e.message, true);
        }
    }

    document.addEventListener('DOMContentLoaded', async function () {
        const form = document.getElementById('authForm');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const p = document.getElementById('authPass').value;
            if (p === AUTH_CONFIG.adminPass) {
                sessionStorage.setItem(KEY, '1');
                unlock();
            } else {
                document.getElementById('authError').textContent = 'Неверный пароль';
            }
        });

        if (sessionStorage.getItem(KEY) !== '1') { lock(); return; }
        unlock();

        await AppStore.ready;
        currentYear = AppStore.currentYear;
        fillYears();
        fillDistricts();
        renderTable();

        document.getElementById('adminYear').addEventListener('change', (e) => {
            currentYear = Number(e.target.value);
            renderTable();
            setStatus('');
        });

        document.getElementById('adminDistrict').addEventListener('change', (e) => {
            currentDistrict = e.target.value;
            renderTable();
            setStatus('');
        });

        document.getElementById('addYearBtn').addEventListener('click', () => {
            const y = parseInt(document.getElementById('newYear').value, 10);
            if (!y || y < 2020 || y > 2100) { setStatus('Некорректный год', true); return; }
            AppStore.ensureYear(y);
            currentYear = y;
            fillYears();
            renderTable();
            setStatus(`Год ${y} создан (пустые нули)`);
        });

        document.getElementById('saveBtn').addEventListener('click', save);
    });
})();
