const { GoogleGenAI } = require('@google/genai');

if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing from environment variables');
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

module.exports = {
    ai,
    model
};