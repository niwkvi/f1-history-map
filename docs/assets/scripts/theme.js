// the theme picked with the button wins; otherwise follow the system setting
try { document.documentElement.dataset.theme = localStorage.getItem('f1theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (e) {}
