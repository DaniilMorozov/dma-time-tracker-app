(() => {
    const EXTENSION_ID = 'milklfbkkkebnodapnjnebdclkdkofbn';
    const base = `chrome-extension://${EXTENSION_ID}/`;
    const frame = document.getElementById('tracker');
    const fallback = document.getElementById('fallback');
    const message = document.getElementById('message');

    const show = (installed, text) => {
        frame.classList.toggle('hidden', !installed);
        fallback.classList.toggle('hidden', installed);
        if (text) {
            message.textContent = text;
        }
    };

    const probe = () =>
        new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(true);
            img.onerror = () => resolve(false);
            img.src = `${base}icons/icon16.png?${Date.now()}`;
        });

    const check = async () => {
        if (!/Chrome\//.test(navigator.userAgent)) {
            show(false, 'This app works in Google Chrome only.');
            return;
        }
        const installed = await probe();
        if (installed) {
            if (!frame.src) {
                frame.src = `${base}src/popup/popup.html?mode=window`;
            }
            show(true);
        } else {
            show(false, 'The DMA YouTrack Time Tracker extension is not installed in this browser profile.');
        }
    };

    const notifyFocus = () => {
        if (!frame.classList.contains('hidden') && frame.contentWindow) {
            frame.contentWindow.postMessage({ type: 'dma-app-focus' }, base.replace(/\/$/, ''));
        }
    };
    const saveFile = (name, text) => {
        const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    window.addEventListener('message', (event) => {
        const { type, name, text } = event.data || {};
        if (event.origin !== base.replace(/\/$/, '') || event.source !== frame.contentWindow || type !== 'dma-app-download') {
            return;
        }
        if (typeof name !== 'string' || typeof text !== 'string' || !/^[\w.-]{1,100}\.txt$/.test(name) || text.length > 2e6) {
            return;
        }
        saveFile(name, text);
        event.source.postMessage({ type: 'dma-app-download-done', name }, event.origin);
    });
    window.addEventListener('focus', notifyFocus);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            notifyFocus();
        }
    });
    document.getElementById('retry').addEventListener('click', check);
    window.addEventListener('focus', () => {
        if (!fallback.classList.contains('hidden')) {
            check();
        }
    });
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    check();
})();
