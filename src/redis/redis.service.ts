import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';

function normalizeCacheKey(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeCacheKey);
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, normalizeCacheKey(item)]),
    );
  }

  return value;
}

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);
  private redisClient: Redis | null | undefined;

  constructor(private readonly configService: ConfigService) {}

  async getOrLoad<T>(
    namespace: string,
    params: unknown,
    loader: () => Promise<T>,
    ttlSeconds = 300,
  ): Promise<T> {
    const client = this.getClient();
    if (!client) return loader();

    const serializedParams =
      JSON.stringify(normalizeCacheKey(params)) ?? 'null';
    const paramsHash = createHash('sha256')
      .update(serializedParams)
      .digest('hex');
    const environment = process.env.NODE_ENV || 'development';
    const cacheKey = `vrindavan:customer:public:v1:${environment}:${namespace}:${paramsHash}`;

    try {
      const cached = await client.get<T>(cacheKey);
      if (cached !== null) return cached;
    } catch (error) {
      this.logger.error(
        `Redis cache read failed for ${namespace}; loading from source`,
        error instanceof Error ? error.stack : String(error),
      );
      return loader();
    }

    const result = await loader();
    try {
      await client.set(cacheKey, result, { ex: ttlSeconds });
    } catch (error) {
      this.logger.error(
        `Redis cache write failed for ${namespace}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return result;
  }

  private getClient(): Redis | null {
    if (this.redisClient !== undefined) return this.redisClient;

    const url = this.configService
      .get<string>('UPSTASH_REDIS_REST_URL')
      ?.trim();
    const token = this.configService
      .get<string>('UPSTASH_REDIS_REST_TOKEN')
      ?.trim();

    if (!url || !token) {
      this.logger.warn(
        'Redis response caching is disabled: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required',
      );
      this.redisClient = null;
      return this.redisClient;
    }

    try {
      this.redisClient = new Redis({ url, token });
    } catch (error) {
      this.logger.error(
        'Redis client initialization failed; response caching is disabled',
        error instanceof Error ? error.stack : String(error),
      );
      this.redisClient = null;
    }

    return this.redisClient;
  }
}
