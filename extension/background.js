// background.js
const SERVER_URL = 'https://unscorified-kaia-homelessly.ngrok-free.dev/api/scan';

console.log("Senior Guard Background: Online & Persistent");

// Optional: Heartbeat to keep the service worker from sleeping
setInterval(() => {
    console.log("Guard Heartbeat: " + new Date().toLocaleTimeString());
}, 30000); 

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'scanPage') {
        fetch(SERVER_URL, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true' 
            },
            body: JSON.stringify(message.payload)
        })
        .then(response => {
            if (!response.ok) throw new Error(`Server returned ${response.status}`);
            return response.json();
        })
        .then(data => {
            console.log("Scan Result for", message.payload.url, ":", data.action);
            sendResponse(data); 
        })
        .catch(error => {
            console.error('Final Guard Error:', error.message);
            sendResponse({ action: 'ERROR', error: error.message });
        });
        
        // 🚨 CRITICAL: This MUST be here to handle the asynchronous fetch
        return true; 
    }
});