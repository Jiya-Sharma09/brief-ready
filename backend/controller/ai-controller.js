const { analyzeRequest } = require('../services/ai/analysis.service');
const { validateAnalysis } = require('../services/ai/validation.service');

const analyzeProject = async (req, res) => {
    try {
        const {
            requestText,
            projectTitle = '',
            clientName = '',
            preferences = {}
        } = req.body;

        if (!requestText || typeof requestText !== 'string' || !requestText.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Project request is required'
            });
        }

        if (requestText.length > 12000) {
            return res.status(400).json({
                success: false,
                message: 'Project request exceeds the 12000 character limit'
            });
        }

        const tone = preferences.tone || 'professional';
        const length = preferences.length || 'standard';

        const validTones = ['professional', 'friendly', 'direct'];
        const validLengths = ['short', 'standard', 'long'];

        if (!validTones.includes(tone) || !validLengths.includes(length)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid tone or length preference'
            });
        }

        const input = {
            requestText: requestText.trim(),
            projectTitle,
            clientName,
            tone,
            length
        };

        const analysis = await analyzeRequest(input);

        const validatedAnalysis = validateAnalysis(
            analysis,
            input.requestText
        );

        return res.status(200).json({
            success: true,
            data: {
                projectTitle,
                clientName,
                originalRequest: input.requestText,
                preferences: { tone, length },
                ...validatedAnalysis
            }
        });

    } catch (error) {
        console.error('AI Analysis Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to analyse the project request. Please try again.'
        });
    }
};

module.exports = { analyzeProject };