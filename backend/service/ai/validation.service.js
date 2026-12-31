const validateAnalysis = (result, originalRequest) => {
    if (!result || !Array.isArray(result.requirements)) {
        throw new Error('Invalid analysis structure');
    }

    for (const requirement of result.requirements) {
        const quote = requirement.evidence?.quote;

        if (!quote || !originalRequest.includes(quote)) {
            throw new Error(
                `Invalid evidence for requirement: ${requirement.title}`
            );
        }
    }

    const confirmed = result.requirements.filter(
        item => item.status === 'confirmed'
    ).length;

    const unclear = result.requirements.filter(
        item => item.status === 'unclear'
    ).length;

    const missing = result.missingDecisions.length;

    result.statistics = {
        confirmed,
        unclear,
        missing
    };

    return result;
};

module.exports = { validateAnalysis };