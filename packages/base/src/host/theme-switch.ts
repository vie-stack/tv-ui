/**
 * On while a live theme's switch reaches the nodes (`liveTheme` sets it): an adapter then lands every new
 * color at once, or the fills with a color transition (tabs, chips, buttons) would still show the old theme
 * for a moment while everything around them is in the new one.
 */
export const themeSwitch = { on: false };
