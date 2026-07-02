/**
 * Redis 组件基类
 * 提供所有 Redis 组件的公共功能：key 前缀管理、过期时间设置、Redis 实例访问等
 */
import type VRedis from "../VRedis";
import type Redis from "ioredis";
import { type RedisConfig } from "../RedisConfig";

export class RedisBase {
  readonly redis: Redis;
  readonly options: RedisConfig;
  readonly vRedis: VRedis;
  readonly keyHeader: string;
  readonly defaultExpireTime: number;
  readonly defaultTimeout: number;
  readonly throwExpireError: boolean;
  readonly defaultRetryTimes: number;
  readonly defaultRetryDelaySeconds: number;

  constructor (vRedis: VRedis) {
    this.vRedis = vRedis;
    this.redis = vRedis.getRedis();
    this.options = vRedis.getOptions();

    this.keyHeader = this.options.keyHeader;
    this.defaultExpireTime = this.options.defaultExpireTime;
    this.defaultTimeout = this.options.defaultTimeout;
    this.throwExpireError = this.options.throwExpireError;
    this.defaultRetryTimes = this.options.defaultRetryTimes;
    this.defaultRetryDelaySeconds = this.options.defaultRetryDelaySeconds;
  }

  /** 获取 VRedis 实例 */
  getVRedis (): VRedis {
    return this.vRedis;
  }

  /** 获取 ioredis 实例 */
  getRedis (): Redis {
    return this.redis;
  }

  /**
   * 设置过期时间（内部调用，key 已经添加过前缀）
   * @param newKey - 已转换的 key
   * @param time - 过期时间（秒），不传则使用默认值
   * @returns 1 表示成功
   */
  async expireInSide (newKey: string, time?: number): Promise<number> {
    if (time == null) {
      time = this.defaultExpireTime;
    }

    if (!this.throwExpireError) {
      try {
        return await this.redis.expire(newKey, time);
      } catch (err) {
        return 1;
      }
    }
    return await this.redis.expire(newKey, time);
  }

  /**
   * 为原始 key 添加前缀
   * @param orgKey - 原始 key
   * @returns 添加前缀后的 key
   */
  addKeyHeader (orgKey = ""): string {
    return this.keyHeader + orgKey;
  }

  /**
   * 批量为 key 添加前缀
   * @param args - key-value 对象
   * @returns 添加前缀后的新对象
   */
  mAddKeyHeader (args: Record<string, any>): Record<string, any> {
    const newArgs: Record<string, any> = {};
    for (const key of Object.keys(args)) {
      newArgs[this.addKeyHeader(key)] = args[key];
    }
    return newArgs;
  }

  /**
   * 移除 key 的前缀，还原为原始 key
   * @param dbKey - 数据库中的 key
   * @returns 移除前缀后的原始 key
   */
  removeKeyHeader (dbKey: string): string {
    return dbKey.replace(this.keyHeader, "");
  }
}
