// Shared by apm-labs-site and GhostKey-app: change both.
document.addEventListener('click', async (e) => {
  const video = e.target.closest('button.video');
  if (video) {
    const box = document.createElement('div');
    box.className = 'video';
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${video.dataset.yt}?rel=0&autoplay=1" title="${video.dataset.title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    video.replaceWith(box);
    box.firstChild.focus();
    return;
  }
  const copy = e.target.closest('[data-copy]');
  if (copy) {
    const text = document.getElementById(copy.dataset.copy).textContent.trim(), label = copy.textContent;
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy it'; }
    setTimeout(() => { copy.textContent = label; }, 1600);
  }
});
document.querySelectorAll('.split input').forEach((r) => r.addEventListener('input', () => r.parentElement.style.setProperty('--x', `${r.value}%`)));
// A link to a section on the same page closes the phone menu.
document.getElementById('nav')?.addEventListener('click', (e) => { if (e.target.closest('a') && e.currentTarget.matches('[popover]') && e.currentTarget.hidePopover) try { e.currentTarget.hidePopover(); } catch { /* not open */ } });
