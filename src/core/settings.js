export const DEFAULTS = {
  enabled: true,
  season: '',          // empty until the user chooses
  mode: 'dim',         // what to do with non-matching items: 'dim' | 'hide'
  strictness: 'normal',// 'strict' | 'normal' | 'loose'
  unknown: 'show',     // items we couldn't read a colour for: 'show' | 'dim'
  images: true,        // analyse product photos when no swatch/name colour was found
};
