// Progress ids. No React here.

/** Stable id for progress: unit number plus the question's own id. Template ids start "template:". */
export const progressId = (unit: number | 'template', questionId: string) => `${unit}:${questionId}`;
