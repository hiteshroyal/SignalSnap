const { calculateScore, getStatusFromScore } = require('../../src/services/scoring.service');

// Mock Prisma
jest.mock('@prisma/client', () => {
  const mockEvents = [
    { type: 'PAGE_VIEW', timestamp: new Date() },
    { type: 'PRICING_VIEW', timestamp: new Date() },
    { type: 'BUTTON_CLICK', timestamp: new Date() },
    { type: 'FORM_SUBMIT', timestamp: new Date() },
  ];

  const mockRules = [
    { id: '1', eventType: 'PAGE_VIEW', weight: 5, maxScore: 100, isActive: true },
    { id: '2', eventType: 'PRICING_VIEW', weight: 25, maxScore: 100, isActive: true },
    { id: '3', eventType: 'BUTTON_CLICK', weight: 10, maxScore: 100, isActive: true },
    { id: '4', eventType: 'FORM_SUBMIT', weight: 30, maxScore: 100, isActive: true },
  ];

  return {
    PrismaClient: jest.fn().mockImplementation(() => ({
      scoringRule: {
        findMany: jest.fn().mockResolvedValue(mockRules),
      },
      signalEvent: {
        findMany: jest.fn().mockResolvedValue(mockEvents),
      },
      lead: {
        update: jest.fn().mockResolvedValue({ id: 'test-id', score: 70, status: 'ACTIVE' }),
      },
    })),
  };
});

describe('Scoring Service', () => {
  describe('calculateScore', () => {
    it('should return a score between 0 and 100', async () => {
      const score = await calculateScore('test-lead-id');
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });

    it('should calculate non-zero score for active events', async () => {
      const score = await calculateScore('test-lead-id');
      expect(score).toBeGreaterThan(0);
    });
  });

  describe('getStatusFromScore', () => {
    it('should return HOT for score >= 80', () => {
      expect(getStatusFromScore(80)).toBe('HOT');
      expect(getStatusFromScore(95)).toBe('HOT');
      expect(getStatusFromScore(100)).toBe('HOT');
    });

    it('should return ACTIVE for score 50-79', () => {
      expect(getStatusFromScore(50)).toBe('ACTIVE');
      expect(getStatusFromScore(65)).toBe('ACTIVE');
      expect(getStatusFromScore(79)).toBe('ACTIVE');
    });

    it('should return NEW for score < 50', () => {
      expect(getStatusFromScore(0)).toBe('NEW');
      expect(getStatusFromScore(19)).toBe('NEW');
      expect(getStatusFromScore(49)).toBe('NEW');
    });
  });
});
