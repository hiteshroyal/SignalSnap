/**
 * Winston Logger — SignalSnap v2
 * Structured logging with daily rotation in production
 */
const { createLogger, format, transports } = require('winston');
const path = require('path');

const { combine, timestamp, printf, colorize, errors, json } = format;

// Human-readable dev format
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, ...meta }) => {
    let msg = `${timestamp} [${level}] ${message}`;
    if (stack) msg += `\n${stack}`;
    if (Object.keys(meta).length > 0) msg += ` ${JSON.stringify(meta)}`;
    return msg;
  })
);

// JSON format for production (log aggregation tools)
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const isProd = process.env.NODE_ENV === 'production';

const logger = createLogger({
  level: isProd ? 'info' : 'debug',
  format: isProd ? prodFormat : devFormat,
  transports: [
    new transports.Console(),
    ...(isProd
      ? [
          new transports.File({
            filename: path.join('logs', 'error.log'),
            level: 'error',
          }),
          new transports.File({
            filename: path.join('logs', 'combined.log'),
          }),
        ]
      : []),
  ],
});

module.exports = logger;
