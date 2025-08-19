export const THROTTLER_CONFIG = {
  ENDPOINTS: {
    CRITICAL: {
      name: 'critical',
      ttl: 60000,
      limit: 5,
      description: 'For uploads and critical operations',
    },

    MODERATE: {
      name: 'moderate',
      ttl: 60000,
      limit: 10,
      description: 'For text log processing',
    },

    FREQUENT: {
      name: 'frequent',
      ttl: 60000,
      limit: 30,
      description: 'For global ranking and popular APIs',
    },

    READ_HEAVY: {
      name: 'read_heavy',
      ttl: 60000,
      limit: 50,
      description: 'For listings and data queries',
    },

    DEFAULT: {
      name: 'default',
      ttl: 60000,
      limit: 60,
      description: 'Default rate limiting for entire API',
    },
  },

  ENVIRONMENT: {
    PRODUCTION: {
      multiplier: 0.8,
      enableBlacklist: true,
      logViolations: true,
    },
    DEVELOPMENT: {
      multiplier: 1.5,
      enableBlacklist: false,
      logViolations: false,
    },
  },

  HEADERS: {
    LIMIT: 'X-RateLimit-Limit',
    REMAINING: 'X-RateLimit-Remaining',
    RESET: 'X-RateLimit-Reset',
    RETRY_AFTER: 'Retry-After',
  },

  MESSAGES: {
    RATE_LIMIT_EXCEEDED: 'Request rate exceeded. Please try again in a few seconds.',
    UPLOAD_LIMIT_EXCEEDED: 'Upload limit exceeded. Please wait before sending another file.',
    API_LIMIT_EXCEEDED: 'API query limit exceeded. Please reduce request frequency.',
  },
} as const;

export function calculateLimit(baseLimit: number, isProduction: boolean): number {
  const config = THROTTLER_CONFIG.ENVIRONMENT;
  const multiplier = isProduction ? config.PRODUCTION.multiplier : config.DEVELOPMENT.multiplier;
  return Math.ceil(baseLimit * multiplier);
}

export type ThrottlerEndpointType = keyof typeof THROTTLER_CONFIG.ENDPOINTS;
export type ThrottlerConfigType = (typeof THROTTLER_CONFIG.ENDPOINTS)[ThrottlerEndpointType];
