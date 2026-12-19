type LogLevel = 'info' | 'warn' | 'error';

const REDACTED_KEYS = new Set([
  'authorization',
  'password',
  'passwordhash',
  'password_hash',
  'jwtsecret',
  'jwt_secret',
  'demo_user_password',
  'token',
  'secret',
]);

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value !== null && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(key.toLowerCase())) {
        output[key] = '[REDACTED]';
      } else {
        output[key] = redact(entry);
      }
    }
    return output;
  }
  return value;
}

function writeLog(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  const payload: Record<string, unknown> = {
    level,
    message,
    timestamp: new Date().toISOString(),
  };

  if (meta) {
    Object.assign(payload, redact(meta) as Record<string, unknown>);
  }

  const line = JSON.stringify(payload);
  if (level === 'error') {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    writeLog('info', message, meta);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    writeLog('warn', message, meta);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    writeLog('error', message, meta);
  },
};
