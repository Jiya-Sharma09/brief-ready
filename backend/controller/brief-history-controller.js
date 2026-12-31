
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


async function updateBrief(req, res) {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const updates = req.body;

        const allowedFields = {
            projectTitle: "project_title",
            clientName: "client_name",
            originalRequest: "original_request",
            analysis: "analysis",
            draftEmail: "draft_email"
        };

        const keys = Object.keys(updates);

        if (keys.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        // Reject fields that are not editable through this API.
        const invalidFields = keys.filter(
            key => !Object.hasOwn(allowedFields, key)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Invalid fields: ${invalidFields.join(", ")}`
            });
        }

        const setClauses = [];
        const values = [];

        for (const key of keys) {
            const value = updates[key];

            // Validate each field.
            if (key === "projectTitle" || key === "originalRequest") {
                if (typeof value !== "string" || !value.trim()) {
                    return res.status(400).json({
                        success: false,
                        message: `${key} must be a non-empty string`
                    });
                }
            }

            if (key === "clientName" || key === "draftEmail") {
                if (value !== null && typeof value !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: `${key} must be a string or null`
                    });
                }
            }

            if (key === "analysis") {
                if (
                    value === null ||
                    typeof value !== "object" ||
                    Array.isArray(value)
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "analysis must be a valid JSON object"
                    });
                }
            }

            values.push(
                key === "analysis" ? JSON.stringify(value) : value
            );

            const column = allowedFields[key];
            const placeholder = `$${values.length}`;

            if (key === "analysis") {
                setClauses.push(`${column} = ${placeholder}::jsonb`);
            } else {
                setClauses.push(`${column} = ${placeholder}`);
            }
        }

        // Automatically update the modification timestamp.
        setClauses.push("updated_at = CURRENT_TIMESTAMP");

        // Add ID and user ID for ownership verification.
        values.push(id);
        const idPlaceholder = `$${values.length}`;

        values.push(userId);
        const userPlaceholder = `$${values.length}`;

        const query = `
            UPDATE briefs
            SET ${setClauses.join(", ")}
            WHERE id = ${idPlaceholder}
              AND user_id = ${userPlaceholder}
            RETURNING
                id,
                project_title AS "projectTitle",
                client_name AS "clientName",
                original_request AS "originalRequest",
                analysis,
                draft_email AS "draftEmail",
                status,
                created_at AS "createdAt",
                updated_at AS "updatedAt"
        `;

        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Brief not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Brief updated successfully",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Update brief error:", error);

        if (error.code === "22P02") {
            return res.status(400).json({
                success: false,
                message: "Invalid brief ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update brief"
        });
    }
}


module.exports = {
    createBrief,
    getBriefHistory,
    getBriefById,
    updateBrief
};
