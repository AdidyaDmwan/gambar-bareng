import { kakek, nenek } from './art.js';
document.querySelector('[data-art=kakek]').innerHTML = kakek('biasa');
document.querySelector('[data-art=nenek]').innerHTML = nenek('biasa');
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
    document.querySelector('[data-art=kakek]').innerHTML = kakek('marah');
    document.querySelector('[data-art=nenek]').innerHTML = nenek('senang');
  } catch { error.textContent = 'Tidak tersambung. Periksa internetmu, lalu coba lagi.'; }
  button.disabled = false;
});
document.querySelector('#login .btn').disabled = false; // tombol baru aktif setelah kode ini siap
