/**
 * Redis Sorted Set 操作封装
 * 提供有序集合类型相关的 Redis 命令封装
 */

// noinspection SpellCheckingInspection

import { RedisBase } from "./RedisBase";
import { type RangByLexOptions, RangeArgs, type RangeOptions, type ScanOptions } from "../type";

const { BY_LEX, REV, BY_SCORE, WITH_SCORES, LIMIT } = RangeArgs;

export class RedisSortedSet extends RedisBase {
  /**
   * 返回有序集合中指定成员的排名（按分数值递减）
   * @param key - Redis key
   * @param member - 成员
   * @returns 排名索引，成员不存在时返回 null
   */
  async zRevRank (key: string, member: any): Promise<number | null> {
    key = this.addKeyHeader(key);
    return await this.redis.zrevrank(key, member);
  }

  /**
   * 计算指定字典区间内的成员数量
   * @param key - Redis key
   * @param min - 最小值
   * @param max - 最大值
   * @returns 成员数量
   */
  async zLexCount (key: string, min: number, max: number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.zlexcount(key, min, max);
  }

  /**
   * 计算给定有序集的并集，并存储在新的 key 中
   * @param destination - 目标 key
   * @param sourceKey - 源有序集 key
   * @param otherKeys - 其他有序集 key 或 key 数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 结果集的成员数量
   */
  async zUnionStore (destination: string, sourceKey: string, otherKeys: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    destination = this.addKeyHeader(destination);
    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    const result = await this.redis.zunionstore(destination, sourceKey, otherKeys);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(destination, seconds);
    }

    return result;
  }

  /**
   * 移除有序集合中指定排名区间的所有成员
   * @param key - Redis key
   * @param start - 起始排名
   * @param stop - 结束排名
   * @returns 被移除的成员数量
   */
  async zRemRangeByRank (key: string, start: number, stop: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = this.redis.zremrangebyrank(key, start, stop);

    return await result;
  }

  /**
   * 获取有序集合的成员数
   * @param key - Redis key
   * @returns 成员数量
   */
  async zCard (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    const result = this.redis.zcard(key);

    return await result;
  }

  /**
   * 移除有序集合中的一个或多个成员
   * @param key - Redis key
   * @param members - 要移除的成员或成员数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 被成功移除的成员数量
   */
  async zRem (key: string, members: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(members)) {
      members = [members];
    }

    const result = await this.redis.zrem(this.addKeyHeader(key), members);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 计算给定有序集的交集并存储在新的 key 中
   * @param destination - 目标 key
   * @param sourceKey - 源有序集 key
   * @param otherKeys - 其他有序集 key 或 key 数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 结果集的成员数量
   */
  async zInterStore (destination: string, sourceKey: string, otherKeys: string | string[], seconds?: number): Promise<number> {
    if (!Array.isArray(otherKeys)) {
      otherKeys = [otherKeys];
    }

    destination = this.addKeyHeader(destination);
    sourceKey = this.addKeyHeader(sourceKey);
    otherKeys = otherKeys.map(key => this.addKeyHeader(key));

    const result = await this.redis.zinterstore(destination, sourceKey, otherKeys);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(destination, seconds);
    }
    return result;
  }

  /**
   * 返回有序集合中指定成员的索引（按分数递增）
   * @param key - Redis key
   * @param member - 成员
   * @param seconds - 可选，过期时间（秒）
   * @returns 排名索引，成员不存在时返回 null
   */
  async zRank (key: string, member: any, seconds?: number): Promise<number | null> {
    key = this.addKeyHeader(key);
    const result = await this.redis.zrank(key, member);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 为有序集合成员的分数加上增量
   * @param key - Redis key
   * @param increment - 增量
   * @param member - 成员
   * @param seconds - 可选，过期时间（秒）
   * @returns 新的分数值
   */
  async zIncrBy (key: string, increment: number, member: any, seconds?: number): Promise<string> {
    key = this.addKeyHeader(key);
    const result = this.redis.zincrby(key, increment, member);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return await result;
  }

  /**
   * 通过分数返回有序集合指定区间内的成员
   * @param key - Redis key
   * @param min - 最小分数
   * @param max - 最大分数
   * @returns 成员数组
   */
  async zRangeByScore (key: string, min: number, max: number): Promise<string[]> {
    key = this.addKeyHeader(key);
    const result = this.redis.zrangebyscore(key, min, max);

    return await result;
  }

  /**
   * 通过字典区间返回有序集合的成员
   * @param key - Redis key
   * @param min - 最小值
   * @param max - 最大值
   * @param options - 可选，offset 和 count 参数
   * @returns 成员数组
   */
  async zRangeByLex (key: string, min: number, max: number, options?: RangByLexOptions): Promise<string[]> {
    key = this.addKeyHeader(key);
    let result: string[];

    const offset = options?.offset;
    const count = options?.count;

    if (offset != null && count != null) {
      result = await this.redis.zrangebylex(key, min, max, "LIMIT", offset, count);
    } else {
      result = await this.redis.zrangebylex(key, min, max);
    }

    return result;
  }

  /**
   * 返回有序集合中成员的分数值
   * @param key - Redis key
   * @param member - 成员
   * @returns 分数值，成员不存在时返回 null
   */
  async zScore (key: string, member: string): Promise<string | null> {
    key = this.addKeyHeader(key);
    const result = this.redis.zscore(key, member);

    return await result;
  }

  /**
   * 移除有序集合中指定分数区间的所有成员
   * @param key - Redis key
   * @param min - 最小分数
   * @param max - 最大分数
   * @returns 被移除的成员数量
   */
  async zRemRangeByScore (key: string, min: number, max: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = this.redis.zremrangebyscore(key, min, max);
    return await result;
  }

  /**
   * 迭代有序集合中的元素（包括成员和分值）
   * @param key - Redis key
   * @param cursor - 游标
   * @param options - 可选，pattern 和 count 参数
   * @returns [cursor, elements] 元组
   */
  async zScan (key: string, cursor: number, options?: ScanOptions): Promise<[cursor: string, elements: string[]]> {
    const pattern = options?.pattern;
    const count = options?.count;

    let result: [cursor: string, elements: string[]];

    if (pattern == null) {
      if (count == null) {
        result = await this.redis.zscan(this.addKeyHeader(key), cursor);
      } else {
        result = await this.redis.zscan(this.addKeyHeader(key), cursor, "COUNT", count);
      }
    } else {
      if (count == null) {
        result = await this.redis.zscan(this.addKeyHeader(key), cursor, "MATCH", pattern);
      } else {
        result = await this.redis.zscan(this.addKeyHeader(key), cursor, "MATCH", pattern, "COUNT", count);
      }
    }

    return result;
  }

  /**
   * 返回指定分数区间内的成员，分数从高到低排序
   * @param key - Redis key
   * @param min - 最小分数
   * @param max - 最大分数
   * @returns 成员数组
   */

  async zRevRangeByScore (key: string, min: number, max: number): Promise<string[]> {
    key = this.addKeyHeader(key);
    const result = this.redis.zrevrangebyscore(key, min, max);
    return await result;
  }

  /**
   * 移除有序集合中指定字典区间的所有成员
   * @param key - Redis key
   * @param min - 最小值
   * @param max - 最大值
   * @returns 被移除的成员数量
   */
  async zRemRangeByLex (key: string, min: number, max: number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.zremrangebylex(key, min, max);
  }

  /**
   * 返回有序集合指定区间内的成员，通过索引，分数从高到低
   * @param key - Redis key
   * @param start - 起始索引
   * @param stop - 结束索引
   * @returns 成员数组
   */
  async zRevRange (key: string, start: number, stop: number): Promise<string[]> {
    key = this.addKeyHeader(key);
    return await this.redis.zrevrange(key, start, stop);
  }

  /**
   * 通过索引区间返回有序集合内的成员
   * @param key - Redis key
   * @param min - 起始索引或分数
   * @param max - 结束索引或分数
   * @param options - 可选，范围查询选项
   * @returns 成员数组
   */
  async zRange (key: string, min: number, max: number, options?: RangeOptions): Promise<string[]> {
    key = this.addKeyHeader(key);

    const withScores = options?.withScores;
    const byScore = options?.byScore;
    const byLex = options?.byLex;
    const rev = options?.rev;
    const offset = options?.offset;
    const count = options?.count;

    let result: string[];

    if (byScore === true) {
      if (withScores === true) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_SCORE, REV, WITH_SCORES);
        } else {
          result = await this.redis.zrange(key, min, max, BY_SCORE, WITH_SCORES);
        }
      } else if ((count != null) && (offset != null)) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_SCORE, REV, LIMIT, offset, count);
        } else {
          result = await this.redis.zrange(key, min, max, BY_SCORE, LIMIT, offset, count);
        }
      } else {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_SCORE, REV);
        } else {
          result = await this.redis.zrange(key, min, max, BY_SCORE);
        }
      }
    } else if (byLex === true) {
      if (withScores === true) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_LEX, REV, WITH_SCORES);
        } else {
          result = await this.redis.zrange(key, min, max, BY_LEX, WITH_SCORES);
        }
      } else if ((count != null) && (offset != null)) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_LEX, REV, LIMIT, offset, count);
        } else {
          result = await this.redis.zrange(key, min, max, BY_LEX, LIMIT, offset, count);
        }
      } else {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, BY_LEX, REV);
        } else {
          result = await this.redis.zrange(key, min, max, BY_LEX);
        }
      }
    } else {
      if (withScores === true) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, REV, WITH_SCORES);
        } else {
          result = await this.redis.zrange(key, min, max, WITH_SCORES);
        }
      } else if ((count != null) && (offset != null)) {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, REV, LIMIT, offset, count);
        } else {
          result = await this.redis.zrange(key, min, max, LIMIT, offset, count);
        }
      } else {
        if (rev === true) {
          result = await this.redis.zrange(key, min, max, REV);
        } else {
          result = await this.redis.zrange(key, min, max);
        }
      }
    }

    return result;
  }

  /**
   * 计算有序集合中指定分数区间的成员数
   * @param key - Redis key
   * @param min - 最小分数
   * @param max - 最大分数
   * @param seconds - 可选，过期时间（秒）
   * @returns 成员数量
   */
  async zCount (key: string, min: number, max: number, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = this.redis.zcount(key, min, max);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return await result;
  }

  /**
   * 向有序集合添加一个或多个成员，或者更新已存在成员的分数
   * @param key - Redis key
   * @param values - 成员分数对（如 "1" "member1" "2" "member2"）
   * @param seconds - 可选，过期时间（秒）
   * @returns 被成功添加的新成员数量
   */
  async zAdd (key: string, values: string | number | Array<string | number>, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const args = Array.isArray(values) ? values : [values];
    const result = this.redis.zadd(key, ...args);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return await result;
  }
}
