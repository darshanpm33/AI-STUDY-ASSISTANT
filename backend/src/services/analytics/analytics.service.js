const Subject = require('../../models/Subject');
const Note = require('../../models/Note');
const QuizAttempt = require('../../models/QuizAttempt');

const computeAdaptiveFromAttempts = (attempts = []) => {
  const topicStats = new Map();
  const difficultyStats = {
    easy: { total: 0, correct: 0 },
    medium: { total: 0, correct: 0 },
    hard: { total: 0, correct: 0 },
  };
  const subjectStats = new Map();

  for (const attempt of attempts) {
    const subjId = attempt.subjectId?._id
      ? String(attempt.subjectId._id)
      : String(attempt.subjectId || '');
    const subjName = attempt.subjectId?.name || 'Subject';

    if (subjId) {
      if (!subjectStats.has(subjId)) {
        subjectStats.set(subjId, {
          subjectId: subjId,
          subjectName: subjName,
          attempts: 0,
          totalScore: 0,
        });
      }
      const sEntry = subjectStats.get(subjId);
      sEntry.attempts += 1;
      sEntry.totalScore += attempt.score || 0;
    }

    for (const ans of attempt.answers || []) {
      const topic = (ans.topic || 'General').trim();
      const key = `${subjId}::${topic.toLowerCase()}`;
      if (!topicStats.has(key)) {
        topicStats.set(key, {
          topic,
          subjectId: subjId,
          subjectName: subjName,
          total: 0,
          correct: 0,
          incorrect: 0,
        });
      }
      const tEntry = topicStats.get(key);
      tEntry.total += 1;
      if (ans.isCorrect) tEntry.correct += 1;
      else tEntry.incorrect += 1;

      const diff = ans.difficulty || 'medium';
      if (difficultyStats[diff]) {
        difficultyStats[diff].total += 1;
        if (ans.isCorrect) difficultyStats[diff].correct += 1;
      }
    }
  }

  const topics = Array.from(topicStats.values()).map((t) => {
    const accuracy = t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0;
    let status = 'developing';
    if (accuracy < 60 || (t.incorrect >= 2 && accuracy < 70)) {
      status = 'weak';
    } else if (accuracy >= 80) {
      status = 'strong';
    }
    return { ...t, accuracy, status };
  });

  const weakTopics = topics
    .filter((t) => t.status === 'weak')
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect);

  const strongTopics = topics
    .filter((t) => t.status === 'strong')
    .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total);

  const developingTopics = topics.filter((t) => t.status === 'developing');

  const difficultyBreakdown = Object.entries(difficultyStats).map(([difficulty, stat]) => ({
    difficulty,
    total: stat.total,
    correct: stat.correct,
    accuracy: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
  }));

  const subjectPerformance = Array.from(subjectStats.values()).map((s) => ({
    subjectId: s.subjectId,
    subjectName: s.subjectName,
    attempts: s.attempts,
    averageScore: s.attempts > 0 ? Math.round(s.totalScore / s.attempts) : 0,
  }));

  const recommendations = [];
  if (attempts.length === 0) {
    recommendations.push({
      type: 'onboarding',
      priority: 'medium',
      title: 'Take your first diagnostic quiz',
      description: 'Upload a study note and generate an easy/medium quiz so DARSH GPT can map your strengths and weak topics.',
    });
  } else {
    for (const weak of weakTopics.slice(0, 3)) {
      recommendations.push({
        type: 'revise_weak_topic',
        priority: 'high',
        topic: weak.topic,
        subjectId: weak.subjectId,
        title: `Revise "${weak.topic}" before harder quizzes`,
        description: `Your accuracy in ${weak.topic} is ${weak.accuracy}% (${weak.incorrect} incorrect). Review flashcards or generate a revision summary first.`,
      });
    }

    const hardStat = difficultyBreakdown.find((d) => d.difficulty === 'hard');
    const medStat = difficultyBreakdown.find((d) => d.difficulty === 'medium');
    if (medStat && medStat.total >= 3 && medStat.accuracy >= 80 && (!hardStat || hardStat.total < 3)) {
      recommendations.push({
        type: 'level_up',
        priority: 'low',
        title: 'Ready for Hard difficulty',
        description: `You scored ${medStat.accuracy}% on Medium questions. Challenge yourself with a Hard quiz next.`,
      });
    }
  }

  return {
    weakTopics,
    strongTopics,
    developingTopics,
    difficultyBreakdown,
    subjectPerformance,
    recommendations,
  };
};

const getDashboardAnalytics = async (userId) => {
  const [totalSubjects, totalNotes, attempts] = await Promise.all([
    Subject.countDocuments({ userId }),
    Note.countDocuments({ userId }),
    QuizAttempt.find({ userId })
      .populate('subjectId', 'name color')
      .populate('quizId', 'title difficulty')
      .sort({ submittedAt: 1 })
      .lean(),
  ]);

  const totalQuizzesAttempted = attempts.length;
  const scores = attempts.map((a) => a.score || 0);
  const averageScore =
    totalQuizzesAttempted > 0
      ? Math.round(scores.reduce((acc, s) => acc + s, 0) / totalQuizzesAttempted)
      : 0;
  const bestScore = totalQuizzesAttempted > 0 ? Math.max(...scores) : 0;

  const adaptive = computeAdaptiveFromAttempts(attempts);

  const performanceTrends = attempts.slice(-12).map((a) => ({
    date: new Date(a.submittedAt || a.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    score: a.score,
    quizTitle: a.quizId?.title || 'Quiz',
  }));

  const recentActivity = [...attempts]
    .reverse()
    .slice(0, 6)
    .map((a) => ({
      _id: a._id,
      quizTitle: a.quizId?.title || 'Practice Quiz',
      subjectName: a.subjectId?.name || 'Subject',
      score: a.score,
      correctCount: a.correctCount,
      totalQuestions: a.totalQuestions,
      submittedAt: a.submittedAt || a.createdAt,
    }));

  return {
    summary: {
      totalSubjects,
      totalNotes,
      totalQuizzesAttempted,
      averageScore,
      bestScore,
    },
    weakestTopics: adaptive.weakTopics.slice(0, 5),
    strongestTopics: adaptive.strongTopics.slice(0, 5),
    difficultyBreakdown: adaptive.difficultyBreakdown,
    subjectPerformance: adaptive.subjectPerformance,
    performanceTrends,
    recentActivity,
    recommendations: adaptive.recommendations,
  };
};

module.exports = {
  computeAdaptiveFromAttempts,
  getDashboardAnalytics,
};
