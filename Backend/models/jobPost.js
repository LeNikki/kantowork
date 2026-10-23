class JobPost {
    constructor({
        id,
        employerId = null,
        employerName = null,
        title,
        description,
        category,
        budget,
        location,
        arrangement,
        status = 'active',
        applicants = 0,
        createdAt,
    }) {
        this.id = id;
        this.employerId = employerId;
        this.employerName = employerName;
        this.title = title;
        this.description = description;
        this.category = category;
        this.budget = budget;
        this.location = location;
        this.arrangement = arrangement;
        this.status = status;
        this.applicants = applicants;
        this.createdAt = createdAt;
    }

    static fromRow(row) {
        return new JobPost({
            id: row.id,
            employerId: row.employer_id,
            employerName: row.employer_name ?? null,
            title: row.title,
            description: row.description,
            category: row.category,
            budget: row.budget,
            location: row.location,
            arrangement: row.arrangement,
            status: row.status,
            applicants: row.applicants,
            createdAt:
                row.created_at instanceof Date
                    ? row.created_at.toISOString()
                    : row.created_at,
        });
    }

    toJSON() {
        return {
            id: this.id,
            employerId: this.employerId,
            employerName: this.employerName,
            title: this.title,
            description: this.description,
            category: this.category,
            budget: this.budget,
            location: this.location,
            arrangement: this.arrangement,
            status: this.status,
            applicants: this.applicants,
            createdAt: this.createdAt,
        };
    }
}

module.exports = JobPost;
