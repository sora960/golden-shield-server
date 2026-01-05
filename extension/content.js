// content.js
const SERVER_HOST = 'unscorified-kaia-homelessly.ngrok-free.dev'; 
const currentUrl = window.location.href;

// Create the Status Banner
const statusBanner = document.createElement('div');
statusBanner.id = 'senior-guard-banner';
statusBanner.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:8px; z-index:2147483647; background-color:orange; transition: all 0.5s ease;';

const startGuard = () => {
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
    // 🛑 Avoid scanning the Dashboard or ngrok itself
    if (currentUrl.includes(SERVER_HOST) || currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1')) {
        statusBanner.style.backgroundColor = '#007bff'; // Management Blue
        return;
    }

    const runScan = () => {
        const payload = {
            url: currentUrl,
            content: document.body.innerText.substring(0, 5000) 
        };

        chrome.runtime.sendMessage({ action: "scanPage", payload: payload }, (response) => {
            // Handle Connection/Server Errors
            if (chrome.runtime.lastError || !response || response.action === 'ERROR') {
                console.error("Guard: Connection lost or Brain error");
                statusBanner.style.backgroundColor = 'black'; 
                return;
            }

            // Handle the Block Decision
            if (response.action === 'BLOCK') {
                statusBanner.style.backgroundColor = 'red';
                console.log("SHIELD ACTIVE: Blocking Page");
                
                const blockUrl = `http://localhost:8000/blocked.php?domain=${window.location.hostname}&category=${encodeURIComponent(response.category || 'Manual')}`;
                
                // Use replace to prevent back-button loops
                window.location.replace(blockUrl);

            } else {
                // Handle the Allow Decision
                statusBanner.style.backgroundColor = '#39ff14'; // Safe Green
                // Hide banner after 3 seconds to keep it clean
                setTimeout(() => { 
                    statusBanner.style.height = '0px'; 
                    statusBanner.style.opacity = '0';
                }, 3000);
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