// detector.js
function analyzeContent(text, dynamicRules = {}) { // <--- Added default value = {}
    if (!text) return { isHarmful: false };
    
    // Safety check: If dynamicRules is still null/undefined for some reason
    if (!dynamicRules) return { isHarmful: false }; 

    const lowerText = text.toLowerCase();

    // Iterate through the database rules
    for (const [category, keywords] of Object.entries(dynamicRules)) {
        for (const word of keywords) {
            if (lowerText.includes(word.toLowerCase())) {
                return { isHarmful: true, category: category };
            }
        }
    }

    return { isHarmful: false };
}

module.exports = { analyzeContent };