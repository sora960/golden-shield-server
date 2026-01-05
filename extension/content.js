// content.js
const SERVER_HOST = 'unscorified-kaia-homelessly.ngrok-free.dev'; 
const currentUrl = window.location.href;

const statusBanner = document.createElement('div');
statusBanner.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:10px; z-index:9999999; background-color:orange; transition: background-color 0.3s;';

const startGuard = () => {
    // If the body exists already, inject. If not, watch for it.
    if (document.body) {
        document.body.appendChild(statusBanner);
        initScan();
    } else {
        const observer = new MutationObserver(() => {
            if (document.body) {
                document.body.appendChild(statusBanner);
                initScan();
                observer.disconnect();
            }
        });
        observer.observe(document.documentElement, { childList: true });
    }
};

const initScan = () => {
    if (currentUrl.includes(SERVER_HOST) || currentUrl.includes('localhost')) {
        statusBanner.style.backgroundColor = '#007bff';
        return;
    }

    // Run the scan once the page content is actually there
    const runScan = () => {
        const payload = {
            url: currentUrl,
            content: document.body.innerText.substring(0, 5000) 
        };

        chrome.runtime.sendMessage({ action: "scanPage", payload: payload }, (response) => {
            if (chrome.runtime.lastError) {
                statusBanner.style.backgroundColor = 'black'; 
                return;
            }

            if (response && response.action === 'BLOCK') {
                statusBanner.style.backgroundColor = 'red';
                window.location.href = `https://${SERVER_HOST}/blocked?domain=${window.location.hostname}&category=${encodeURIComponent(response.category)}`;
            } else {
                statusBanner.style.backgroundColor = '#39ff14';
            }
        });
    };

    if (document.readyState === 'complete') {
        runScan();
    } else {
        window.addEventListener('load', runScan);
    }
};

startGuard();