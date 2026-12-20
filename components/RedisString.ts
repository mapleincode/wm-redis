import { RedisBase } from "./RedisBase";

/**
 * Redis String 操作封装
 * 提供字符串类型相关的 Redis 命令封装
 */
export class RedisString extends RedisBase {
  /**
   * 设置 key 的值
   * 当指定 seconds 时，使用 SETEX 原子操作同时设置值和过期时间
   * @param key - Redis key
   * @param value - 要设置的值
   * @param seconds - 可选，过期时间（秒），不传则使用默认过期时间，传 -1 表示不过期
   */
  async set (key: string, value: string, seconds?: number): Promise<void> {
    key = this.addKeyHeader(key);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    if (seconds > 0) {
      // 使用 setex 原子操作，避免 set + expire 两步操作的竞态风险
      await this.getRedis().setex(key, seconds, value);
    } else {
      await this.getRedis().set(key, value);
    }
  }

  /**
   * 通过 key 获取 value
   * @param key - Redis key
   * @returns value 或 null（key 不存在时）
   */
  async get (key: string): Promise<string | null> {
    key = this.addKeyHeader(key);
    return await this.redis.get(key);
  }

  /**
   * 自增 key 存储的数字值（Lua 脚本保证 INCR 与首次 EXPIRE 原子执行）
   * 仅在 key 首次创建（自增结果为 1）时设置过期时间，避免每次自增刷新 TTL 导致锁永不释放
   * @param key - Redis key
   * @param seconds - 可选，过期时间（秒），小于等于 0 表示不过期
   * @returns 自增后的值
   */
  async incr (key: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    // Lua 脚本原子执行：INCR 后仅当值为 1（首次创建）时设置 TTL，后续自增不刷新 TTL
    const result = await this.redis.eval(
      "local v = redis.call('INCR', KEYS[1]) " +
      "if v == 1 and tonumber(ARGV[1]) > 0 then " +
      "redis.call('EXPIRE', KEYS[1], ARGV[1]) " +
      "end " +
      "return v",
      1, key, seconds
    );

    return result as number;
  }

  /**
   * 只有在 key 不存在时设置 key 的值（SET if Not eXists）
   * @param key - Redis key
   * @param data - 要设置的值
   * @param seconds - 可选，过期时间（秒）
   * @returns 1 表示设置成功，0 表示 key 已存在
   */
  async setNX (key: string, data: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }

    // 使用 SET ... NX EX 单命令原子操作，避免 SETNX + EXPIRE 两步之间崩溃产生永久锁
    const result = seconds > 0
      ? await this.redis.set(key, data, "EX", seconds, "NX")
      : await this.redis.set(key, data, "NX");

    return result === "OK" ? 1 : 0;
  }

  /**
   * 返回 key 中字符串值的子字符串
   * @param key - Redis key
   * @param start - 起始偏移量
   * @param end - 结束偏移量
   * @returns 子字符串
   */
  async getRange (key: string, start: number, end: number): Promise<string> {
    key = this.addKeyHeader(key);
    return await this.redis.getrange(key, start, end);
  }

  /**
   * 同时设置一个或多个 key-value 对
   * @param args - key-value 对对象
   * @param seconds - 可选，过期时间（秒）；注意：会对每个 key 单独调用 expire
   */
  async mSet (args: Record<string, any>, seconds?: number): Promise<"OK"> {
    const newArgs = this.mAddKeyHeader(args);

    const result = await this.redis.mset(newArgs);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds !== undefined && seconds > 0) {
      for (const key of Object.keys(newArgs)) {
        await this.expireInSide(key, seconds);
      }
    }

    return result;
  }

  /**
   * 将值 value 关联到 key，并将 key 的过期时间设为 seconds（秒）
   * 等同于 SETEX 命令
   * @param key - Redis key
   * @param seconds - 过期时间（秒）
   * @param data - 要设置的值
   * @returns "OK"
   */
  async setExpire (key: string, seconds: number, data: any): Promise<"OK"> {
    key = this.addKeyHeader(key);
    return await this.redis.setex(key, seconds, data);
  }

  /**
   * 获取字符串值在指定偏移量上的位(bit)
   * @param key - Redis key
   * @param offset - 偏移量
   * @returns 0 或 1
   */
  async getBit (key: string, offset: number): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.getbit(key, offset);
  }

  /**
   * 设置或清除字符串值在指定偏移量上的位(bit)
   * @param key - Redis key
   * @param offset - 偏移量
   * @param data - 位值（0 或 1）
   * @param seconds - 可选，过期时间（秒）
   * @returns 被设置位原本的值
   */
  async setBit (key: string, offset: number, data: number, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.setbit(key, offset, data);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将 key 中储存的数字值减一
   * @param key - Redis key
   * @param seconds - 可选，过期时间（秒）
   * @returns 自减后的值
   */
  async decr (key: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.decr(key);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将 key 所储存的值减去给定的减量值
   * @param key - Redis key
   * @param decrement - 减量值
   * @param seconds - 可选，过期时间（秒）
   * @returns 减去增量后的值
   */
  async decrBy (key: string, decrement: number, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.decrby(key, decrement);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 返回 key 所储存的字符串值的长度
   * @param key - Redis key
   * @returns 字符串长度
   */
  async strlen (key: string): Promise<number> {
    key = this.addKeyHeader(key);
    return await this.redis.strlen(key);
  }

  /**
   * 同时设置一个或多个 key-value 对，当且仅当所有给定 key 都不存在
   * @param args - key-value 对对象
   * @param seconds - 可选，过期时间（秒）
   */
  async mSetNX (args: Record<string, any>, seconds?: number): Promise<"OK"> {
    const newArgs = this.mAddKeyHeader(args);
    const result = await this.redis.msetnx(newArgs);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds !== undefined && seconds > 0) {
      for (const key of Object.keys(newArgs)) {
        await this.expireInSide(key, seconds);
      }
    }

    return result;
  }

  /**
   * 将 key 所储存的值加上给定的增量值
   * @param key - Redis key
   * @param increment - 增量值
   * @param seconds - 可选，过期时间（秒）
   * @returns 加上增量后的值
   */
  async incrBy (key: string, increment: number, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.incrby(key, increment);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将 key 所储存的值加上给定的浮点增量值
   * @param key - Redis key
   * @param increment - 浮点增量值
   * @param seconds - 可选，过期时间（秒）
   * @returns 加上浮点增量后的值
   */
  async incrByFloat (key: string, increment: number, seconds?: number): Promise<string> {
    key = this.addKeyHeader(key);
    const result = await this.redis.incrbyfloat(key, increment);

    // 默认 0 以上设置过期时间，如果小于 0 则无限
    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 用 value 覆写字符串值，从指定偏移量开始
   * @param key - Redis key
   * @param offset - 偏移量
   * @param data - 要覆写的值
   * @param seconds - 可选，过期时间（秒）
   * @returns 被修改后的字符串长度
   */
  async setRange (key: string, offset: number, data: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.setrange(key, offset, data);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 以毫秒为单位设置 key 的生存时间（类似 SETEX 但以毫秒计）
   * @param key - Redis key
   * @param milliseconds - 过期时间（毫秒）
   * @param data - 要设置的值
   */
  async pSetExpire (key: string, milliseconds: number, data: string): Promise<unknown> {
    key = this.addKeyHeader(key);
    return await this.redis.psetex(key, milliseconds, data);
  }

  /**
   * 将 value 追加到 key 原来值的末尾
   * @param key - Redis key
   * @param value - 要追加的值
   * @param seconds - 可选，过期时间（秒）
   * @returns 追加后字符串的长度
   */
  async append (key: string, value: string, seconds?: number): Promise<number> {
    key = this.addKeyHeader(key);
    const result = await this.redis.append(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 将给定 key 的值设为 value，并返回 key 的旧值
   * @param key - Redis key
   * @param value - 新值
   * @param seconds - 可选，过期时间（秒）
   * @returns 旧值，或 key 不存在时返回 null
   */
  async getSet (key: string, value: string, seconds?: number): Promise<string | null> {
    key = this.addKeyHeader(key);
    const result = await this.redis.getset(key, value);

    if (seconds == null) {
      seconds = this.defaultExpireTime;
    }
    if (seconds > 0) {
      await this.expireInSide(key, seconds);
    }

    return result;
  }

  /**
   * 获取所有给定 key 的值
   * @param keys - Redis key 数组
   * @returns 值数组，key 不存在时对应位置为 null
   */
  async mGet (keys: string[]): Promise<Array<string | null>> {
    keys = keys.map(key => this.addKeyHeader(key));

    return await this.redis.mget(keys);
  }
}

export default RedisString;
