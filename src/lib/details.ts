// Voltio's facts (src/content/details.yaml), with the links made from them.
import { getEntry } from 'astro:content';

const entry = await getEntry('details', 'voltio');
if (!entry) throw new Error('Missing "voltio" in src/content/details.yaml');

export const details = entry.data;

/** The phone number with the country code: 073-913 36 13 becomes +46739133613. */
export const phoneNumber = `+46${details.phone.replace(/\D/g, '').replace(/^0/, '')}`;
export const telHref = `tel:${phoneNumber}`;
export const mailHref = `mailto:${details.email}`;
