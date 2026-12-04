// Applies the saved theme and accent colour before first paint, so there is no flash.
// This is a separate file (not inline in index.html) so the Content Security Policy
// can forbid inline scripts entirely.
try {
  var theme = localStorage.getItem('planora.theme')
  if (theme === 'light' || theme === 'dark') document.documentElement.setAttribute('data-theme', theme)
  var hue = localStorage.getItem('planora.hue')
  if (hue !== null && hue >= 0 && hue <= 360) document.documentElement.style.setProperty('--hue', hue)
} catch (e) {
  // Storage can be blocked; the defaults then apply.
}
