// Loaded before the page is drawn, so a chosen theme never flashes the other one first.
// The app itself starts too late for that, and inline scripts are not allowed.
const theme = localStorage.getItem('automotivepulse-theme')
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
