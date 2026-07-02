/**
 * Redis Set 操作封装
 * 提供集合类型相关的 Redis 命令封装
 */
import { RedisBase } from "./RedisBase";
import { type ScanOptions } from "../type";

export class RedisSet extends RedisBase {
  /**
   * 向集合添加一个或多个成员
   * @param key - Redis key
   * @param members - 成员或成员数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 被成功添加的新成员数量
   */
  async sAdd (key: string, members: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(members)) {
      members = [members];
    }

    const result = await this.redis.sadd(this.addKeyHeader(key), members);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }

  /**
   * 获取集合的成员数
   * @param key - Redis key
   * @returns 成员数量
   */
  async sCard (key: string): Promise<number> {
    return await this.redis.scard(this.addKeyHeader(key));
  }

  /**
   * 判断成员是否存在于集合中
   * @param key - Redis key
   * @param member - 成员
   * @returns 1 表示存在，0 表示不存在
   */
  async sIsMember (key: string, member: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.sismember(key, member);
  }

  /**
   * 返回给定集合的并集
   * @param sourceKey - 源集合 key
   * @param otherKeys - 其他集合 key 或 key 数组
   * @returns 并集成员数组
   */
  async sUnion (sourceKey: string, otherKeys: string | string[]): Promise<string[]> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));
    return await this.redis.sunion(sourceKey, ...otherKeys);
  }

  /**
   * 返回集合中的随机成员
   * @param key - Redis key
   * @param count - 返回数量
   * @returns 随机成员数组
   */
  async sRandMember (key: string, count: number): Promise<string[]> {
    return await this.redis.srandmember(this.addKeyHeader(key), count);
  }

  /**
   * 返回集合中的所有成员
   * @param key - Redis key
   * @returns 所有成员数组
   */
  async sMembers (key: string): Promise<string[]> {
    return await this.redis.smembers(this.addKeyHeader(key));
  }

  /**
   * 返回给定所有集合的交集
   * @param sourceKey - 源集合 key
   * @param otherKeys - 其他集合 key 或 key 数组
   * @returns 交集成员数组
   */
  async sInter (sourceKey: string, otherKeys: string | string[]): Promise<string[]> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    return await this.redis.sinter(sourceKey, ...otherKeys);
  }

  /**
   * 移除集合中一个或多个成员
   * @param key - Redis key
   * @param members - 要移除的成员或成员数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 被成功移除的成员数量
   */
  async sRem (key: string, members: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(members)) {
      members = [members];
    }

    const result = await this.redis.srem(this.addKeyHeader(key), members);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将成员从源集合移动到目标集合
   * @param source - 源集合 key
   * @param destination - 目标集合 key
   * @param member - 要移动的成员
   * @returns 1 表示移动成功，0 表示成员不存在
   */
  async sMove (source: string, destination: string, member: any): Promise<number> {
    return await this.redis.smove(this.addKeyHeader(source), this.addKeyHeader(destination), member);
  }

  /**
   * 返回给定集合的差集并存储在目标 key 中
   * @param destination - 存储差集的目标 key
   * @param sourceKey - 源集合 key
   * @param otherKeys - 对比的集合 key 或 key 数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 差集的成员数量
   */
  async sDiffStore (destination: string, sourceKey: string, otherKeys: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    destination = this.addKeyHeader(destination);
    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    const result = await this.redis.sdiffstore(destination, sourceKey, ...otherKeys);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(destination, seconds);
    }
    return result;
  }

  /**
   * 返回给定所有集合的差集
   * @param sourceKey - 源集合 key
   * @param otherKeys - 其他集合 key 或 key 数组
   * @returns 差集成员数组
   */
  async sDiff (sourceKey: string, otherKeys: string | string[]): Promise<string[]> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    return await this.redis.sdiff(sourceKey, ...otherKeys);
  }

  /**
   * 迭代集合中的元素
   * @param key - Redis key
   * @param cursor - 游标
   * @param options - 可选，pattern 和 count 参数
   * @returns [cursor, elements] 元组
   */
  async sScan (key: string, cursor: number, options?: ScanOptions): Promise<[cursor: string, elements: string[]]> {
    const pattern = options?.pattern;
    const count = options?.count;

    let result: [cursor: string, elements: string[]];

    if (pattern == null) {
      if (count == null) {
        result = await this.redis.sscan(this.addKeyHeader(key), cursor);
      } else {
        result = await this.redis.sscan(this.addKeyHeader(key), cursor, "COUNT", count);
      }
    } else {
      if (count == null) {
        result = await this.redis.sscan(this.addKeyHeader(key), cursor, "MATCH", pattern);
      } else {
        result = await this.redis.sscan(this.addKeyHeader(key), cursor, "MATCH", pattern, "COUNT", count);
      }
    }

    return result;
  }

  /**
   * 返回给定所有集合的交集并存储在目标 key 中
   * @param destination - 存储交集的目标 key
   * @param sourceKey - 源集合 key
   * @param otherKeys - 其他集合 key 或 key 数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 交集的成员数量
   */
  async sInterStore (destination: string, sourceKey: string, otherKeys: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    destination = this.addKeyHeader(destination);
    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    const result = await this.redis.sinterstore(destination, sourceKey, ...otherKeys);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(destination, seconds);
    }
    return result;
  }

  /**
   * 所有给定集合的并集存储在目标集合中
   * @param destination - 存储并集的目标 key
   * @param sourceKey - 源集合 key
   * @param otherKeys - 其他集合 key 或 key 数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 并集的成员数量
   */
  async sUnionStore (destination: string, sourceKey: string, otherKeys: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    destination = this.addKeyHeader(destination);
    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    const result = await this.redis.sunionstore(destination, sourceKey, ...otherKeys);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(destination, seconds);
    }
    return result;
  }

  /**
   * 移除并返回集合中的随机成员
   * @param key - Redis key
   * @param count - 移除数量
   * @param seconds - 可选，过期时间（秒）
   * @returns 被移除的成员数组
   */
  async sPop (key: string, count: number, seconds?: number): Promise<string[]> {
    const result = await this.redis.spop(this.addKeyHeader(key), count);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }
    return result;
  }
}

export default RedisSet;
