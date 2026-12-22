// ===================================================================
// КОНФИГУРАЦИЯ ПРИЛОЖЕНИЯ
// ===================================================================
const THEMES = [
    { key: 'terrorism',    name: 'Терроризм/экстремизм',          short: 'Терроризм/экстремизм', color: '#8e44ad' },
    { key: 'homelessness', name: 'Беспризорность/правонарушения', short: 'Правонарушения',       color: '#a05252' },
    { key: 'suicide',      name: 'Суицидальное поведение',        short: 'Суицид. поведение',    color: '#c0392b' },
    { key: 'substances',   name: 'Психоактивные вещества',        short: 'ПАВ',                  color: '#e67e22' },
    { key: 'cyber',        name: 'Сфера кибербезопасности',       short: 'Кибербезопасность',    color: '#b7950b' }
];

const monthKeys = ['jan','feb','march','april','may','june','july','august','september','october','november','december'];
const monthLabels = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const fullMonthNames = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

const CHART_CONFIG = { maxBarHeight: 200, globalMax: 250, animationDuration: 1.2, stepTime: 18, totalSteps: 50 };
const CAROUSEL_CONFIG = { initialMonth: 'jan' };

// ===================================================================
// АВТОРИЗАЦИЯ (статичная)
// ===================================================================
const AUTH_CONFIG = {
    user: 'udm',
    pass: 'udm2026',
    adminPass: 'admin2026'   // пароль для входа в админку
};

// ===================================================================
// ТЕРРИТОРИИ
// ===================================================================
const IZHEVSK_DISTRICTS = ['Leninsky', 'Ustinovsky', 'Pervomaisky', 'Industrialny', 'Oktyabrskiy'];

const DISTRICTS = [
    { id: "Alnashsky", name: "Алнашский район" },
    { id: "Balezinsky", name: "Балезинский район" },
    { id: "Vavozhsky", name: "Вавожский район" },
    { id: "Votkinsky", name: "Воткинский район" },
    { id: "Glazovsky", name: "Глазовский район" },
    { id: "Grakhovsky", name: "Граховский район" },
    { id: "Debessky", name: "Дебёсский район" },
    { id: "Zavyalovsky", name: "Завьяловский район" },
    { id: "Igrinsky", name: "Игринский район" },
    { id: "Izhevsk", name: "Ижевск" },
    { id: "Kambarsky", name: "Камбарский район" },
    { id: "Karakulinsky", name: "Каракулинский район" },
    { id: "Kezsky", name: "Кезский район" },
    { id: "Kiznersky", name: "Кизнерский район" },
    { id: "Kiyasovsky", name: "Киясовский район" },
    { id: "Krasnogorsky", name: "Красногорский район" },
    { id: "Malopurginsky", name: "Малопургинский район" },
    { id: "Mozhginsky", name: "Можгинский район" },
    { id: "Sarapulsky", name: "Сарапульский район" },
    { id: "Seltinsky", name: "Селтинский район" },
    { id: "Syumsinsky", name: "Сюмсинский район" },
    { id: "Uvinsky", name: "Увинский район" },
    { id: "Sharkansky", name: "Шарканский район" },
    { id: "Yukamensky", name: "Юкаменский район" },
    { id: "YakshurBodyinsky", name: "Якшур-Бодьинский район" },
    { id: "Yarsky", name: "Ярский район" },
    { id: "Leninsky", name: "Ижевск · Ленинский район" },
    { id: "Ustinovsky", name: "Ижевск · Устиновский район" },
    { id: "Pervomaisky", name: "Ижевск · Первомайский район" },
    { id: "Industrialny", name: "Ижевск · Индустриальный район" },
    { id: "Oktyabrskiy", name: "Ижевск · Октябрьский район" }
];
