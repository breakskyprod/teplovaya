// ===================================================================
// ХРАНИЛИЩЕ ДАННЫХ
// Единственный источник правды: data/data.json (лежит рядом с приложением).
// Его же читает админка и записывает обратно — поэтому править можно на любой ОС,
// а все сборки (Win/mac/Linux) подтянут одно и то же.
// ===================================================================

// Глобал, который использует main.js (переопределяется при смене года)
var DISTRICT_THEME_DATA = {};

window.AppStore = (function () {
    const DB = { version: 1, years: {} };
    let currentYear = null;

    function isElectron() {
        return !!(window.electronAPI && window.electronAPI.readData);
    }

    async function loadFromSource() {
        if (isElectron()) {
            return await window.electronAPI.readData();
        }
        const res = await fetch('data/data.json?ts=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error('data.json: ' + res.status);
        return await res.json();
    }

    async function saveToSource(db) {
        if (isElectron()) {
            await window.electronAPI.writeData(db);
            return 'file';
        }
        // в браузере — отдаём файл на скачивание
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'data.json';
        a.click();
        URL.revokeObjectURL(a.href);
        return 'download';
    }

    function listYears() {
        return Object.keys(DB.years).map(Number).sort((a, b) => a - b);
    }

    function minYear() {
        const y = listYears();
        return y.length ? y[0] : null;
    }

    function setYear(year) {
        year = Number(year);
        if (!DB.years[year]) return false;
        currentYear = year;
        DISTRICT_THEME_DATA = DB.years[year];
        return true;
    }

    function hasPrevYear() {
        return currentYear !== null && !!DB.years[currentYear - 1];
    }

    function getPrevYearData() {
        return hasPrevYear() ? DB.years[currentYear - 1] : null;
    }

    // сравнение включаем только для годов ПОСЛЕ первого (для 2026 не с чем сравнивать)
    function isCompareMode() {
        return currentYear !== null && currentYear > minYear() && hasPrevYear();
    }

    function ensureYear(year) {
        year = Number(year);
        if (!DB.years[year]) {
            const blank = {};
            DISTRICTS.forEach(d => {
                blank[d.id] = {
                    name: d.name,
                    terrorism:    Array(12).fill(0),
                    homelessness: Array(12).fill(0),
                    suicide:      Array(12).fill(0),
                    substances:   Array(12).fill(0),
                    cyber:        Array(12).fill(0)
                };
            });
            DB.years[year] = blank;
        }
        return DB.years[year];
    }

    async function save() {
        DB.updatedAt = new Date().toISOString();
        return await saveToSource(DB);
    }

    const ready = (async function init() {
        try {
            const db = await loadFromSource();
            Object.assign(DB, db);
            if (!DB.years || typeof DB.years !== 'object') DB.years = {};
            const years = listYears();
            if (years.length) setYear(years[years.length - 1]);
        } catch (e) {
            console.error('Не удалось загрузить data.json', e);
        }
        window.dispatchEvent(new CustomEvent('store-ready'));
    })();

    return {
        ready,
        get db() { return DB; },
        get currentYear() { return currentYear; },
        listYears, minYear, setYear,
        hasPrevYear, getPrevYearData, isCompareMode,
        ensureYear, save,
        isElectron
    };
})();

// удобные обёртки для main.js
window.isCompareMode = () => AppStore.isCompareMode();
window.getPrevYearData = () => AppStore.getPrevYearData();
