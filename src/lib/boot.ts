/**
 * Inline scripts for the document head. They live outside any client module
 * so the server layout receives plain strings.
 */

/** Skips the intro veil for the rest of the session once it has played. */
export const INTRO_BOOT_SCRIPT = `try{if(sessionStorage.getItem('nakula:intro')){document.documentElement.dataset.intro='seen'}}catch(e){}`;

/**
 * Picks the same language as `detectLang` before the first paint and marks the
 * page, so CSS can hold an Indonesian page back until React has rendered it.
 */
export const LANG_BOOT_SCRIPT = `try{var l=localStorage.getItem('nakula:v1:lang');l=l&&JSON.parse(l);if(l!=='en'&&l!=='id'){var n=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];l='en';for(var i=0;i<n.length;i++){if(/^(id|in)\\b/i.test(n[i]||'')){l='id';break}}}document.documentElement.lang=l;document.documentElement.dataset.lang=l}catch(e){}`;
