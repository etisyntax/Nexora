/**
 * Nexora wordmark. The brand is the word itself, with the "x"
 * picked out in saffron, instead of an icon in a rounded box.
 * `tone` sets the colour of the letters around the x:
 *   "light" for dark backgrounds, "dark" for cream backgrounds.
 */
export function Wordmark({ tone = 'light', size = 26 }) {
  return (
    <span
      className={`nx-wordmark nx-wordmark-${tone}`}
      style={{ fontSize: size }}
      aria-label="Nexora"
    >
      ne<span className="nx-wordmark-x">x</span>ora
    </span>
  );
}
