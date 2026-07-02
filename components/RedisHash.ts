import { RedisBase } from "./RedisBase";

/**
 * Redis Hash 操作封装
 * 提供哈希表类型相关的 Redis 命令封装
 */
export class RedisHash extends RedisBase {
  /**
   * 同时将多个 field-value 对设置到哈希表中
   * @param key - Redis key
   * @param args - field-value 对对象
   * @param seconds - 可选，过期时间（秒）
   */
  async hmSet (key: string, args: Record<string, string>, seconds?: number): Promise<"OK"> {
    key = this.addKeyHeader(key);
    const result = await this.redis.hmset(key, args);
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }

  /**
   * 将哈希表中字段 field 的值设为 value
   * @param key - Redis key
   * @param field - 哈希表字段
   * @param value - 要设置的值
   * @param seconds - 可选，过期时间（秒）
   * @returns 1 表示新字段被添加，0 表示字段被更新
   */
  async hSet (key: string, field: string, value: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.hset(key, { [field]: value });
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }

  /**
   * 获取哈希表中多个字段的值
   * @param key - Redis key
   * @param fields - 字段名数组
   * @returns 值数组，字段不存在时对应位置为 null
   */
  async hmGet (key: string, fields: string[]): Promise<Array<string | null>> {
    key = this.addKeyHeader(key);
    return await this.redis.hmget(key, ...fields);
  }

  /**
   * 获取哈希表中所有字段和值
   * @param key - Redis key
   * @returns field-value 对象
   */
  async hGetAll (key: string): Promise<Record<string, string>> {
    key = this.addKeyHeader(key);
    return await this.redis.hgetall(key);
  }

  /**
   * 获取哈希表中指定字段的值
   * @param key - Redis key
   * @param field - 哈希表字段
   * @returns 字段值，字段不存在时返回 null
   */
  async hGet (key: string, field: string): Promise<string | null> {
    key = this.addKeyHeader(key);
    return await this.redis.hget(key, field);
  }

  /**
   * 查看哈希表中指定字段是否存在
   * @param key - Redis key
   * @param field - 哈希表字段
   * @returns 1 表示存在，0 表示不存在
   */
  async hExists (key: string, field: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.hexists(key, field);
  }

  /**
   * 为哈希表字段加上整数增量
   * @param key - Redis key
   * @param field - 哈希表字段
   * @param increment - 增量
   * @param seconds - 可选，过期时间（秒）
   * @returns 加上增量后的值
   */
  async hIncrBy (key: string, field: string, increment: number, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.hincrby(key, field, increment);
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }

  /**
   * 获取哈希表中字段的数量
   * @param key - Redis key
   * @returns 字段数量
   */
  async hLen (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.hlen(key);
  }

  /**
   * 删除哈希表中一个或多个字段
   * @param key - Redis key
   * @param fields - 要删除的字段名数组
   * @returns 被成功删除的字段数量
   */
  async hDel (key: string, fields: string[]): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.hdel(key, ...fields);
  }

  /**
   * 获取哈希表中所有值
   * @param key - Redis key
   * @returns 值数组
   */
  async hVals (key: string): Promise<string[]> {
    key = this.addKeyHeader(key);
    return await this.redis.hvals(key);
  }

  /**
   * 为哈希表字段加上浮点增量
   * @param key - Redis key
   * @param field - 哈希表字段
   * @param increment - 浮点增量
   * @param seconds - 可选，过期时间（秒）
   * @returns 加上浮点增量后的值
   */
  async hIncrByFloat (key: string, field: string, increment: number, seconds?: number): Promise<string> {
    key = this.addKeyHeader(key);
    const result = await this.redis.hincrbyfloat(key, field, increment);
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }

  /**
   * 获取哈希表中所有字段名
   * @param key - Redis key
   * @returns 字段名数组
   */
  async hKeys (key: string): Promise<string[]> {
    key = this.addKeyHeader(key);
    const keys = await this.redis.hkeys(key);
    return keys.map(k => this.removeKeyHeader(k));
  }

  /**
   * 只有在字段 field 不存在时，设置哈希表字段的值
   * @param key - Redis key
   * @param field - 哈希表字段
   * @param value - 要设置的值
   * @param seconds - 可选，过期时间（秒）
   * @returns 1 表示新字段被添加，0 表示字段已存在
   */
  async hSetNX (key: string, field: string, value: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.hsetnx(key, field, value);
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }
}
