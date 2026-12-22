// ===================================================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ===================================================================
function getLevelByValue(value) {
    if (value <= 3) return 'low';
    if (value <= 6) return 'medium';
    return 'high';
}

function getColorByLevel(level) {
    switch (level) {
        case 'low':    return '#2ecc71';
        case 'medium': return '#f1c40f';
        case 'high':   return '#e74c3c';
        default:       return '#ffffff';
    }
}

function getLevelName(level) {
    switch (level) {
        case 'low':    return 'Низкий';
        case 'medium': return 'Средний';
        case 'high':   return 'Высокий';
        default:       return '—';
    }
}

function getMonthName(monthKey) {
    const names = { jan: 'Январь', feb: 'Февраль', march: 'Март', april: 'Апрель', may: 'Май', june: 'Июнь', first: 'Первое полугодие', july: 'Июль', august: 'Август', september: 'Сентябрь', october: 'Октябрь', november: 'Ноябрь', december: 'Декабрь' };
    return names[monthKey] || monthKey;
}

// Вспомогательная функция: умный подсчет по Ижевску
// Если в ключе 'Izhevsk' есть данные, берет их. Если нет — суммирует 5 районов города.
function getIzhevskTotal(themeKey, monthsToSum, dataObj) {
    dataObj = dataObj || DISTRICT_THEME_DATA;
    const izhevskDistricts = ['Leninsky', 'Ustinovsky', 'Pervomaisky', 'Industrialny', 'Oktyabrskiy'];
    let districtSum = 0;

    izhevskDistricts.forEach(d => {
        const row = dataObj[d];
        if (row && row[themeKey]) {
            monthsToSum.forEach(idx => {
                if (row[themeKey][idx]) districtSum += row[themeKey][idx];
            });
        }
    });

    let directSum = 0;
    const izh = dataObj['Izhevsk'];
    if (izh && izh[themeKey]) {
        monthsToSum.forEach(idx => {
            if (izh[themeKey][idx]) directSum += izh[themeKey][idx];
        });
    }

    // Если в самом Ижевске есть данные — берём их, иначе сумму его районов.
    return directSum > 0 ? directSum : districtSum;
}

function monthsForMonthKey(monthKey) {
    if (monthKey === 'first') return [0, 1, 2, 3, 4, 5];
    const idx = monthKeys.indexOf(monthKey);
    return idx !== -1 ? [idx] : [];
}

// Суммирование по региону для произвольного объекта данных (год)
function getTotalForThemeIn(dataObj, themeKey, monthKey) {
    const monthsToSum = monthsForMonthKey(monthKey);
    const izhevskDistricts = ['Leninsky', 'Ustinovsky', 'Pervomaisky', 'Industrialny', 'Oktyabrskiy'];
    let sum = 0;

    for (const d in dataObj) {
        if (d === 'Izhevsk' || izhevskDistricts.includes(d)) continue;
        const row = dataObj[d];
        if (row && row[themeKey]) {
            monthsToSum.forEach(idx => {
                if (row[themeKey][idx]) sum += row[themeKey][idx];
            });
        }
    }

    sum += getIzhevskTotal(themeKey, monthsToSum, dataObj);
    return sum;
}

function getTotalForTheme(themeKey, monthKey) {
    return getTotalForThemeIn(DISTRICT_THEME_DATA, themeKey, monthKey);
}

// ===================================================================
// КАРУСЕЛЬ МЕСЯЦЕВ
// ===================================================================
function centerSelectedMonth(trackElement, activeChip, containerElement) {
    if (!trackElement || !activeChip || !containerElement) return;
    const containerRect = containerElement.getBoundingClientRect();
    const chipRect = activeChip.getBoundingClientRect();
    let currentTranslateX = 0;
    const transform = trackElement.style.transform;
    if (transform && transform !== 'none') {
        const match = transform.match(/translateX\(([^)]+)px\)/);
        if (match) currentTranslateX = parseFloat(match[1]);
    }
    const delta = (containerRect.left + containerRect.width / 2) - (chipRect.left + chipRect.width / 2);
    const newTranslateX = currentTranslateX + delta;
    const trackWidth = trackElement.scrollWidth;
    const containerWidth = containerRect.width;
    const minTranslate = -(trackWidth - containerWidth);
    const clampedTranslate = Math.max(minTranslate, Math.min(0, newTranslateX));
    trackElement.style.transform = `translateX(${clampedTranslate}px)`;
}

function initCarousel(trackId, initialMonth, onMonthChange) {
    const track = document.getElementById(trackId);
    if (!track) return null;
    const chips = track.querySelectorAll('.month-chip');
    const container = track.closest('.month-carousel-mask');
    chips.forEach(chip => { if (chip.dataset.month === initialMonth) chip.classList.add('active-month'); });

    function setMonth(monthKey) {
        if (monthKey === initialMonth) return;
        initialMonth = monthKey;
        chips.forEach(chip => {
            if (chip.dataset.month === monthKey) chip.classList.add('active-month');
            else chip.classList.remove('active-month');
        });
        const activeChip = track.querySelector('.month-chip.active-month');
        if (activeChip && container) centerSelectedMonth(track, activeChip, container);
        if (onMonthChange) onMonthChange(monthKey);
    }

    chips.forEach(chip => chip.addEventListener('click', () => setMonth(chip.dataset.month)));
    setTimeout(() => {
        const activeChip = track.querySelector('.month-chip.active-month');
        if (activeChip && container) centerSelectedMonth(track, activeChip, container);
    }, 100);
    window.addEventListener('resize', () => {
        const activeChip = track.querySelector('.month-chip.active-month');
        if (activeChip && container) centerSelectedMonth(track, activeChip, container);
    });
    return { setMonth };
}

// ===================================================================
// ГЛОБАЛЬНОЕ СОСТОЯНИЕ
// ===================================================================
let activeThemes = []; 
let currentChartMonth = 'jan';
let currentHeatmapMonth = 'jan';
let animationStarted = false;
let isZoomedToIzhevsk = false;
let currentTooltip = null;

// ===================================================================
// ГИСТОГРАММА
// ===================================================================
const bars = [0, 1, 2, 3, 4].map(i => ({
    el: document.getElementById('bar' + (i + 1)),
    valueEl: document.getElementById('value' + (i + 1)),
    prevEl: document.getElementById('prevBar' + (i + 1)),
    prevValueEl: document.getElementById('prevValue' + (i + 1)),
    index: i,
    interval: null
}));

function animateBars(monthKey) {
    const compareOn = window.isCompareMode ? window.isCompareMode() : false;
    const prevData = compareOn && window.getPrevYearData ? window.getPrevYearData() : null;

    const chartEl = document.getElementById('chart');
    if (chartEl) chartEl.classList.toggle('compare', compareOn);
    const legendEl = document.getElementById('compareLegend');
    if (legendEl) legendEl.classList.toggle('visible', compareOn);

    let maxOverall = 1;
    bars.forEach(item => {
        const key = THEMES[item.index].key;
        const total = getTotalForTheme(key, monthKey);
        if (total > maxOverall) maxOverall = total;
        if (prevData) {
            const prevTotal = getTotalForThemeIn(prevData, key, monthKey);
            if (prevTotal > maxOverall) maxOverall = prevTotal;
        }
    });

    bars.forEach((item, idx) => {
        const themeKey = THEMES[item.index].key;
        const targetNumber = getTotalForTheme(themeKey, monthKey);
        let targetHeight = (targetNumber / maxOverall) * 200;
        if (targetHeight < 10) targetHeight = 10;

        if (item.el) {
            item.el.style.transition = `height ${CHART_CONFIG.animationDuration}s cubic-bezier(0.22, 0.97, 0.36, 1.05)`;
            setTimeout(() => { item.el.style.height = `${targetHeight}px`; }, idx * 120);
        }

        if (item.valueEl) {
            if (item.interval) clearInterval(item.interval);
            let current = 0;
            const increment = targetNumber / CHART_CONFIG.totalSteps;
            item.valueEl.textContent = '0';
            item.valueEl.classList.remove('show');
            const interval = setInterval(() => {
                current += increment;
                if (current >= targetNumber) {
                    item.valueEl.textContent = Math.round(targetNumber);
                    clearInterval(interval);
                    item.valueEl.classList.add('show');
                    item.interval = null;
                } else {
                    item.valueEl.textContent = Math.floor(current);
                    item.valueEl.classList.add('show');
                }
            }, CHART_CONFIG.stepTime + idx * 8);
            item.interval = interval;
        }

        // прошлогодний столбец (виден только в режиме сравнения)
        if (item.prevEl) {
            const prevTotal = prevData ? getTotalForThemeIn(prevData, themeKey, monthKey) : 0;
            let prevHeight = (prevTotal / maxOverall) * 200;
            if (prevHeight < 10) prevHeight = 10;
            item.prevEl.style.transition = `height ${CHART_CONFIG.animationDuration}s cubic-bezier(0.22, 0.97, 0.36, 1.05)`;
            setTimeout(() => { item.prevEl.style.height = `${prevHeight}px`; }, idx * 120 + 60);
            if (item.prevValueEl) {
                item.prevValueEl.textContent = prevData ? String(prevTotal) : '—';
                item.prevValueEl.classList.add('show');
            }
        }
    });
}

function initBarClickHandlers() {
    document.querySelectorAll('.bar-wrapper').forEach(wrapper => {
        wrapper.addEventListener('click', () => {
            const themeIndex = parseInt(wrapper.dataset.theme);
            const barEl = wrapper.querySelector('.bar');
            
            if (activeThemes.includes(themeIndex)) {
                activeThemes = activeThemes.filter(i => i !== themeIndex);
                barEl.classList.remove('active');
            } else {
                activeThemes.push(themeIndex);
                barEl.classList.add('active');
            }
            
            drawLineChart();
            if (!isZoomedToIzhevsk) recolorDistricts(currentHeatmapMonth);
            else recolorIzhevskDistricts(currentHeatmapMonth);
        });
    });
}

// ===================================================================
// ЛИНЕЙНЫЙ ГРАФИК
// ===================================================================
const lineCanvas = document.getElementById('lineChartCanvas');
const lineCtx = lineCanvas ? lineCanvas.getContext('2d') : null;
let chartGeometry = null;

function drawLineChart() {
    if (!lineCanvas || !lineCtx) return;

    const container = lineCanvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(320, Math.min(container.clientWidth - 40, 900));
    const height = 400;

    lineCanvas.width = width * dpr;
    lineCanvas.height = height * dpr;
    lineCanvas.style.width = width + 'px';
    lineCanvas.style.height = height + 'px';

    const ctx = lineCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 40, bottom: 40, left: 46, right: 22 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Если ничего не выбрано — рисуем заглушку с авто-переносом
    if (activeThemes.length === 0) {
        ctx.fillStyle = '#3a2c3f';
        const fontSize = width < 400 ? 14 : 16;
        ctx.font = `500 ${fontSize}px Montserrat, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const msg = 'Выберите тематику в блоке «Показатели», чтобы увидеть динамику';
        const maxLineWidth = width - 40;
        const lineHeight = fontSize * 1.5;
        
        const words = msg.split(' ');
        let lines = [];
        let currentLine = words[0];

        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const wordWidth = ctx.measureText(currentLine + " " + word).width;
            if (wordWidth < maxLineWidth) {
                currentLine += " " + word;
            } else {
                lines.push(currentLine);
                currentLine = word;
            }
        }
        lines.push(currentLine);

        let startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
        for (let i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], width / 2, startY + i * lineHeight);
        }
        
        document.getElementById('dynamicLegend').innerHTML = '';
        return;
    }

    const series = activeThemes.map(themeIdx => {
        const theme = THEMES[themeIdx];
        const values = monthKeys.map(mKey => getTotalForTheme(theme.key, mKey));
        return { key: theme.key, name: theme.name, color: theme.color, values };
    });

    let rawMax = 0;
    series.forEach(s => s.values.forEach(v => { if (v > rawMax) rawMax = v; }));
    const maxVal = rawMax > 0 ? rawMax * 1.2 : 10;

    const steps = 5;
    ctx.font = '11px Montserrat, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= steps; i++) {
        const y = padding.top + chartHeight - (i / steps) * chartHeight;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(60, 50, 70, 0.15)';
        ctx.lineWidth = 1;
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillStyle = '#3a2c3f';
        ctx.fillText(Math.round((i / steps) * maxVal), padding.left - 8, y);
    }

    const xStep = chartWidth / (monthKeys.length - 1);
    const monthX = monthKeys.map((_, i) => padding.left + i * xStep);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#3a2c3f';
    ctx.font = (width < 560 ? '10px' : '13px') + ' Montserrat, sans-serif';
    monthLabels.forEach((label, i) => ctx.fillText(label, monthX[i], height - padding.bottom + 8));

    series.forEach(s => {
        const pts = s.values.map((v, i) => ({
            x: monthX[i],
            y: padding.top + chartHeight - (v / maxVal) * chartHeight
        }));

        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.stroke();

        pts.forEach((p, i) => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });
    });

    chartGeometry = { padding, width, height, chartWidth, chartHeight, xStep, monthX, series };
    updateLegend();
}

function updateLegend() {
    const legend = document.getElementById('dynamicLegend');
    if (activeThemes.length === 0) {
        legend.innerHTML = '';
        return;
    }
    legend.innerHTML = activeThemes.map(idx => {
        const t = THEMES[idx];
        return `<div class="chart-legend-item"><span class="chart-legend-dot" style="background:${t.color}"></span>${t.name}</div>`;
    }).join('');
}

// ===================================================================
// КАРТА И ТУЛТИПЫ
// ===================================================================
function getDistrictValueForSelectedThemes(districtData, monthKey) {
    let monthsToSum = [];
    if (monthKey === 'first') {
        monthsToSum = [0, 1, 2, 3, 4, 5];
    } else {
        const idx = monthKeys.indexOf(monthKey);
        if (idx !== -1) monthsToSum = [idx];
    }

    let themesToSum = activeThemes.length > 0 ? activeThemes : [0, 1, 2, 3, 4];
    let sum = 0;
    
    themesToSum.forEach(themeIdx => {
        const key = THEMES[themeIdx].key;
        if (districtData[key]) {
            monthsToSum.forEach(idx => {
                if (districtData[key][idx]) sum += districtData[key][idx];
            });
        }
    });
    return sum;
}

function recolorDistricts(month) {
    const izhevskDistrictsIds = ['Leninsky', 'Ustinovsky', 'Pervomaisky', 'Industrialny', 'Oktyabrskiy'];
    
    let monthsToSum = [];
    if (month === 'first') monthsToSum = [0, 1, 2, 3, 4, 5];
    else { const idx = monthKeys.indexOf(month); if (idx !== -1) monthsToSum = [idx]; }

    let themesToSum = activeThemes.length > 0 ? activeThemes : [0, 1, 2, 3, 4];

    for (const [dId, data] of Object.entries(DISTRICT_THEME_DATA)) {
        // Пропускаем районы Ижевска, так как на главной карте их нет (есть только сам город)
        if (izhevskDistrictsIds.includes(dId)) continue;
        
        let val = 0;

        // Если это сам Ижевск, считаем его по нашей новой логике
        if (dId === 'Izhevsk') {
            themesToSum.forEach(themeIdx => {
                const key = THEMES[themeIdx].key;
                val += getIzhevskTotal(key, monthsToSum);
            });
        } else {
            // Для остальных районов Удмуртии
            val = getDistrictValueForSelectedThemes(data, month);
        }

        const path = document.querySelector(`#udmurtiaMap g[id="${dId}"] path`);
        if (path) path.style.fill = getColorByLevel(getLevelByValue(val));
    }
}

function recolorIzhevskDistricts(month) {
    for (const [dId, data] of Object.entries(DISTRICT_THEME_DATA)) {
        if (!['Leninsky', 'Ustinovsky', 'Pervomaisky', 'Industrialny', 'Oktyabrskiy'].includes(dId)) continue;
        const val = getDistrictValueForSelectedThemes(data, month);
        const path = document.querySelector(`#izhevskMap path[id="${dId}"]`);
        if (path) path.style.fill = getColorByLevel(getLevelByValue(val));
    }
}

function showTooltip(districtId, event, isIzhevskMap = false) {
    const data = DISTRICT_THEME_DATA[districtId];
    if (!data) return;

    if (currentTooltip) currentTooltip.remove();

    let monthsToSum = [];
    if (currentHeatmapMonth === 'first') {
        monthsToSum = [0, 1, 2, 3, 4, 5];
    } else {
        const idx = monthKeys.indexOf(currentHeatmapMonth);
        if (idx !== -1) monthsToSum = [idx];
    }

    let htmlRows = '';
    let total = 0;
    let themesToShow = activeThemes.length > 0 ? activeThemes : [0, 1, 2, 3, 4];

    themesToShow.forEach(themeIdx => {
        const t = THEMES[themeIdx];
        let val = 0;
        if (data[t.key]) {
            monthsToSum.forEach(idx => {
                if (data[t.key][idx]) val += data[t.key][idx];
            });
        }
        total += val;
        htmlRows += `<div class="tooltip-row" style="color:${t.color}"><span>● ${t.short}:</span><span>${val}</span></div>`;
    });

    const level = getLevelByValue(total);
    const levelColor = getColorByLevel(level);
    const levelName = getLevelName(level);
    
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.innerHTML = `
        <div class="tooltip-title">${data.name}</div>
        <div class="tooltip-row">
            <span>Уровень:</span>
            <span style="color:${levelColor}; font-weight:700;">${levelName}</span>
        </div>
        <div class="tooltip-divider"></div>
        ${htmlRows}
        <div class="tooltip-divider"></div>
        <div class="tooltip-row" style="color:#fff; font-weight:bold;">
            <span>Итого:</span>
            <span>${total}</span>
        </div>
    `;

    document.body.appendChild(tooltip);

    let x = event.clientX + 15;
    let y = event.clientY - 10;
    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';

    const rect = tooltip.getBoundingClientRect();
    if (rect.right > window.innerWidth) tooltip.style.left = (event.clientX - rect.width - 10) + 'px';
    if (rect.bottom > window.innerHeight) tooltip.style.top = (event.clientY - rect.height - 10) + 'px';

    currentTooltip = tooltip;
}

function initUdmurtiaMapHandlers() {
    const districts = document.querySelectorAll('#udmurtiaMap g[id]');
    districts.forEach(district => {
        const districtId = district.id;
        const path = district.querySelector('path');
        if (path && districtId !== 'Izhevsk') {
            path.classList.add('district');
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                if (DISTRICT_THEME_DATA[districtId]) {
                    showTooltip(districtId, e, false);
                    districts.forEach(d => d.classList.remove('selected'));
                    district.classList.add('selected');
                }
            });
        } else if (path && districtId === 'Izhevsk') {
            path.classList.add('district');
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                zoomToIzhevsk(document.getElementById('mapWrapper'), document.getElementById('backButton'));
            });
        }
    });
}

function zoomToIzhevsk(mapWrapper, backButton) {
    if (isZoomedToIzhevsk) return;
    mapWrapper.classList.add('zooming');

    setTimeout(() => {
        mapWrapper.innerHTML = IZHEVSK_MAP_SVG;
        isZoomedToIzhevsk = true;
        backButton.classList.add('show');
        mapWrapper.classList.remove('zooming');

        recolorIzhevskDistricts(currentHeatmapMonth);

        const izhevskPaths = mapWrapper.querySelectorAll('path');
        izhevskPaths.forEach(path => {
            path.classList.add('district');
            const districtId = path.id;
            
            path.addEventListener('click', (e) => {
                e.stopPropagation();
                if (DISTRICT_THEME_DATA[districtId]) {
                    showTooltip(districtId, e, true);
                    izhevskPaths.forEach(p => p.classList.remove('selected'));
                    path.classList.add('selected');
                }
            });
            path.addEventListener('mouseenter', () => { path.style.filter = 'brightness(0.95)'; });
            path.addEventListener('mouseleave', () => { path.style.filter = ''; });
        });
    }, 300);
}

function resetToFullMap(mapWrapper, backButton) {
    if (!isZoomedToIzhevsk) return;
    mapWrapper.classList.add('zooming');

    setTimeout(() => {
        mapWrapper.innerHTML = UDMURTIA_MAP_SVG;
        isZoomedToIzhevsk = false;
        backButton.classList.remove('show');
        mapWrapper.classList.remove('zooming');

        initUdmurtiaMapHandlers();
        recolorDistricts(currentHeatmapMonth);
    }, 300);
}

// ===================================================================
// ИНИЦИАЛИЗАЦИЯ
// ===================================================================
function initScrollTrigger() {
    const indicatorsSection = document.getElementById('indicators-section');
    if (!indicatorsSection) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !animationStarted) {
                animationStarted = true;
                setTimeout(() => animateBars(currentChartMonth), 300);
                observer.unobserve(indicatorsSection);
            }
        });
    }, { threshold: 0.3 });
    observer.observe(indicatorsSection);
}

function initBottomMenuScroll() {
    const bottomMenu = document.getElementById('bottomMenu');
    if (!bottomMenu) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { if (entry.isIntersecting) bottomMenu.classList.add('visible'); });
    }, { threshold: 0.1 });
    observer.observe(bottomMenu);
}

function initYearSelector() {
    const track = document.getElementById('yearTrack');
    if (!track) return;
    const years = AppStore.listYears();
    track.innerHTML = years.map(y =>
        `<div class="year-chip${y === AppStore.currentYear ? ' active-year' : ''}" data-year="${y}">${y}</div>`
    ).join('');

    track.querySelectorAll('.year-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const y = Number(chip.dataset.year);
            if (y === AppStore.currentYear) return;
            AppStore.setYear(y);
            track.querySelectorAll('.year-chip').forEach(c =>
                c.classList.toggle('active-year', Number(c.dataset.year) === AppStore.currentYear));
            onYearChange();
        });
    });
}

function updateCompareHint() {
    const hint = document.getElementById('compareHint');
    if (!hint) return;
    if (AppStore.isCompareMode()) {
        hint.textContent = ``;
    } else if (AppStore.currentYear === AppStore.minYear()) {
        hint.textContent = '';
    } else {
        hint.textContent = '';
    }
}

function onYearChange() {
    updateCompareHint();
    if (!isZoomedToIzhevsk) recolorDistricts(currentHeatmapMonth);
    else recolorIzhevskDistricts(currentHeatmapMonth);
    if (animationStarted) animateBars(currentChartMonth);
    drawLineChart();
}

document.addEventListener('DOMContentLoaded', async function() {
    await AppStore.ready;

    initYearSelector();
    updateCompareHint();

    initCarousel('chartMonthTrack', CAROUSEL_CONFIG.initialMonth, (month) => {
        currentChartMonth = month;
        if (animationStarted) animateBars(month);
    });

    initCarousel('heatmapMonthTrack', CAROUSEL_CONFIG.initialMonth, (month) => {
        currentHeatmapMonth = month;
        if (!isZoomedToIzhevsk) recolorDistricts(month);
        else recolorIzhevskDistricts(month);
    });

    initBarClickHandlers();

    drawLineChart();
    window.addEventListener('resize', drawLineChart);

    setTimeout(() => {
        const mapWrapper = document.getElementById('mapWrapper');
        if (mapWrapper) {
            mapWrapper.innerHTML = UDMURTIA_MAP_SVG;
            initUdmurtiaMapHandlers();
            recolorDistricts(currentHeatmapMonth);
        }
    }, 100);

    document.getElementById('backButton').addEventListener('click', () => {
        resetToFullMap(document.getElementById('mapWrapper'), document.getElementById('backButton'));
    });

    initScrollTrigger();
    initBottomMenuScroll();
    document.querySelector('.main-container').style.opacity = '1';

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.district')) {
            if (currentTooltip) { currentTooltip.remove(); currentTooltip = null; }
        }
    });
});
