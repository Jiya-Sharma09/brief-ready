
const pool = require('../config/db');

// POST /api/briefs/save-brief
const createBrief = async (req, res) => {
    try {
        const userId = req.user.id;

        const {
            projectTitle,
            clientName,
            originalRequest,
            analysis,
            draftEmail = null
        } = req.body;

        // Validate required fields
        if (
            typeof projectTitle !== 'string' ||
            !projectTitle.trim() ||
            typeof originalRequest !== 'string' ||
            !originalRequest.trim() ||
            !analysis ||
            typeof analysis !== 'object' ||
            Array.isArray(analysis)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Project title, original request and valid analysis are required'
            });
        }

        if (
            clientName !== undefined &&
            clientName !== null &&
            typeof clientName !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Client name must be a string'
            });
        }

        if (draftEmail !== null && typeof draftEmail !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Draft email must be a string'
            });
        }

        const result = await pool.query(
            `INSERT INTO briefs
                (user_id, project_title, client_name,
                 original_request, analysis, draft_email)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING
                id,
                project_title AS "projectTitle",
                client_name AS "clientName",
                status,
                created_at AS "createdAt"`,
            [
                userId,
                projectTitle.trim(),
                clientName?.trim() || null,
                originalRequest.trim(),
                JSON.stringify(analysis),
                draftEmail
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Brief saved successfully',
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Create Brief Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to save brief'
        });
    }
};


// GET /api/briefs
const getBriefHistory = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT
                id,
                project_title AS "projectTitle",
                client_name AS "clientName",
                analysis->>'summary' AS summary,
                analysis->'statistics' AS statistics,
                status,
                created_at AS "createdAt",
                updated_at AS "updatedAt"
             FROM briefs
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            data: result.rows
        });

    } catch (error) {
        console.error('Get Brief History Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve brief history'
        });
    }
};


// GET /api/briefs/:id
const getBriefById = async (req, res) => {
    try {
        const userId = req.user.id;
        const briefId = req.params.id;

        const result = await pool.query(
            `SELECT
                id,
                project_title AS "projectTitle",
                client_name AS "clientName",
                original_request AS "originalRequest",
                analysis,
                draft_email AS "draftEmail",
                status,
                created_at AS "createdAt",
                updated_at AS "updatedAt"
             FROM briefs
             WHERE id = $1 AND user_id = $2`,
            [briefId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Brief not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: result.rows[0]
        });

    } catch (error) {
        console.error('Get Brief By ID Error:', error);

        if (error.code === '22P02') {
            return res.status(400).json({
                success: false,
                message: 'Invalid brief ID'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve brief'
        });
    }
};

module.exports = {
    createBrief,
    getBriefHistory,
    getBriefById
};
