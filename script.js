/**
 * AutoScroll Studio — Standalone JavaScript Engine
 */

const SAMPLE_TITLE = "The Art of Paced Reading & Effortless Flow";
const SAMPLE_TEXT = "Reading on a screen often involves a subtle, repetitive interruption: reaching for the mouse wheel, swiping a trackpad, or tapping a key every few seconds. An adjustable autoscroll system removes that friction so your eyes stay anchored while new lines arrive at a steady rhythm.\n\n## 10 Principles for Smooth Paced Reading\n\n1. Start at a comfortable baseline speed around 60 pixels per second, then use the minus (−) and plus (+) buttons to fine-tune the pace until your eyes never feel rushed or left waiting for the next line.\n2. Keep your posture relaxed and focus on the upper third of the screen. When wrapped lines stay aligned in a single vertical column, your eyes can return to the left margin effortlessly without hunting for the start of the next line.\n3. Match the speed to the complexity of the material. Dense technical documentation, study notes, or poetry benefit from a gentle drift between 20 and 40 pixels per second so you have room to absorb every detail.\n4. Use the quick presets—Slow, Medium, Fast, and Turbo—whenever you switch tasks, such as moving from careful proofreading to skimming a long transcript or practicing a keynote speech.\n5. Take advantage of the Spacebar shortcut to pause instantly whenever an idea sparks a thought, and press it again to resume right where you left off without touching the mouse.\n6. Scroll manually with your mouse wheel or trackpad at any moment to jump back and re-read a passage; the autoscroll engine will gracefully pause so you never have to fight the page for control.\n7. Enable the Loop toggle in the bottom bar when rehearsing lyrics, memorizing flashcards, or running a continuous display so the document returns smoothly to the top once it reaches the end.\n8. Paste your own scripts, checklists, or numbered outlines into the Edit Text box. Any line beginning with a number or bullet is automatically formatted with a clean hanging indent.\n9. Notice how single-digit numbers (1 through 9) and double-digit numbers (10 and above) share the exact same vertical text column, keeping long multi-line lists visually crisp and distraction-free.\n10. Combine clean typography on a pure white background with consistent vertical pacing to turn any browser window into a focused, modern teleprompter ready whenever you are.\n\n## Quick Formatting Tips\n\n- Prefix a line with \"## \" to create a bold section heading.\n- Start lines with \"1. \", \"2) \", or \"10. \" for automatically aligned numbered columns.\n- Start lines with \"- \", \"* \", or \"• \" for neatly aligned bullet points.\n- Wrap any word or phrase in **double asterisks** like **this** to make it bold.";

const state = {
    isScrolling: false,
    speedPxPerSec: 60,
    minSpeed: 10,
    maxSpeed: 400,
    speedStep: 10,
    autoLoop: false,
    lastTimestamp: null,
    virtualScrollY: 0,
    rafId: null,
    toastTimer: null,
    isModalOpen: false,
    rawText: SAMPLE_TEXT,
    logoObjectUrl: null
};

const els = {
    progressBar: document.getElementById('progressBar'),
    toast: document.getElementById('toast'),
    toastDot: document.getElementById('toastDot'),
    toastMessage: document.getElementById('toastMessage'),
    logoInput: document.getElementById('logoInput'),
    logoPlaceholder: document.getElementById('logoPlaceholder'),
    logoPreviewWrapper: document.getElementById('logoPreviewWrapper'),
    logoImage: document.getElementById('logoImage'),
    changeLogoBtn: document.getElementById('changeLogoBtn'),
    removeLogoBtn: document.getElementById('removeLogoBtn'),
    documentTitle: document.getElementById('documentTitle'),
    readingContent: document.getElementById('readingContent'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    playIcon: document.getElementById('playIcon'),
    pauseIcon: document.getElementById('pauseIcon'),
    playPauseLabel: document.getElementById('playPauseLabel'),
    resetBtn: document.getElementById('resetBtn'),
    slowerBtn: document.getElementById('slowerBtn'),
    fasterBtn: document.getElementById('fasterBtn'),
    speedReadout: document.getElementById('speedReadout'),
    intervalReadout: document.getElementById('intervalReadout'),
    presetBtns: document.querySelectorAll('.preset-btn'),
    loopBtn: document.getElementById('loopBtn'),
    loopBtnMobile: document.getElementById('loopBtnMobile'),
    editBtn: document.getElementById('editBtn'),
    editBtnMobile: document.getElementById('editBtnMobile'),
    editModal: document.getElementById('editModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    applyTextBtn: document.getElementById('applyTextBtn'),
    restoreSampleBtn: document.getElementById('restoreSampleBtn'),
    customTitleInput: document.getElementById('customTitleInput'),
    customTextInput: document.getElementById('customTextInput')
};

function showToast(message, dotColorClass = 'bg-emerald-400') {
    if (!message) return;
    els.toastMessage.textContent = message;
    els.toastDot.className = 'w-2 h-2 rounded-full ' + dotColorClass;
    els.toast.classList.add('visible');

    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
        els.toast.classList.remove('visible');
    }, 2200);
}

function updateProgressBar() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = scrollableHeight > 0
        ? Math.min(100, Math.max(0, (scrollTop / scrollableHeight) * 100))
        : 0;
    els.progressBar.style.width = percent + '%';
}

function updateSpeedUI() {
    const speed = state.speedPxPerSec;
    const msPerPx = (1000 / speed).toFixed(1);
    els.speedReadout.textContent = speed + ' px/s';
    els.intervalReadout.textContent = msPerPx + ' ms/px';

    els.slowerBtn.disabled = speed <= state.minSpeed;
    els.fasterBtn.disabled = speed >= state.maxSpeed;
    els.slowerBtn.classList.toggle('opacity-40', speed <= state.minSpeed);
    els.fasterBtn.classList.toggle('opacity-40', speed >= state.maxSpeed);

    els.presetBtns.forEach(btn => {
        const isMatch = Number(btn.dataset.preset) === speed;
        btn.classList.toggle('bg-[#1a1a1a]', isMatch);
        btn.classList.toggle('text-white', isMatch);
        btn.classList.toggle('text-neutral-600', !isMatch);
    });
}

function setSpeed(newSpeed) {
    state.speedPxPerSec = Math.min(state.maxSpeed, Math.max(state.minSpeed, Math.round(newSpeed)));
    updateSpeedUI();
    showToast('Speed set to ' + state.speedPxPerSec + ' px/s', 'bg-blue-400');
}

function updatePlayPauseUI() {
    els.playIcon.classList.toggle('hidden', state.isScrolling);
    els.pauseIcon.classList.toggle('hidden', !state.isScrolling);
    els.playPauseLabel.textContent = state.isScrolling ? 'Pause' : 'Start';
}

function updateLoopUI() {
    [els.loopBtn, els.loopBtnMobile].forEach(btn => {
        if (!btn) return;
        btn.classList.toggle('bg-[#1a1a1a]', state.autoLoop);
        btn.classList.toggle('text-white', state.autoLoop);
        btn.classList.toggle('border-[#1a1a1a]', state.autoLoop);
        btn.classList.toggle('bg-white', !state.autoLoop);
        btn.classList.toggle('text-neutral-600', !state.autoLoop);
        btn.classList.toggle('border-neutral-200', !state.autoLoop);
    });
}

function toggleLoop() {
    state.autoLoop = !state.autoLoop;
    updateLoopUI();
    showToast(state.autoLoop ? 'Auto-loop enabled' : 'Auto-loop disabled', 'bg-blue-400');
}

function scrollStep(timestamp) {
    if (!state.isScrolling) return;
    if (state.lastTimestamp === null) state.lastTimestamp = timestamp;

    const deltaSec = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    state.virtualScrollY += state.speedPxPerSec * deltaSec;

    if (state.virtualScrollY >= maxScroll) {
        if (state.autoLoop && maxScroll > 0) {
            state.virtualScrollY = 0;
            window.scrollTo({ top: 0, behavior: 'instant' });
            showToast('Looping back to top', 'bg-blue-400');
        } else {
            window.scrollTo({ top: maxScroll, behavior: 'instant' });
            updateProgressBar();
            pauseScrolling('Reached end of document', 'bg-blue-400');
            return;
        }
    } else {
        window.scrollTo({ top: state.virtualScrollY, behavior: 'instant' });
    }

    updateProgressBar();
    state.rafId = requestAnimationFrame(scrollStep);
}

function startScrolling() {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll > 0 && window.scrollY >= maxScroll - 2) {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }
    state.isScrolling = true;
    state.lastTimestamp = null;
    state.virtualScrollY = window.scrollY;
    updatePlayPauseUI();
    showToast('Autoscroll started', 'bg-emerald-400');
    state.rafId = requestAnimationFrame(scrollStep);
}

function pauseScrolling(message = 'Autoscroll paused', dotColorClass = 'bg-amber-400') {
    state.isScrolling = false;
    state.lastTimestamp = null;
    if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
    }
    updatePlayPauseUI();
    if (message) showToast(message, dotColorClass);
}

function toggleScrolling() {
    state.isScrolling ? pauseScrolling() : startScrolling();
}

function appendFormattedText(container, text) {
    const parts = text.split(/(\*\*[^*]+?\*\*)/g);
    parts.forEach(part => {
        if (!part) return;
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            const strong = document.createElement('strong');
            strong.className = 'font-bold text-[#1a1a1a]';
            strong.textContent = part.slice(2, -2);
            container.appendChild(strong);
        } else {
            container.appendChild(document.createTextNode(part));
        }
    });
}

function renderContent(title, rawText) {
    state.rawText = rawText;
    els.documentTitle.textContent = title || 'Untitled Document';
    els.readingContent.innerHTML = '';

    const lines = rawText.split(/\r?\n/);
    const numberedRegex = /^\s*(\d+[.)])\s+(.*)$/;
    const bulletRegex = /^\s*([-*•])\s+(.*)$/;

    lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;

        if (trimmed.startsWith('## ')) {
            const h2 = document.createElement('h2');
            h2.className = 'text-xl sm:text-2xl font-bold text-[#1a1a1a] pt-6 pb-1 tracking-tight';
            h2.textContent = trimmed.replace(/^##\s+/, '');
            els.readingContent.appendChild(h2);
            return;
        }

        const numMatch = line.match(numberedRegex);
        if (numMatch) {
            const row = document.createElement('div');
            row.className = 'list-row';
            const numCol = document.createElement('span');
            numCol.className = 'list-marker font-semibold text-neutral-500';
            numCol.textContent = numMatch[1];
            const textCol = document.createElement('div');
            textCol.className = 'list-body';
            appendFormattedText(textCol, numMatch[2]);
            row.append(numCol, textCol);
            els.readingContent.appendChild(row);
            return;
        }

        const bulletMatch = line.match(bulletRegex);
        if (bulletMatch) {
            const row = document.createElement('div');
            row.className = 'list-row';
            const bulletCol = document.createElement('span');
            bulletCol.className = 'list-marker font-bold text-neutral-400';
            bulletCol.textContent = '•';
            const textCol = document.createElement('div');
            textCol.className = 'list-body';
            appendFormattedText(textCol, bulletMatch[2]);
            row.append(bulletCol, textCol);
            els.readingContent.appendChild(row);
            return;
        }

        const p = document.createElement('p');
        p.className = 'text-[#1a1a1a] leading-8';
        appendFormattedText(p, trimmed);
        els.readingContent.appendChild(p);
    });

    updateProgressBar();
}

function openEditModal() {
    if (state.isScrolling) pauseScrolling('Paused for editing', 'bg-amber-400');
    state.isModalOpen = true;
    els.customTitleInput.value = els.documentTitle.textContent;
    els.customTextInput.value = state.rawText;
    els.editModal.classList.remove('hidden');
    els.editModal.classList.add('flex');
    els.customTextInput.focus();
}

function closeEditModal() {
    state.isModalOpen = false;
    els.editModal.classList.add('hidden');
    els.editModal.classList.remove('flex');
}

window.addEventListener('load', () => {
    renderContent(SAMPLE_TITLE, SAMPLE_TEXT);
    updateSpeedUI();
    updatePlayPauseUI();
    updateLoopUI();

    const triggerLogoUpload = () => els.logoInput.click();
    els.logoPlaceholder.addEventListener('click', triggerLogoUpload);
    els.logoImage.addEventListener('click', triggerLogoUpload);
    els.changeLogoBtn.addEventListener('click', triggerLogoUpload);

    els.logoInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            showToast('Please select a valid image file', 'bg-amber-400');
            els.logoInput.value = '';
            return;
        }
        if (state.logoObjectUrl) URL.revokeObjectURL(state.logoObjectUrl);
        state.logoObjectUrl = URL.createObjectURL(file);
        els.logoImage.src = state.logoObjectUrl;
        els.logoPlaceholder.classList.add('hidden');
        els.logoPreviewWrapper.classList.remove('hidden');
        els.logoPreviewWrapper.classList.add('flex');
        els.logoInput.value = '';
        showToast('Logo updated', 'bg-emerald-400');
    });

    els.removeLogoBtn.addEventListener('click', () => {
        if (state.logoObjectUrl) {
            URL.revokeObjectURL(state.logoObjectUrl);
            state.logoObjectUrl = null;
        }
        els.logoImage.src = '';
        els.logoPreviewWrapper.classList.add('hidden');
        els.logoPreviewWrapper.classList.remove('flex');
        els.logoPlaceholder.classList.remove('hidden');
        els.logoInput.value = '';
        showToast('Logo removed', 'bg-blue-400');
    });

    els.playPauseBtn.addEventListener('click', toggleScrolling);
    els.resetBtn.addEventListener('click', () => {
        if (state.isScrolling) pauseScrolling(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        state.virtualScrollY = 0;
        showToast('Returned to top', 'bg-blue-400');
    });

    els.slowerBtn.addEventListener('click', () => setSpeed(state.speedPxPerSec - state.speedStep));
    els.fasterBtn.addEventListener('click', () => setSpeed(state.speedPxPerSec + state.speedStep));
    els.presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const val = Number(btn.dataset.preset);
            if (!Number.isNaN(val)) setSpeed(val);
        });
    });

    els.loopBtn.addEventListener('click', toggleLoop);
    els.loopBtnMobile.addEventListener('click', toggleLoop);
    els.editBtn.addEventListener('click', openEditModal);
    els.editBtnMobile.addEventListener('click', openEditModal);
    els.closeModalBtn.addEventListener('click', closeEditModal);
    els.cancelModalBtn.addEventListener('click', closeEditModal);
    els.editModal.addEventListener('click', (e) => {
        if (e.target === els.editModal) closeEditModal();
    });

    els.applyTextBtn.addEventListener('click', () => {
        const newTitle = els.customTitleInput.value.trim() || 'Custom Document';
        const rawText = els.customTextInput.value.trim();
        if (!rawText) {
            showToast('Please enter some text first', 'bg-amber-400');
            return;
        }
        renderContent(newTitle, rawText);
        window.scrollTo({ top: 0, behavior: 'instant' });
        state.virtualScrollY = 0;
        closeEditModal();
        showToast('Custom text applied', 'bg-emerald-400');
    });

    els.restoreSampleBtn.addEventListener('click', () => {
        renderContent(SAMPLE_TITLE, SAMPLE_TEXT);
        window.scrollTo({ top: 0, behavior: 'instant' });
        state.virtualScrollY = 0;
        closeEditModal();
        showToast('Sample article restored', 'bg-blue-400');
    });

    window.addEventListener('scroll', updateProgressBar, { passive: true });
    window.addEventListener('wheel', () => {
        if (state.isScrolling) pauseScrolling('Paused (manual scroll)', 'bg-amber-400');
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
        if (state.isModalOpen) {
            if (e.key === 'Escape') closeEditModal();
            return;
        }
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.code === 'Space') {
            e.preventDefault();
            toggleScrolling();
        }
    });
});
