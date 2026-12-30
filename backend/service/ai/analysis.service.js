const analysisSchema = {
    type: 'OBJECT',
    properties: {
        summary: { type: 'STRING' },

        statistics: {
            type: 'OBJECT',
            properties: {
                confirmed: { type: 'INTEGER' },
                unclear: { type: 'INTEGER' },
                missing: { type: 'INTEGER' }
            },
            required: ['confirmed', 'unclear', 'missing']
        },

        requirements: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    id: { type: 'STRING' },
                    title: { type: 'STRING' },
                    category: { type: 'STRING' },
                    status: {
                        type: 'STRING',
                        enum: ['confirmed', 'unclear']
                    },
                    description: { type: 'STRING' },
                    evidence: {
                        type: 'OBJECT',
                        properties: {
                            quote: { type: 'STRING' }
                        },
                        required: ['quote']
                    }
                },
                required: [
                    'id', 'title', 'category',
                    'status', 'description', 'evidence'
                ]
            }
        },

        ambiguities: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    phrase: { type: 'STRING' },
                    explanation: { type: 'STRING' },
                    question: { type: 'STRING' }
                },
                required: ['phrase', 'explanation', 'question']
            }
        },

        missingDecisions: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    decision: { type: 'STRING' },
                    importance: {
                        type: 'STRING',
                        enum: ['high', 'medium', 'low']
                    },
                    explanation: { type: 'STRING' }
                },
                required: ['decision', 'importance', 'explanation']
            }
        },

        brief: {
            type: 'OBJECT',
            properties: {
                overview: { type: 'STRING' },
                objectives: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                },
                confirmedScope: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                },
                unresolvedFields: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                }
            },
            required: [
                'overview', 'objectives',
                'confirmedScope', 'unresolvedFields'
            ]
        },

        checklist: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    id: { type: 'STRING' },
                    task: { type: 'STRING' }
                },
                required: ['id', 'task']
            }
        },

        questions: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    id: { type: 'STRING' },
                    priority: {
                        type: 'STRING',
                        enum: ['high', 'medium', 'low']
                    },
                    question: { type: 'STRING' }
                },
                required: ['id', 'priority', 'question']
            }
        }
    },
    required: [
        'summary',
        'statistics',
        'requirements',
        'ambiguities',
        'missingDecisions',
        'brief',
        'checklist',
        'questions'
    ]
};

const { generateStructuredResponse } = require('./gemini.service');
const { buildAnalysisPrompt } = require('./prompt.service');

const analyzeRequest = async (input) => {
    const prompt = buildAnalysisPrompt(input);

    const result = await generateStructuredResponse(
        prompt,
        analysisSchema
    );

    return result;
};

module.exports = { analyzeRequest };