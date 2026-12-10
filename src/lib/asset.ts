/** Cesta k súboru v /public s ohľadom na basePath (GitHub Pages: /zapis-na-prax). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const asset = (p: string) => BASE + p;
