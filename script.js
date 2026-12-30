// AutoScroll Studio - script.js
window.onload = function () {
    let speedPxPerSec = 60;
    let isScrolling = false;
    let isLooping = false;
    let rafId = null;
    let lastTimestamp = null;
    let scrollRemainder = 0;
    let toastTimer = null;
    let currentTitle = "Guided Reading & Teleprompter Script";
    let baseTextColor = "black";
    let currentRawText = "Welcome to your clean, distraction-free reading page. Hover your mouse over the **bottom edge of the screen** at any time to reveal the control bar, adjust your scroll speed, or paste your own text.\n\n1. **Column Alignment:** Notice how this numbered sentence wraps cleanly underneath the start of the text rather than underneath the number itself.\n2. **Adjustable Timing:** Use the **−** and **+** buttons for fine control, or click **Slow**, **Medium**, **Fast**, and **Turbo** to jump straight to a preset speed.\n3. **Keyboard Shortcut:** Press the **Spacebar** at any time to start or pause scrolling without even touching your mouse.\n4. **Custom Logo:** Click the **Insert Logo** box at the top of the page to upload your own centered emblem or brand graphic.\n5. **Bold & Red Emphasis:** Wrap words in double asterisks for **bold**, or use [red]red text[/red] (and even [red]**bold red cues**[/red]) inside **Edit Text**.\n6. **Smooth 60fps Engine:** Sub-pixel accumulation keeps even the slowest speeds gliding smoothly without jitter.\n7. **Auto-Loop Mode:** Turn on **Loop** to automatically jump back to the top once you reach the end of the document.\n8. **Manual Override:** Scroll with your mouse wheel or trackpad whenever you need to pause and reread a section.\n9. **Clean White Canvas:** Designed with a pure white background and high-contrast typography for effortless legibility.\n10. **Double-Digit Alignment:** Even when your list reaches **10.** or **100.**, every single line stays locked in the exact same vertical column.";

    const progressBar = document.getElementById('progress-bar');
    const toastEl = document.getElementById('toast');
    const logoInput = document.getElementById('logo-input');
    const logoPlaceholder = document.getElementById('logo-placeholder');
    const logoPreviewWrapper = document.getElementById('logo-preview-wrapper');
    const logoImg = document.getElementById('logo-img');
    const btnChangeLogo = document.getElementById('btn-change-logo');
    const btnRemoveLogo = document.getElementById('btn-remove-logo');
    const docTitleEl = document.getElementById('doc-title');
    const docContentEl = document.getElementById('doc-content');
    const btnToggle = document.getElementById('btn-toggle');
    const labelToggle = document.getElementById('label-toggle');
    const btnTop = document.getElementById('btn-top');
    const btnSlower = document.getElementById('btn-slower');
    const btnFaster = document.getElementById('btn-faster');
    const speedPxEl = document.getElementById('speed-px');
    const speedMsEl = document.getElementById('speed-ms');
    const presetBtns = document.querySelectorAll('.preset-btn');
    const btnLoop = document.getElementById('btn-loop');
    const btnEdit = document.getElementById('btn-edit');
    const editModal = document.getElementById('edit-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const btnSaveEdit = document.getElementById('btn-save-edit');
    const inputTitle = document.getElementById('input-title');
    const inputBody = document.getElementById('input-body');

    function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('toast-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('toast-visible'); }, 2000);
    }
    function updateProgressBar() {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
        progressBar.style.width = pct.toFixed(2) + '%';
    }
    function updateSpeedUI() {
        speedPxEl.textContent = speedPxPerSec + ' px/s';
        speedMsEl.textContent = (1000 / speedPxPerSec).toFixed(1) + ' ms/px';
        presetBtns.forEach(function (b) {
            const active = parseInt(b.getAttribute('data-speed'), 10) === speedPxPerSec;
            b.className = 'preset-btn px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ' + (active ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-white');
        });
    }
    function setSpeed(val) {
        speedPxPerSec = Math.min(600, Math.max(5, Math.round(val)));
        updateSpeedUI();
        showToast('Speed: ' + speedPxPerSec + ' px/s');
    }
    function scrollStep(ts) {
        if (!isScrolling) return;
        if (lastTimestamp === null) lastTimestamp = ts;
        const dt = Math.min((ts - lastTimestamp) / 1000, 0.1);
        lastTimestamp = ts;
        scrollRemainder += speedPxPerSec * dt;
        const px = Math.floor(scrollRemainder);
        if (px >= 1) { window.scrollBy(0, px); scrollRemainder -= px; }
        updateProgressBar();
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (window.scrollY >= maxScroll - 1) {
            if (isLooping) { window.scrollTo(0, 0); scrollRemainder = 0; }
            else { pauseScrolling('Reached end'); return; }
        }
        rafId = requestAnimationFrame(scrollStep);
    }
    function startScrolling() {
        if (isScrolling) return;
        isScrolling = true; lastTimestamp = null; scrollRemainder = 0;
        labelToggle.textContent = 'Pause';
        rafId = requestAnimationFrame(scrollStep);
    }
    function pauseScrolling(reason) {
        if (!isScrolling) return;
        isScrolling = false; cancelAnimationFrame(rafId); rafId = null;
        labelToggle.textContent = 'Start';
        if (reason) showToast(reason);
    }
    function appendFormattedText(el, text) {
        const tokenRegex = /(\[red\][\s\S]*?\[\/red\]|\*\*[^*]+\*\*)/gi;
        text.split(tokenRegex).forEach(function (part) {
            if (!part) return;
            if (/^\[red\][\s\S]*\[\/red\]$/i.test(part)) {
                const sp = document.createElement('span');
                sp.className = 'text-red-600';
                appendFormattedText(sp, part.slice(5, -6));
                el.appendChild(sp);
            } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                const s = document.createElement('strong');
                s.className = 'font-semibold';
                appendFormattedText(s, part.slice(2, -2));
                el.appendChild(s);
            } else {
                el.appendChild(document.createTextNode(part));
            }
        });
    }
    function renderContent() {
        docTitleEl.textContent = currentTitle || 'Untitled Document';
        docContentEl.innerHTML = '';
        docContentEl.classList.toggle('text-red-600', baseTextColor === 'red');
        docContentEl.classList.toggle('text-neutral-800', baseTextColor !== 'red');
        const listRegex = /^\s*(\d+[.)]|[-*•])\s+(.*)$/;
        currentRawText.split(/\r?\n/).forEach(function (line) {
            const t = line.trim();
            if (!t) { const d = document.createElement('div'); d.className = 'h-2'; docContentEl.appendChild(d); return; }
            const m = line.match(listRegex);
            if (m) {
                const row = document.createElement('div'); row.className = 'list-item-grid';
                const mk = document.createElement('div'); mk.className = 'list-marker'; mk.textContent = m[1];
                const ct = document.createElement('div'); ct.className = 'list-content'; appendFormattedText(ct, m[2]);
                row.appendChild(mk); row.appendChild(ct); docContentEl.appendChild(row);
            } else {
                const p = document.createElement('p'); appendFormattedText(p, t); docContentEl.appendChild(p);
            }
        });
        updateProgressBar();
    }
    logoPlaceholder.onclick = logoImg.onclick = btnChangeLogo.onclick = function () { logoInput.click(); };
    btnRemoveLogo.onclick = function () { logoImg.src = ''; logoInput.value = ''; logoPreviewWrapper.classList.add('hidden'); logoPlaceholder.classList.remove('hidden'); };
    logoInput.onchange = function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = function (ev) { logoImg.src = ev.target.result; logoPlaceholder.classList.add('hidden'); logoPreviewWrapper.classList.remove('hidden'); };
        r.readAsDataURL(f);
    };
    btnToggle.onclick = function () { isScrolling ? pauseScrolling('Paused') : startScrolling(); };
    btnTop.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    btnSlower.onclick = function () { setSpeed(speedPxPerSec - 10); };
    btnFaster.onclick = function () { setSpeed(speedPxPerSec + 10); };
    presetBtns.forEach(function (b) { b.onclick = function () { setSpeed(parseInt(b.getAttribute('data-speed'), 10)); }; });
    btnLoop.onclick = function () { isLooping = !isLooping; btnLoop.classList.toggle('bg-neutral-900', isLooping); btnLoop.classList.toggle('text-white', isLooping); };
    btnEdit.onclick = function () { pauseScrolling(); inputTitle.value = currentTitle; inputBody.value = currentRawText; editModal.classList.remove('hidden'); editModal.classList.add('flex'); };
    btnCloseModal.onclick = btnCancelEdit.onclick = function () { editModal.classList.add('hidden'); editModal.classList.remove('flex'); };
    btnSaveEdit.onclick = function () { currentTitle = inputTitle.value.trim() || 'Untitled Document'; currentRawText = inputBody.value; renderContent(); editModal.classList.add('hidden'); editModal.classList.remove('flex'); };
    window.addEventListener('wheel', function () { if (isScrolling) pauseScrolling('Paused'); }, { passive: true });
    window.addEventListener('scroll', updateProgressBar, { passive: true });
    window.addEventListener('keydown', function (e) { if (editModal.classList.contains('hidden') && e.code === 'Space') { e.preventDefault(); isScrolling ? pauseScrolling('Paused') : startScrolling(); } });
    renderContent(); updateSpeedUI();
};
