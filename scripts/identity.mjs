import {readFile} from 'node:fs/promises';

// Keep the offline build and the browser header on the same local vector master.
export async function readGameShell() {
  const [shell, regular, compact] = await Promise.all(
    ['src/shell.html', 'src/assets/brand/emblem.svg', 'src/assets/brand/emblem-small.svg']
      .map(file => readFile(file, 'utf8'))
  );
  function drawing(source) {
    const pattern = /^<svg\b[^>]*viewBox="0 0 120 120"[^>]*>([\s\S]+)<\/svg>\s*$/;
    const result = source.match(pattern);
    if (!result || /<(?!\/?(?:g|rect|circle|path|ellipse)\b)|\bon\w+\s*=|url\s*\(|href\s*=/i.test(result[1])) {
      throw new Error('Expected a self-contained local emblem');
    }
    // Repeated placements must not create duplicate SVG ids.
    return result[1].replace(/ (?:id|inkscape:label|inkscape:groupmode)="[^"]*"/g, '');
  }
  if (!shell.includes('<!-- STUDIO_MARK')) throw new Error('Missing game emblem placement');
  // The tab keeps its contrast on both light and dark browser chrome.
  const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<rect width="120" height="120" fill="#f3ecdc"/>' + drawing(compact) + '</svg>';
  const iconUrl = 'data:image/svg+xml;base64,' + Buffer.from(icon).toString('base64');
  const link = '<link rel="icon" type="image/svg+xml" href="' + iconUrl + '">';
  return shell.replace('<!-- STUDIO_ICON -->', link).replace(/<!-- STUDIO_MARK(_SMALL)? -->/g, (_, small) => drawing(small ? compact : regular));
}
