import { kecap, kerupuk } from './art.js';
document.querySelector('[data-art=kecap]').innerHTML = kecap('takut');
document.querySelector('[data-art=kerupuk]').innerHTML = kerupuk('sombong');
const error = document.getElementById('error');
document.getElementById('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = e.target.querySelector('button');
  button.disabled = true;
  error.textContent = '';
  try {
    const res = await fetch('/masuk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sandi: document.getElementById('sandi').value }) });
    if (res.ok) return location.reload();
    error.textContent = (await res.json()).error;
  } catch { error.textContent = 'Tidak tersambung. Periksa internetmu, lalu coba lagi.'; }
  button.disabled = false;
});
