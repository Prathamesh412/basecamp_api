const logDirectory = process.env.LOG_DIR || "logs";
import winston from 'winston';
import fs from "fs";
import path from "path";
import { createLogger, format, transports } from "winston";
import "winston-daily-rotate-file";

// Ensure log directory exists
if (!fs.existsSync(logDirectory)) {
  fs.mkdirSync(logDirectory);
}

// const logger = createLogger({
//   level: 'warn',
//   format: format.combine(
//     format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
//     format.printf(info => `${info.timestamp} ${info.level}: ${info.message}`)
//   ),
//   transports: [
//     new transports.File({ filename: path.join(logDirectory, 'error.log'), level: 'error' }),
//     new transports.File({ filename: path.join(logDirectory, 'combined.log') }),
//   ],
// });

const fileRotateTransport = new winston.transports.DailyRotateFile({
  filename: "logs/combined-%DATE%.log",
  datePattern: "YYYY-MM-DD",
  zippedArchive: true,
  handleExceptions: true,
  maxFiles: "1d",
});

// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
const testLogger = winston.createLogger({
  transports: [
    new transports.Console({
      level: process.env.LOG_LEVEL || "info",
      format: format.combine(
        format.colorize(),
        format.printf(
          (info) => `${info.timestamp} ${info.level}: ${info.message}`
        )
      ),
    }),
    fileRotateTransport,
  ],
});

export default testLogger;
