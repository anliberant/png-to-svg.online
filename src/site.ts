/** Who makes the site. Google Play needs the name and the contact on the privacy page. */
export const developer = 'Anton Liberant';
export const developerUrl = 'https://github.com/anliberant';
export const contact = 'support@png-to-svg.online';

/**
 * Where the code of this site can be downloaded, for a link in the footer. The license asks
 * for one when a changed copy runs as a website.
 */
export const source = 'https://github.com/anliberant/png-to-svg.online';

/** The company that serves the site, for the privacy page. */
export const host = {
	name: 'GitHub Pages',
	privacy: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
};

/**
 * The paid AI redraw, a separate service that the converter links to. An empty address
 * removes everything about it from the site. The price is only shown here.
 */
export const redraw = {
	url: import.meta.env?.PUBLIC_REDRAW_URL ?? 'https://ai.png-to-svg.online/',
	credits: 10,
	price: '$4.99',
};

/** The converter pages. All but the first are in English only. */
export const converters = [
	{ path: '/', name: 'PNG to SVG', about: 'The main converter, with every setting at its default.' },
	{ path: '/png-to-dxf/', name: 'PNG to DXF', about: 'Outlines in millimeters for laser cutters, CNC and CAD.' },
	{ path: '/svg-for-cricut/', name: 'SVG for Cricut', about: 'Few colors and no overlaps, ready to cut from vinyl.' },
	{ path: '/centerline-trace/', name: 'Centerline trace', about: 'One line per pen stroke, for plotters, pens and engraving.' },
	{ path: '/jpg-to-svg/', name: 'JPG to SVG', about: 'Clean shapes from a JPG, without its noise.' },
	{ path: '/webp-to-svg/', name: 'WebP to SVG', about: 'For pictures saved from websites. Transparency stays.' },
];
