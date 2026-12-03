export const FONTS: [string, string][] = [
  ['Roboto', '400;700'], ['Inter', '400;700'], ['Open Sans', '400;700'], ['Poppins', '400;700'], ['Lato', '400;700'],
  ['Montserrat', '400;700'], ['Oswald', '400;700'], ['Playfair Display', '400;700'], ['Merriweather', '400;700'],
  ['Lobster', '400'], ['Pacifico', '400'], ['Noto Sans Bengali', '400;700'], ['Hind Siliguri', '400;700'],
];
export const FONT_NAMES = FONTS.map((f) => f[0]);
export const fontsHref =
  'https://fonts.googleapis.com/css2?' + FONTS.map(([n, w]) => `family=${n.replace(/ /g, '+')}:wght@${w}`).join('&') + '&display=swap';
