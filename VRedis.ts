/**
 * VRedis - 基于 ioredis 的 Redis 客户端封装
 * 提供字符串、哈希、集合、有序集合、列表、事务等完整的 Redis 操作
 */

import Redis, { type RedisOptions } from "ioredis";
import { RedisKey } from "./components/RedisKey";
import { RedisAdvanced } from "./components/RedisAdvanced";
import RedisSet from "./components/RedisSet";
import { type VRedisOptions } from "./type";
import RedisString from "./components/RedisString";
import { RedisList } from "./components/RedisList";
import { RedisHash } from "./components/RedisHash";
import { RedisSortedSet } from "./components/RedisSortedSet";
import { RedisTransaction } from "./components/RedisTransaction";
import { RedisConfig } from "./RedisConfig";

/**
 * VRedis 主类
 * 封装 ioredis，提供统一的 Redis 操作接口
 */
class VRedis {
  private readonly $redis: Redis;
  private readonly $options: RedisConfig;
  private readonly $redisKey: RedisKey;
  private readonly $redisAdvanced: RedisAdvanced;
  private readonly $redisSet: RedisSet;
  private readonly $redisString: RedisString;
  private readonly $redisList: RedisList;
  private readonly $redisHash: RedisHash;
  private readonly $redisSortedSet: RedisSortedSet;
  private readonly $redisTransaction: RedisTransaction;

  constructor (config: RedisOptions, options?: VRedisOptions) {
    this.$redis = new Redis(config);
    this.$options = new RedisConfig(options);

    this.$redisKey = new RedisKey(this);
    this.$redisSet = new RedisSet(this);
    this.$redisAdvanced = new RedisAdvanced(this);
    this.$redisString = new RedisString(this);
    this.$redisList = new RedisList(this);
    this.$redisHash = new RedisHash(this);
    this.$redisSortedSet = new RedisSortedSet(this);
    this.$redisTransaction = new RedisTransaction(this);
  }

  /**
   * 获取底层 ioredis 实例
   * @returns ioredis Redis 对象
   */
  getRedis (): Redis {
    return this.$redis;
  }

  /**
   * 获取配置选项
   * @returns RedisConfig 对象
   */
  getOptions (): RedisConfig {
    return this.$options;
  }

  /**
   * 获取 Redis Key 操作接口
   * @returns RedisKey 对象
   */
  getRedisKey (): RedisKey {
    return this.$redisKey;
  }

  /**
   * 获取 Redis Set 操作接口
   * @returns RedisSet 对象
   */
  getRedisSet (): RedisSet {
    return this.$redisSet;
  }

  /**
   * 获取 Redis 高级操作接口（JSON、锁等）
   * @returns RedisAdvanced 对象
   */
  getRedisAdvanced (): RedisAdvanced {
    return this.$redisAdvanced;
  }

  /**
   * 获取 Redis String 操作接口
   * @returns RedisString 对象
   */
  getRedisString (): RedisString {
    return this.$redisString;
  }

  /**
   * 获取 Redis List 操作接口
   * @returns RedisList 对象
   */
  getRedisList (): RedisList {
    return this.$redisList;
  }

  /** 删除 key */
  async delete (key: string): Promise<number> {
    return await this.$redisKey.delete(key);
  }

  /** 设置 key 的过期时间 */
  async expire (key: string, time: number = 60): Promise<void> {
    await this.$redisKey.expire(key, time);
  }

  /** 获取字符串值 */
  async get (key: string): Promise<string | null> {
    return await this.$redisString.get(key);
  }

  /** 设置字符串值 */
  async set (key: string, value: string, seconds?: number): Promise<void> {
    await this.$redisString.set(key, value, seconds);
  }

  /**
   * 获取 JSON 数据
   * @param key - Redis key
   * @returns 解析后的对象，或 null
   */
  async getJSON<T = unknown> (key: string): Promise<T | null> {
    return await this.$redisAdvanced.getJSON<T>(key);
  }

  /**
   * 设置 JSON 数据
   * @param key - Redis key
   * @param json - 要存储的数据
   * @param seconds - 可选，过期时间（秒）
   */
  async setJSON (key: string, json: unknown, seconds?: number): Promise<void> {
    await this.$redisAdvanced.setJSON(key, json, seconds);
  }
}

export default VRedis;
