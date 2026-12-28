/**
 * Intl.PluralRules pour les pluriels ICU (« {n, plural, one {…} other {…}} ») : Hermes ne
 * l'expose pas sur toutes les versions. Le polyfill ne s'installe que s'il manque.
 */
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/fr.js";
