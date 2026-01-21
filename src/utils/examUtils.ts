export const calculateScore = (correctAnswers: number, totalQuestions: number): number => {
  if (totalQuestions === 0) return 0;
  return Math.round((correctAnswers / totalQuestions) * 100 * 100) / 100; // Round to 2 decimal places
};

export const determinePassFail = (score: number, passingGrade: number = 60): 'pass' | 'fail' => {
  return score >= passingGrade ? 'pass' : 'fail';
};

export const validateExamAnswers = (answers: any[]): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!Array.isArray(answers)) {
    errors.push('Answers must be an array');
    return { isValid: false, errors };
  }

  answers.forEach((answer, index) => {
    if (!answer.question_id) {
      errors.push(`Answer ${index + 1}: question_id is required`);
    }
    
    if (!answer.selected_option || !['A', 'B', 'C', 'D'].includes(answer.selected_option)) {
      errors.push(`Answer ${index + 1}: selected_option must be A, B, C, or D`);
    }
  });

  return { isValid: errors.length === 0, errors };
};

export const formatExamDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
};

export const isExamTimeExpired = (startTime: Date, durationMinutes: number): boolean => {
  const now = new Date();
  const endTime = new Date(startTime.getTime() + (durationMinutes * 60 * 1000));
  return now > endTime;
};