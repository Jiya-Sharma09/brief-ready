const { ai, model } = require('../../config/ai');

const generateStructuredResponse = async (prompt, responseSchema) => {
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            temperature: 0.2,
            responseMimeType: 'application/json',
            responseSchema
        }
    });

    if (!response.text) {
        throw new Error('Gemini returned an empty response');
    }

    try {
        return JSON.parse(response.text);
    } catch {
        throw new Error('Gemini returned invalid JSON');
    }
};

module.exports = { generateStructuredResponse };