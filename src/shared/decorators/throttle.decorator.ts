import { Throttle } from '@nestjs/throttler';
import {
  THROTTLER_CONFIG,
  ThrottlerEndpointType,
  calculateLimit,
} from '../config/throttler.config';

export const ThrottleCritical = () => {
  const config = THROTTLER_CONFIG.ENDPOINTS.CRITICAL;
  return Throttle({
    default: {
      limit: config.limit,
      ttl: config.ttl,
    },
  });
};

export const ThrottleModerate = () => {
  const config = THROTTLER_CONFIG.ENDPOINTS.MODERATE;
  return Throttle({
    default: {
      limit: config.limit,
      ttl: config.ttl,
    },
  });
};

export const ThrottleFrequent = () => {
  const config = THROTTLER_CONFIG.ENDPOINTS.FREQUENT;
  return Throttle({
    default: {
      limit: config.limit,
      ttl: config.ttl,
    },
  });
};

export const ThrottleReadHeavy = () => {
  const config = THROTTLER_CONFIG.ENDPOINTS.READ_HEAVY;
  return Throttle({
    default: {
      limit: config.limit,
      ttl: config.ttl,
    },
  });
};

export const ThrottleByType = (type: ThrottlerEndpointType, isProduction: boolean = false) => {
  const config = THROTTLER_CONFIG.ENDPOINTS[type];
  const adjustedLimit = calculateLimit(config.limit, isProduction);

  return Throttle({
    default: {
      limit: adjustedLimit,
      ttl: config.ttl,
    },
  });
};
