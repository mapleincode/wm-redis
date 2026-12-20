/**
 * Redis 高级操作封装
 * 提供 JSON 存取、分布式锁等高级功能
 */
import { RedisBase } from "./RedisBase";
import { type LockOptions } from "../type";
import { sleep } from "../utils";
import { v4 } from "uuid";

export class RedisAdvanced extends RedisBase {
  /**
   * 设置 JSON 数据，将对象序列化为字符串存储
   * @param key - Redis key
   * @param json - 要存储的 JSON 数据
   * @param seconds - 可选，过期时间（秒）
   */
  async setJSON (key: string, json: unknown, seconds?: number): Promise<void> {
    const jsonStr = JSON.stringify(json);
    await this.getVRedis().getRedisString().set(key, jsonStr, seconds);
  }

  /**
   * 获取 JSON 数据，将存储的字符串反序列化为对象
   * @param key - Redis key
   * @returns 解析后的对象，或 null（key 不存在时）
   * @throws Error 当存储的值不是合法 JSON 时抛出异常
   */
  async getJSON<T = unknown> (key: string): Promise<T | null> {
    const value = await this.getVRedis().getRedisString().get(key);
    if (value === null) {
      return value;
    }
    try {
      return JSON.parse(value) as T;
    } catch (err) {
      throw new Error(`value 无法解析为 JSON: ${value}`);
    }
  }

  /**
   * 基于 incr 实现的分布式锁
   * 注意：此锁适用于粗粒度场景，不建议在高并发竞争下使用
   * @param key - 锁的名称
   * @param options - 锁选项
   * @returns blocking 模式返回 true，非 blocking 模式返回是否获取成功
   */
  async lock (key: string, options: { blocking: true } & LockOptions): Promise<true>;
  async lock (key: string, options: undefined | ({ blocking: undefined | false } & LockOptions)): Promise<boolean>;
  async lock (key: string): Promise<boolean>;
  async lock (key: string, options?: LockOptions): Promise<boolean>;
  async lock (key: string, options?: LockOptions): Promise<boolean> {
    key = "lock:" + key;
    const redisString = this.getVRedis().getRedisString();

    const incrValue = await redisString.incr(key, options?.seconds);
    if (incrValue === 1) {
      return true;
    }

    if ((options?.blocking) === true) {
      const timeout = options?.timeout;
      let maxRetryTimes = options?.maxRetryTimes;
      let retryDelaySeconds = options?.retryDelaySeconds;

      if (retryDelaySeconds == null) {
        retryDelaySeconds = this.defaultRetryDelaySeconds;
      }

      if (maxRetryTimes == null) {
        if (timeout != null) {
          maxRetryTimes = Math.floor(timeout / retryDelaySeconds);
        } else {
          maxRetryTimes = this.defaultRetryTimes;
        }
      }

      let times = 0;
      while (times <= maxRetryTimes) {
        times++;

        await sleep(retryDelaySeconds);
        // incr 仅在 key 首次创建时设置 TTL，不再每次重试刷新过期时间；
        // 持有者超时未释放时 key 自动过期，下一次 incr 返回 1 即成功获取锁
        const result = await redisString.incr(key, options?.seconds);
        if (result === 1) {
          return true;
        }
      }
      throw new Error("Get lock timeout");
    } else {
      return false;
    }
  }

  /**
   * 释放锁
   * @param key - 锁的名称
   */
  async unlock (key: string): Promise<void> {
    key = "lock:" + key;
    await this.getVRedis().getRedisKey().delete(key);
  }

  /**
   * 带值的安全锁，除了 incr 锁外，还会存储一个 UUID 映射 key
   * 防止因操作时间过长导致误删其他客户端新建的锁
   * @param key - 锁的名称
   * @param options - 锁选项
   * @returns 成功时返回 UUID（用于解锁验证），失败返回 false
   */
  async lockWithValue (key: string, options: { blocking: true } & LockOptions): Promise<string>;
  async lockWithValue (key: string, options: undefined | { blocking?: false } & LockOptions): Promise<string | false>;
  async lockWithValue (key: string, options?: LockOptions): Promise<string | false> {
    const result = await this.lock(key, options);

    if (result === true) {
      const valueKey = "lock:value:" + key;
      const uuid = v4();
      // valueKey 与 lock key 使用相同的过期时间，保持一致性
      await this.getVRedis().set(valueKey, uuid, options?.seconds);
      return uuid;
    }
    return false;
  }

  /**
   * 通过 lockWithValue 返回的 UUID 进行安全解锁
   * 仅当 UUID 匹配时才解锁，防止误删其他客户端的锁
   * @param key - 锁的名称
   * @param value - lockWithValue 返回的 UUID
   */
  async unlockWithValue (key: string, value: string): Promise<void> {
    const valueKey = "lock:value:" + key;
    const cacheValue = await this.getVRedis().get(valueKey);

    if (cacheValue === value) {
      await this.unlock(key);
    }
  }
}
