/**
 * Redis Key 操作封装
 * 提供 key 相关的 Redis 命令封装（删除、过期、重命名、查询等）
 */
import { RedisBase } from "./RedisBase";

export class RedisKey extends RedisBase {
  /**
   * 删除 key
   * @param key - Redis key
   * @returns 被成功删除的 key 的数量
   */
  async delete (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.del(key);
  }

  /**
   * 设置过期时间（外部调用）
   * @param key - Redis key
   * @param time - 过期时间（秒），默认 60s
   */
  async expire (key: string, time: number = 60): Promise<void> {
    key = this.addKeyHeader(key);
    await this.expireInSide(key, time);
  }

  /**
   * 返回 key 所储存的值的类型
   * @param key - Redis key
   * @returns 类型字符串（string/list/set/zset/hash/none）
   */
  async type (key: string): Promise<string> {
    key = this.addKeyHeader(key);
    return await this.redis.type(key);
  }

  /**
   * 设置 key 的过期时间，以毫秒为单位（绝对时间戳）
   * @param key - Redis key
   * @param unixTimeMilliseconds - UNIX 时间戳（毫秒）
   * @returns 1 表示设置成功，0 表示 key 不存在
   */
  async pExpireAt (key: string, unixTimeMilliseconds: number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.pexpireat(key, unixTimeMilliseconds);
  }

  /**
   * 修改 key 的名称
   * @param key - 原 key
   * @param newKey - 新 key
   */
  async rename (key: string, newKey: string): Promise<"OK"> {
    key = this.addKeyHeader(key);
    newKey = this.addKeyHeader(newKey);
    return await this.redis.rename(key, newKey);
  }

  /**
   * 移除 key 的过期时间，key 将永久保持
   * @param key - Redis key
   * @returns 1 表示成功，0 表示 key 不存在或没有设置过期时间
   */
  async persist (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.persist(key);
  }

  /**
   * 将当前数据库的 key 移动到指定的数据库
   * @param key - Redis key
   * @param db - 目标数据库编号
   * @returns 1 表示移动成功，0 表示 key 不存在或已在目标数据库中
   */
  async move (key: string, db: string | number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.move(key, db);
  }

  /**
   * 从当前数据库中随机返回一个 key
   * @returns 随机的 key，数据库为空时返回 null
   */
  async randomKey (): Promise<string | null> {
    const key = await this.redis.randomkey();

    if (key === null) {
      return key;
    }
    return this.removeKeyHeader(key);
  }

  /**
   * 序列化给定 key，并返回被序列化的值
   * @param key - Redis key
   * @returns 序列化后的值
   */
  async dump (key: string): Promise<string> {
    key = this.addKeyHeader(key);
    return await this.redis.dump(key);
  }

  /**
   * 以秒为单位返回 key 的剩余生存时间 (TTL)
   * @param key - Redis key
   * @returns 剩余时间（秒），-1 表示永不过期，-2 表示 key 不存在
   */
  async ttl (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.ttl(key);
  }

  /**
   * 以毫秒为单位返回 key 的剩余过期时间
   * @param key - Redis key
   * @returns 剩余时间（毫秒），-1 表示永不过期，-2 表示 key 不存在
   */
  async pttl (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.pttl(key);
  }

  /**
   * 仅当 newkey 不存在时，将 key 改名为 newkey
   * @param key - 原 key
   * @param newKey - 新 key
   * @returns 1 表示成功，0 表示 newkey 已存在
   */
  async renamenx (key: string, newKey: string): Promise<number> {
    key = this.addKeyHeader(key);
    newKey = this.addKeyHeader(newKey);
    return await this.redis.renamenx(key, newKey);
  }

  /**
   * 检查给定 key 是否存在
   * @param keys - 要检查的 key 数组
   * @returns 存在的 key 数量
   */
  async exists (keys: string[]): Promise<number> {
    keys = keys.map(key => this.addKeyHeader(key));
    return await this.redis.exists(keys);
  }

  /**
   * 为 key 设置过期时间（UNIX 时间戳，秒）
   * @param key - Redis key
   * @param unixTimeSeconds - UNIX 时间戳（秒）
   * @returns 1 表示设置成功，0 表示 key 不存在
   */
  async expireat (key: string, unixTimeSeconds: number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.expireat(key, unixTimeSeconds);
  }

  /**
   * 查找所有符合给定模式的 key
   * @param pattern - 匹配模式（如 "user:*"）
   * @returns 匹配的 key 数组
   */
  async keys (pattern: string): Promise<string[]> {
    const keys = await this.redis.keys(pattern);
    return keys.map(key => this.removeKeyHeader(key));
  }
}
