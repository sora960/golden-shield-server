// background.js (Manifest V3)
const SERVER_URL = 'https://unscorified-kaia-homelessly.ngrok-free.dev/api/scan';

console.log("Senior Guard Service Worker: Active");

// Handle messages from content.js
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
            console.log("Scan Result:", data.action);
            sendResponse(data);
        })
        .catch(error => {
            console.error('Network Error:', error);
            sendResponse({ action: 'ERROR' });
        });
        
        return true; // Keeps the message channel open for the async fetch
    }
});