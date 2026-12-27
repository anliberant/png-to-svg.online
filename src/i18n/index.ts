import type { Messages } from './en';

interface Language {
	code: string;
	name: string;
	/** For <html lang>, when it says more than the code. */
	tag?: string;
	rtl?: boolean;
	/** The site fonts lack its letters. global.css has the same list. */
	systemFont?: boolean;
}
/** English is at `/`, every other language at `/<code>/`. The order is the order in the menu. */
export const languages: Language[] = [
	{ code: 'en', name: 'English' },
	{ code: 'de', name: 'Deutsch' },
	{ code: 'es', name: 'Español' },
	{ code: 'fr', name: 'Français' },
	{ code: 'id', name: 'Bahasa Indonesia' },
	{ code: 'it', name: 'Italiano' },
	{ code: 'nl', name: 'Nederlands' },
	{ code: 'pl', name: 'Polski' },
	{ code: 'pt', name: 'Português', tag: 'pt-BR' },
	{ code: 'tr', name: 'Türkçe' },
	{ code: 'vi', name: 'Tiếng Việt', systemFont: true },
	{ code: 'ru', name: 'Русский', systemFont: true },
	{ code: 'ar', name: 'العربية', rtl: true, systemFont: true },
	{ code: 'hi', name: 'हिन्दी', systemFont: true },
	{ code: 'ja', name: '日本語', systemFont: true },
	{ code: 'ko', name: '한국어', systemFont: true },
	{ code: 'zh', name: '简体中文', tag: 'zh-Hans', systemFont: true },
];

export const homePath = (code: string) => (code === 'en' ? '/' : `/${code}/`);

const files = import.meta.glob<Messages>('./*.ts', { eager: true, import: 'default' });
export const messages = (code: string) => files[`./${code}.ts`];

/** Puts values into the {braces} of a message. */
export const fill = (text: string, values: Record<string, string | number>) =>
	text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
