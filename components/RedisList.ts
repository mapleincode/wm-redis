/**
 * Redis List 操作封装
 * 提供列表类型相关的 Redis 命令封装
 */
import { RedisBase } from "./RedisBase";

export class RedisList extends RedisBase {
  /**
   * 通过索引获取列表中的元素
   * @param key - Redis key
   * @param index - 索引，0 表示第一个元素，-1 表示最后一个
   * @returns 元素值，索引超出范围时返回 null
   */
  async lIndex (key: string, index: number): Promise<string | null> {
    key = this.addKeyHeader(key);
    return await this.redis.lindex(key, index);
  }

  /**
   * 在列表尾部添加一个或多个值
   * @param key - Redis key
   * @param value - 要添加的值或值数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 添加后列表的长度
   */
  async rPush (key: string, value: any | any[], seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.rpush(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 获取列表指定范围内的元素
   * @param key - Redis key
   * @param start - 起始索引
   * @param stop - 结束索引（包含）
   * @returns 元素数组
   */
  async lRange (key: string, start: number, stop: number): Promise<string[]> {
    key = this.addKeyHeader(key);
    return await this.redis.lrange(key, start, stop);
  }

  /**
   * 移除列表最后一个元素，并将其添加到另一个列表头部并返回
   * @param source - 源列表 key
   * @param destination - 目标列表 key
   * @returns 被弹出并推入的元素
   */
  async rPopLPush (source: string, destination: string): Promise<string> {
    source = this.addKeyHeader(source);
    destination = this.addKeyHeader(destination);
    return await this.redis.rpoplpush(source, destination);
  }

  /**
   * 阻塞式移除列表最后一个元素，并将其添加到另一个列表头部并返回
   * @param source - 源列表 key
   * @param destination - 目标列表 key
   * @param timeout - 阻塞超时时间（秒），默认使用 defaultTimeout
   * @returns 被弹出的元素，超时返回 null
   */
  async brPopLPush (source: string, destination: string, timeout?: number): Promise<string | null> {
    source = this.addKeyHeader(source);
    destination = this.addKeyHeader(destination);

    if (timeout == null) {
      timeout = this.defaultTimeout;
    }

    return await this.redis.brpoplpush(source, destination, timeout);
  }

  /**
   * 阻塞式移出并获取列表第一个元素，无元素时阻塞等待
   * @param keys - 要监听的 key 或 key 数组
   * @param timeout - 阻塞超时时间（秒），默认使用 defaultTimeout
   * @returns [key, value] 元组，超时返回 null
   */
  async blPop (keys: string | string[], timeout?: number): Promise<[string, string] | null> {
    let keyList: string[];
    if (Array.isArray(keys)) {
      keyList = keys.map(key => this.addKeyHeader(key));
    } else {
      keyList = [this.addKeyHeader(keys)];
    }

    if (timeout == null) {
      timeout = this.defaultTimeout;
    }

    return await this.redis.blpop(keyList, timeout);
  }

  /**
   * 阻塞式移出并获取列表最后一个元素，无元素时阻塞等待
   * @param keys - 要监听的 key 或 key 数组
   * @param timeout - 阻塞超时时间（秒），默认使用 defaultTimeout
   * @returns [key, value] 元组，超时返回 null
   */
  async brPop (keys: string | string[], timeout?: number): Promise<[string, string] | null> {
    let keyList: string[];
    if (Array.isArray(keys)) {
      keyList = keys.map(key => this.addKeyHeader(key));
    } else {
      keyList = [this.addKeyHeader(keys)];
    }

    if (timeout == null) {
      timeout = this.defaultTimeout;
    }

    return await this.redis.brpop(keyList, timeout);
  }

  /**
   * 移除列表中的元素
   * @param key - Redis key
   * @param count - 移除数量，>0 从头开始，<0 从尾开始，0 移除所有
   * @param element - 要移除的元素
   * @param seconds - 可选，过期时间（秒）
   * @returns 被移除的元素数量
   */
  async lRem (key: string, count: number, element: any, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.lrem(key, count, element);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 获取列表长度
   * @param key - Redis key
   * @returns 列表长度
   */
  async lLen (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.llen(key);
  }

  /**
   * 对列表进行修剪，只保留指定区间内的元素
   * @param key - Redis key
   * @param start - 起始索引
   * @param stop - 结束索引
   * @param seconds - 可选，过期时间（秒）
   */
  async ltrim (key: string, start: number, stop: number, seconds?: number): Promise<"OK"> {
    key = this.addKeyHeader(key);
    const result = await this.redis.ltrim(key, start, stop);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 移出并获取列表的第一个元素
   * @param key - Redis key
   * @param seconds - 可选，过期时间（秒），默认不设置
   * @returns 弹出的元素，列表为空时返回 null
   */
  async lPop (key: string, seconds?: number): Promise<string | null> {
    key = this.addKeyHeader(key);
    const result = await this.redis.lpop(key);

    if (seconds != null && seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将一个或多个值插入到已存在的列表头部（仅当列表存在时）
   * @param key - Redis key
   * @param value - 要插入的值或值数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 插入后列表的长度
   */
  async lPushX (key: string, value: any | any[], seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.lpushx(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (result > 0 && seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 在列表中指定元素前插入新元素
   * @param key - Redis key
   * @param pivot - 基准元素
   * @param element - 要插入的元素
   * @param seconds - 可选，过期时间（秒）
   * @returns 插入后列表的长度，找不到 pivot 时返回 -1
   */
  async lInsert (key: string, pivot: string, element: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.linsert(key, "BEFORE", pivot, element);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 移除并获取列表最后一个元素
   * @param key - Redis key
   * @param seconds - 可选，过期时间（秒），默认不设置
   * @returns 弹出的元素，列表为空时返回 null
   */
  async rPop (key: string, seconds?: number): Promise<string | null> {
    key = this.addKeyHeader(key);
    const result = await this.redis.rpop(key);

    if (seconds != null && seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 通过索引设置列表元素的值
   * @param key - Redis key
   * @param index - 索引
   * @param element - 要设置的值
   * @param seconds - 可选，过期时间（秒）
   */
  async lSet (key: string, index: number, element: any, seconds?: number): Promise<"OK"> {
    key = this.addKeyHeader(key);
    const result = await this.redis.lset(key, index, element);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将一个或多个值插入到列表头部
   * @param key - Redis key
   * @param value - 要插入的值或值数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 插入后列表的长度
   */
  async lPush (key: string, value: any | any[], seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.lpush(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 为已存在的列表尾部添加值（仅当列表存在时）
   * @param key - Redis key
   * @param value - 要添加的值或值数组
   * @param seconds - 可选，过期时间（秒）
   * @returns 添加后列表的长度
   */
  async rPushX (key: string, value: any | any[], seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.rpushx(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    // 判断插入成功
    if (result > 0 && seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }
}
