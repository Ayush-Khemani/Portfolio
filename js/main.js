/* -------------------------------------------------------------------------- */
/* MAIN JS — AYUSH KUMAR KHEMANI PORTFOLIO                                    */
/* -------------------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // Theme Toggle Setup
  const themeToggleBtn = document.getElementById('theme-toggle');
  
  function updateToggleText() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (themeToggleBtn) {
      themeToggleBtn.textContent = currentTheme === 'dark' ? 'light mode' : 'dark mode';
    }
  }

  // Set initial text on DOM ready
  updateToggleText();

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('theme', nextTheme);
      updateToggleText();
    });
  }

  // Active link highlighter
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    const href = item.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Footer Year
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
});
