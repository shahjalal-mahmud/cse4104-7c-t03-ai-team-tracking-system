// BR-29: students never see ai_reviewed or graded
export const toStudentStatus = (stored) => (stored === 'published' ? 'published' : 'submitted');