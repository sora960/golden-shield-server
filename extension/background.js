// background.js
const SERVER_URL = 'https://unscorified-kaia-homelessly.ngrok-free.dev/api/scan';

console.log("Senior Guard Background: Online & Persistent");

// Keeps track of activity in the background console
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
        .then(response => response.json())
        .then(data => {
            console.log("Scan Result for", message.payload.url, ":", data.action);
            sendResponse(data);
        })
        .catch(error => {
            console.error('Network Error:', error);
            sendResponse({ action: 'ERROR' });
        });
        return true; 
    }
});