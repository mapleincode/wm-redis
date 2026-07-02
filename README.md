# wm-redis

基于 [ioredis](https://github.com/luin/ioredis) 的 Redis 客户端封装，提供完整的 Redis 操作接口。

## 特性

- 完整的 Redis 数据类型支持（String、Hash、Set、List、Sorted Set）
- 自动 key 前缀管理，支持多租户/环境隔离
- 自动过期时间管理，避免 key 永不过期导致内存泄漏
- JSON 序列化/反序列化封装
- 基于 incr 的分布式锁实现
- 事务与 Pipeline 支持
- TypeScript 类型安全

## 安装

```bash
npm install wm-redis
```

## 快速开始

```typescript
import VRedis from "wm-redis";
import { RedisOptions } from "ioredis";

// 创建实例
const redisConfig: RedisOptions = {
  host: "localhost",
  port: 6379,
};

const options = {
  keyHeader: "myapp:",        // key 前缀
  defaultExpireTime: 600,     // 默认过期时间（秒）
};

const vredis = new VRedis(redisConfig, options);

// 基本操作
await vredis.set("user:name", "Alice");
const name = await vredis.get("user:name"); // "Alice"

// JSON 操作
await vredis.setJSON("user:info", { age: 25, city: "Beijing" }, 3600);
const info = await vredis.getJSON("user:info"); // { age: 25, city: "Beijing" }

// 设置过期时间
await vredis.expire("user:name", 300); // 5 分钟后过期
```

## 配置说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `keyHeader` | `string` | `""` | key 前缀，用于多租户或环境隔离 |
| `defaultExpireTime` | `number` | `600` | 默认过期时间（秒），-1 表示不过期 |
| `defaultTimeout` | `number` | `600` | 阻塞操作默认超时时间（秒） |
| `throwExpireError` | `boolean` | `false` | 设置过期时间失败时是否抛出异常 |
| `defaultRetryTimes` | `number` | `250` | 分布式锁默认最大重试次数 |
| `defaultRetryDelaySeconds` | `number` | `2` | 分布式锁重试延迟（秒） |

## API 文档

### VRedis 主类

| 方法 | 说明 |
|------|------|
| `getRedis()` | 获取底层 ioredis 实例 |
| `getOptions()` | 获取配置对象 |
| `getRedisString()` | 获取 String 操作接口 |
| `getRedisKey()` | 获取 Key 操作接口 |
| `getRedisSet()` | 获取 Set 操作接口 |
| `getRedisList()` | 获取 List 操作接口 |
| `getRedisAdvanced()` | 获取高级操作接口（JSON、锁） |
| `get(key)` | 获取字符串值 |
| `set(key, value, seconds?)` | 设置字符串值 |
| `delete(key)` | 删除 key |
| `expire(key, time?)` | 设置过期时间 |
| `getJSON<T>(key)` | 获取 JSON 数据 |
| `setJSON(key, json, seconds?)` | 设置 JSON 数据 |

### RedisString 模块

| 方法 | 说明 |
|------|------|
| `set(key, value, seconds?)` | 设置值 |
| `get(key)` | 获取值 |
| `incr(key, seconds?)` | 自增 |
| `incrBy(key, increment, seconds?)` | 按增量自增 |
| `incrByFloat(key, increment, seconds?)` | 按浮点增量自增 |
| `decr(key, seconds?)` | 自减 |
| `decrBy(key, decrement, seconds?)` | 按减量自减 |
| `setNX(key, data, seconds?)` | 不存在时设置 |
| `setExpire(key, seconds, data)` | 设置值并指定过期时间 |
| `mSet(args, seconds?)` | 批量设置 |
| `mGet(keys)` | 批量获取 |
| `mSetNX(args, seconds?)` | 批量不存在时设置 |
| `append(key, value, seconds?)` | 追加值 |
| `getRange(key, start, end)` | 获取子字符串 |
| `setRange(key, offset, data, seconds?)` | 覆写指定位置 |
| `strlen(key)` | 获取字符串长度 |
| `getBit(key, offset)` | 获取位 |
| `setBit(key, offset, data, seconds?)` | 设置位 |
| `getSet(key, value, seconds?)` | 设置新值并返回旧值 |

### RedisKey 模块

| 方法 | 说明 |
|------|------|
| `delete(key)` | 删除 key |
| `expire(key, time?)` | 设置过期时间（秒） |
| `ttl(key)` | 获取剩余生存时间（秒） |
| `pttl(key)` | 获取剩余生存时间（毫秒） |
| `persist(key)` | 移除过期时间 |
| `type(key)` | 获取值类型 |
| `exists(keys)` | 检查 key 是否存在 |
| `rename(key, newKey)` | 重命名 |
| `renamenx(key, newKey)` | 不存在时重命名 |
| `keys(pattern)` | 查找匹配的 key |
| `randomKey()` | 随机返回一个 key |
| `move(key, db)` | 移动 key 到指定数据库 |
| `dump(key)` | 序列化 key |
| `expireat(key, unixTimeSeconds)` | 设置过期时间（UNIX 时间戳） |
| `pExpireAt(key, unixTimeMilliseconds)` | 设置过期时间（毫秒时间戳） |

### RedisHash 模块

| 方法 | 说明 |
|------|------|
| `hSet(key, field, value, seconds?)` | 设置字段值 |
| `hGet(key, field)` | 获取字段值 |
| `hmSet(key, args, seconds?)` | 批量设置字段 |
| `hmGet(key, fields)` | 批量获取字段值 |
| `hGetAll(key)` | 获取所有字段和值 |
| `hDel(key, fields)` | 删除字段 |
| `hExists(key, field)` | 检查字段是否存在 |
| `hLen(key)` | 获取字段数量 |
| `hKeys(key)` | 获取所有字段名 |
| `hVals(key)` | 获取所有值 |
| `hIncrBy(key, field, increment, seconds?)` | 字段值加整数增量 |
| `hIncrByFloat(key, field, increment, seconds?)` | 字段值加浮点增量 |
| `hSetNX(key, field, value, seconds?)` | 字段不存在时设置 |

### RedisSet 模块

| 方法 | 说明 |
|------|------|
| `sAdd(key, members, seconds?)` | 添加成员 |
| `sRem(key, members, seconds?)` | 移除成员 |
| `sMembers(key)` | 获取所有成员 |
| `sCard(key)` | 获取成员数 |
| `sIsMember(key, member)` | 判断成员是否存在 |
| `sRandMember(key, count)` | 随机返回成员 |
| `sPop(key, count, seconds?)` | 随机弹出成员 |
| `sMove(source, destination, member)` | 移动成员 |
| `sUnion(sourceKey, otherKeys)` | 并集 |
| `sInter(sourceKey, otherKeys)` | 交集 |
| `sDiff(sourceKey, otherKeys)` | 差集 |
| `sUnionStore(destination, sourceKey, otherKeys, seconds?)` | 并集并存储 |
| `sInterStore(destination, sourceKey, otherKeys, seconds?)` | 交集并存储 |
| `sDiffStore(destination, sourceKey, otherKeys, seconds?)` | 差集并存储 |
| `sScan(key, cursor, options?)` | 迭代集合元素 |

### RedisList 模块

| 方法 | 说明 |
|------|------|
| `lPush(key, value, seconds?)` | 头部插入 |
| `rPush(key, value, seconds?)` | 尾部插入 |
| `lPop(key, seconds?)` | 头部弹出 |
| `rPop(key, seconds?)` | 尾部弹出 |
| `lPushX(key, value, seconds?)` | 头部插入（仅当列表存在） |
| `rPushX(key, value, seconds?)` | 尾部插入（仅当列表存在） |
| `lLen(key)` | 获取列表长度 |
| `lRange(key, start, stop)` | 获取区间元素 |
| `lIndex(key, index)` | 通过索引获取元素 |
| `lSet(key, index, element, seconds?)` | 通过索引设置值 |
| `lRem(key, count, element, seconds?)` | 移除元素 |
| `ltrim(key, start, stop, seconds?)` | 修剪列表 |
| `lInsert(key, pivot, element, seconds?)` | 在指定元素前插入 |
| `rPopLPush(source, destination)` | 尾部弹出并推入另一列表头部 |
| `brPopLPush(source, destination, timeout?)` | 阻塞式 rPopLPush |
| `blPop(keys, timeout?)` | 阻塞式头部弹出 |
| `brPop(keys, timeout?)` | 阻塞式尾部弹出 |

### RedisSortedSet 模块

| 方法 | 说明 |
|------|------|
| `zAdd(key, values, seconds?)` | 添加成员 |
| `zRem(key, members, seconds?)` | 移除成员 |
| `zCard(key)` | 获取成员数 |
| `zCount(key, min, max, seconds?)` | 计算分数区间成员数 |
| `zScore(key, member)` | 获取成员分数 |
| `zRank(key, member, seconds?)` | 获取成员排名（递增） |
| `zRevRank(key, member)` | 获取成员排名（递减） |
| `zRange(key, min, max, options?)` | 按区间获取成员 |
| `zRevRange(key, start, stop)` | 按区间获取成员（递减） |
| `zRangeByScore(key, min, max)` | 按分数获取成员 |
| `zRevRangeByScore(key, min, max)` | 按分数获取成员（递减） |
| `zRangeByLex(key, min, max, options?)` | 按字典区间获取成员 |
| `zIncrBy(key, increment, member, seconds?)` | 增加成员分数 |
| `zUnionStore(destination, sourceKey, otherKeys, seconds?)` | 并集并存储 |
| `zInterStore(destination, sourceKey, otherKeys, seconds?)` | 交集并存储 |
| `zRemRangeByRank(key, start, stop)` | 按排名区间移除 |
| `zRemRangeByScore(key, min, max)` | 按分数区间移除 |
| `zRemRangeByLex(key, min, max)` | 按字典区间移除 |
| `zScan(key, cursor, options?)` | 迭代有序集合元素 |
| `zLexCount(key, min, max)` | 计算字典区间成员数 |

### RedisAdvanced 模块

| 方法 | 说明 |
|------|------|
| `setJSON(key, json, seconds?)` | 设置 JSON 数据 |
| `getJSON<T>(key)` | 获取 JSON 数据 |
| `lock(key, options?)` | 获取分布式锁 |
| `unlock(key)` | 释放锁 |
| `lockWithValue(key, options?)` | 获取带值的安全锁 |
| `unlockWithValue(key, value)` | 通过 UUID 安全解锁 |

### RedisTransaction 模块

| 方法 | 说明 |
|------|------|
| `pipeline()` | 创建 pipeline（非事务） |
| `multi()` | 创建事务（返回 ChainableCommander） |
| `multiWithExec(commands)` | 直接执行事务命令 |
| `createCommand(command, keyIndexes?)` | 创建单条命令（自动添加 keyHeader） |
| `createCommands(commands)` | 批量创建命令 |

## 分布式锁使用示例

```typescript
// 非阻塞锁
const locked = await vredis.getRedisAdvanced().lock("my-lock");
if (locked) {
  try {
    // 执行业务逻辑
  } finally {
    await vredis.getRedisAdvanced().unlock("my-lock");
  }
}

// 阻塞锁（等待获取）
await vredis.getRedisAdvanced().lock("my-lock", {
  blocking: true,
  timeout: 30,      // 最多等待 30 秒
  seconds: 10,      // 锁自动过期时间
});

// 带值的安全锁（推荐）
const uuid = await vredis.getRedisAdvanced().lockWithValue("my-lock", {
  seconds: 10,
});
if (uuid) {
  try {
    // 执行业务逻辑
  } finally {
    await vredis.getRedisAdvanced().unlockWithValue("my-lock", uuid);
  }
}
```

## 事务使用示例

```typescript
// Pipeline（非事务，批量执行）
const pipeline = vredis.getRedisTransaction().pipeline();
pipeline.set("key1", "value1");
pipeline.set("key2", "value2");
await pipeline.exec();

// 事务
const multi = vredis.getRedisTransaction().multi();
multi.set("key1", "value1");
multi.set("key2", "value2");
await multi.exec();

// 事务命令（自动添加 keyHeader）
const result = await vredis.getRedisTransaction().multiWithExec([
  { command: ["set", "key1", "value1"] },
  { command: ["set", "key2", "value2"] },
]);
```

## License

ISC
