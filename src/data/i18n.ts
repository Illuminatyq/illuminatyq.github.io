import type { Cv, Lab, Lang } from './types';
import { cv as cvRu } from './cv.ru';
import { cv as cvEn } from './cv.en';
import { lab as labRu } from './lab.ru';
import { lab as labEn } from './lab.en';

export const contacts = {
  telegram: 'https://t.me/illumianty',
  telegramLabel: '@illumianty',
  email: 'danya5660@yandex.ru',
  github: 'https://github.com/Illuminatyq',
  setka: 'https://set.ki/account/GifzLYQ',
  jobfitRepo: 'https://github.com/Illuminatyq/jobfit',
  jobfitReport: 'https://illuminatyq.github.io/jobfit/',
  jobfitEval: 'https://illuminatyq.github.io/jobfit/eval/latest.md',
  jobfitActions: 'https://github.com/Illuminatyq/jobfit/actions',
};

export const ui = {
  ru: {
    htmlLang: 'ru',
    title: 'Данил Степанюк · QA Engineer Middle+',
    description: 'Данил Степанюк — QA Engineer Middle+. Web, iOS, Android, Backend API. Интеграции, мобильное тестирование, автоматизация на pytest и Playwright.',
    nav: { cv: 'Резюме', jobfit: 'JobFit', lab: 'QA Lab' },
    switchLang: 'EN',
    switchLangLabel: 'Switch to English',
    theme: 'Переключить тему',
    menu: 'Меню',
    write: 'Написать',
    printCv: 'Сохранить CV в PDF',
    contacts: 'Контакты',
    details: 'Детали',
    skills: 'Навыки',
    summary: 'Обо мне',
    highlights: 'Ключевые кейсы',
    highlightsNote: 'Только то, что могу подтвердить и объяснить на собеседовании',
    experience: 'Опыт работы',
    achievements: 'Результаты',
    duties: 'Обязанности',
    showDuties: 'Показать обязанности',
    hideDuties: 'Скрыть обязанности',
    earlyCareer: 'До QA: телеком и техподдержка',
    projects: 'Проекты',
    openTo: 'Открыт к предложениям по удалённой работе. Быстрее всего отвечаю в Telegram.',
    footer: 'Astro · Tailwind CSS · GitHub Actions',
    toTop: 'Наверх',
    notFoundTitle: 'Страница не найдена',
    notFoundText: 'Такого адреса нет. Возможно, ссылка устарела после переезда сайта на несколько страниц.',
    home: 'На главную',
    labels: { location: 'Локация', format: 'Формат', languages: 'Языки', education: 'Образование', employment: 'Занятость' },
  },
  en: {
    htmlLang: 'en',
    title: 'Danil Stepaniuk · QA Engineer Middle+',
    description: 'Danil Stepaniuk — QA Engineer Middle+. Web, iOS, Android, Backend API. Integrations, mobile testing, automation with pytest and Playwright.',
    nav: { cv: 'CV', jobfit: 'JobFit', lab: 'QA Lab' },
    switchLang: 'RU',
    switchLangLabel: 'Переключить на русский',
    theme: 'Toggle theme',
    menu: 'Menu',
    write: 'Contact',
    printCv: 'Save CV as PDF',
    contacts: 'Contacts',
    details: 'Details',
    skills: 'Skills',
    summary: 'Summary',
    highlights: 'Key cases',
    highlightsNote: 'Only what I can confirm and explain in an interview',
    experience: 'Experience',
    achievements: 'Results',
    duties: 'Responsibilities',
    showDuties: 'Show responsibilities',
    hideDuties: 'Hide responsibilities',
    earlyCareer: 'Before QA: telecom and support',
    projects: 'Projects',
    openTo: 'Open to remote opportunities. Telegram is the fastest way to reach me.',
    footer: 'Astro · Tailwind CSS · GitHub Actions',
    toTop: 'Back to top',
    notFoundTitle: 'Page not found',
    notFoundText: 'This address does not exist. The link may be outdated after the site moved to multiple pages.',
    home: 'Home',
    labels: { location: 'Location', format: 'Format', languages: 'Languages', education: 'Education', employment: 'Employment' },
  },
} as const;

export type Ui = (typeof ui)[Lang];

export const cvBy: Record<Lang, Cv> = { ru: cvRu, en: cvEn };
export const labBy: Record<Lang, Lab> = { ru: labRu, en: labEn };

export const prefix = (lang: Lang) => (lang === 'en' ? '/en' : '');

export const routes = (lang: Lang) => ({
  cv: `${prefix(lang)}/`,
  jobfit: `${prefix(lang)}/projects/jobfit/`,
  lab: `${prefix(lang)}/qa-lab/`,
});

export const altRoute = (lang: Lang, path: string) => {
  if (lang === 'en') return path.replace(/^\/en/, '') || '/';
  return `/en${path}`;
};
