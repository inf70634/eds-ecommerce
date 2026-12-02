import { SHEETS } from '../constants.js';
import { fetchSheet } from '../utils.js';

export default async function getArticles() {
  const rows = await fetchSheet(SHEETS.articles);
  const articles = [];
  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error(`Article row ${rowNumber} is invalid.`);
    }
    if (Object.values(row).every((value) => !String(value ?? '').trim())) return;

    const title = String(row.title || '').trim();
    const source = String(row.source || '').trim();
    if (!title || !source) {
      throw new Error(`Article row ${rowNumber} needs a title and source.`);
    }

    let url;
    try {
      url = new URL(String(row.url || '').trim());
    } catch (error) {
      throw new Error(`Article row ${rowNumber} needs a valid HTTPS URL.`);
    }
    if (url.protocol !== 'https:' || url.username || url.password) {
      throw new Error(`Article row ${rowNumber} needs a HTTPS URL without login details.`);
    }

    const date = String(row.date || '').trim();
    if (date) {
      const parsed = new Date(`${date}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime())
        || parsed.toISOString().slice(0, 10) !== date) {
        throw new Error(`Article row ${rowNumber} needs a date in YYYY-MM-DD format.`);
      }
    }
    articles.push({
      title,
      source,
      url: url.href,
      date,
      description: String(row.description || '').trim(),
    });
  });
  return articles.sort((a, b) => b.date.localeCompare(a.date));
}
