const { ai, model } = require('../../config/ai');

const generateResponse = async (prompt) => {
    const response = await ai.interactions.create({
        model,
        input: prompt
    });

    return response.output_text;
};

module.exports = {
    generateResponse
};