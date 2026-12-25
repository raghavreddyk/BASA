export interface TrustScore {
  score: number;
  factors: {
    verification: number;
    stays: number;
    ratings: number;
    streak: number;
  };
  level: 'bronze' | 'silver' | 'gold' | 'platinum';
  nextLevel: string | null;
}

export function calculateTrustScore(user: {
  verified: boolean;
  completedStays: number;
  onTimeStreak: number;
  averageRating?: number;
}): TrustScore {
  const verificationScore = user.verified ? 30 : 0;
  const staysScore = Math.min(user.completedStays * 5, 30);
  const ratingsScore = user.averageRating ? Math.round(user.averageRating * 20) / 10 : 0;
  const streakScore = Math.min(user.onTimeStreak * 2, 10);

  const totalScore = verificationScore + staysScore + ratingsScore + streakScore;

  let level: TrustScore['level'] = 'bronze';
  let nextLevel: string | null = null;

  if (totalScore >= 85) {
    level = 'platinum';
    nextLevel = null;
  } else if (totalScore >= 65) {
    level = 'gold';
    nextLevel = 'Platinum at 85+ trust score';
  } else if (totalScore >= 45) {
    level = 'silver';
    nextLevel = 'Gold at 65+ trust score';
  } else {
    level = 'bronze';
    nextLevel = 'Silver at 45+ trust score';
  }

  return {
    score: totalScore,
    factors: {
      verification: verificationScore,
      stays: staysScore,
      ratings: ratingsScore,
      streak: streakScore,
    },
    level,
    nextLevel,
  };
}

export function getTierName(tier: 'bronze' | 'silver' | 'gold' | 'platinum'): string {
  const names = {
    bronze: 'Bronze',
    silver: 'Silver',
    gold: 'Gold',
    platinum: 'Platinum',
  };
  return names[tier];
}

export function getTierColor(tier: 'bronze' | 'silver' | 'gold' | 'platinum'): string {
  const colors = {
    bronze: '#cd7f32',
    silver: '#c0c0c0',
    gold: '#ffd700',
    platinum: '#e5e4e2',
  };
  return colors[tier];
}
