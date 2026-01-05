// detector.js

/**
 * Analyzes page content against the dynamic rules array from MariaDB
 * @param {string} text - The content of the webpage
 * @param {Array} rulesArray - Array of objects [{keyword: '...', category: '...'}, ...]
 */
function analyzeContent(text, rulesArray) {
    // 1. Basic safety checks
    if (!text || !rulesArray || !Array.isArray(rulesArray)) {
        return { isHarmful: false };
    }

    const lowerText = text.toLowerCase();

    // 2. Iterate through the array of rule objects
    for (const rule of rulesArray) {
        // Ensure the keyword exists and is a string
        if (rule.keyword && lowerText.includes(rule.keyword.toLowerCase())) {
            // We found a match! Return the specific category from the DB
            return { 
                isHarmful: true, 
                match: rule.keyword, 
                category: rule.category || 'Manual' 
            };
        }
    }

    // 3. No matches found
    return { isHarmful: false };
}

module.exports = { analyzeContent };