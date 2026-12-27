// Cancel browser defaults only. The editor still needs right-button gestures
// and its own contextmenu handlers. This is not an access control.
export const browserInputScript = `<script data-rafex-browser-input>
window.addEventListener('contextmenu', event => event.preventDefault(), true);
window.addEventListener('keydown', event => {
  if (event.key === 'F12' || event.code === 'F12') event.preventDefault();
}, true);
</script>`;

export function withBrowserInput(html) {
  const end = html.indexOf('</head>');
  if (end < 0) throw new Error('Missing page head');
  return html.slice(0, end) + browserInputScript + html.slice(end);
}
