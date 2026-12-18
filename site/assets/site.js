document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const target = document.getElementById(button.dataset.copy);
  if (!target) return;
  try {
    await navigator.clipboard.writeText(target.innerText);
    const previous = button.textContent;
    button.textContent = 'Copié';
    window.setTimeout(() => { button.textContent = previous; }, 1600);
  } catch {
    button.textContent = 'Copie indisponible';
  }
});
