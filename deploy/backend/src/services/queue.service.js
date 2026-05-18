const { Queue, Worker, QueueEvents } = require('bullmq');
const IORedis = require('ioredis');
const { processPixelEvent } = require('./lead.service');

let connection;
let pixelQueue;
let worker;

/**
 * Get or create the Redis connection
 */
const getRedisConnection = () => {
  if (!connection) {
    connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      retryStrategy: (times) => {
        if (times > 10) return null;
        return Math.min(times * 100, 3000);
      },
    });

    connection.on('error', (err) => {
      console.error('Redis error:', err.message);
    });

    connection.on('connect', () => {
      console.log('✅ Redis connected');
    });
  }
  return connection;
};

/**
 * Enqueue a pixel event for async processing
 */
const enqueuePixelEvent = async (eventData) => {
  try {
    if (!pixelQueue) {
      pixelQueue = new Queue('pixel-events', {
        connection: getRedisConnection(),
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: 100,
          removeOnFail: 50,
        },
      });
    }

    await pixelQueue.add('process-event', eventData, {
      priority: eventData.type === 'FORM_SUBMIT' || eventData.type === 'DEMO_REQUEST' ? 1 : 10,
    });
  } catch (err) {
    // Queue failure must NOT break the pixel response
    console.error('Queue enqueue error (non-fatal):', err.message);
  }
};

/**
 * Start the BullMQ worker to process pixel events
 */
const startQueueWorker = () => {
  try {
    const conn = getRedisConnection();

    worker = new Worker(
      'pixel-events',
      async (job) => {
        const eventData = job.data;
        console.log(`📦 Processing event: ${eventData.type} from ${eventData.ip || 'unknown'}`);
        await processPixelEvent(eventData);
      },
      {
        connection: conn,
        concurrency: 5,
        limiter: { max: 100, duration: 1000 }, // 100 jobs/sec max
      }
    );

    worker.on('completed', (job) => {
      console.log(`✅ Job ${job.id} (${job.data.type}) completed`);
    });

    worker.on('failed', (job, err) => {
      console.error(`❌ Job ${job?.id} failed:`, err.message);
    });

    worker.on('error', (err) => {
      console.error('Worker error:', err.message);
    });

    console.log('🔄 Queue worker started');
  } catch (err) {
    // Worker failure should not crash the app
    console.error('Failed to start queue worker (non-fatal):', err.message);
    console.warn('⚠️  Running in degraded mode — events will be processed synchronously');

    // Fallback: process synchronously when Redis is unavailable
    startSyncFallback();
  }
};

/**
 * Fallback when Redis is unavailable — process events synchronously
 * This ensures the app still works without Redis in development
 */
const startSyncFallback = () => {
  const originalEnqueue = module.exports.enqueuePixelEvent;

  module.exports.enqueuePixelEvent = async (eventData) => {
    try {
      await processPixelEvent(eventData);
    } catch (err) {
      console.error('Sync processing error (non-fatal):', err.message);
    }
  };
};

module.exports = {
  enqueuePixelEvent,
  startQueueWorker,
  getRedisConnection,
};
