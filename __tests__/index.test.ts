import { createMockVRedis } from "./helpers";

describe("RedisString", () => {
  it("set 和 get 基本操作", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.set("key1", "value1");
    // key 应该添加了前缀
    expect(mockRedis.setex).toHaveBeenCalledWith("app:key1", 600, "value1");

    const result = await str.get("key1");
    expect(mockRedis.get).toHaveBeenCalledWith("app:key1");
  });

  it("set 不传 seconds 时使用默认过期时间", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.set("key1", "value1");
    expect(mockRedis.setex).toHaveBeenCalledWith("app:key1", 600, "value1");
  });

  it("set seconds 为 -1 时不设置过期时间", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.set("key1", "value1", -1);
    expect(mockRedis.set).toHaveBeenCalledWith("app:key1", "value1");
    expect(mockRedis.setex).not.toHaveBeenCalled();
  });

  it("incr 自增操作", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    const result = await str.incr("counter");
    expect(result).toBe(1);
    // incr 通过 Lua 脚本原子执行 INCR + 首次 EXPIRE
    expect(mockRedis.eval).toHaveBeenCalledWith(expect.stringContaining("INCR"), 1, "app:counter", 600);
  });

  it("decr 自减操作", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.decr("counter");
    expect(mockRedis.decr).toHaveBeenCalledWith("app:counter");
  });

  it("incrBy 按增量自增", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.incrBy("counter", 5);
    expect(mockRedis.incrby).toHaveBeenCalledWith("app:counter", 5);
  });

  it("setNX 不存在时设置", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    const result = await str.setNX("key1", "value1", 100);
    expect(result).toBe(1);
    // setNX 使用 SET ... EX ... NX 单命令原子操作
    expect(mockRedis.set).toHaveBeenCalledWith("app:key1", "value1", "EX", 100, "NX");
  });

  it("mSet 批量设置", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.mSet({ k1: "v1", k2: "v2" });
    expect(mockRedis.mset).toHaveBeenCalledWith({ "app:k1": "v1", "app:k2": "v2" });
  });

  it("mGet 批量获取", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.mGet(["k1", "k2"]);
    expect(mockRedis.mget).toHaveBeenCalledWith(["app:k1", "app:k2"]);
  });

  it("append 追加值", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.append("key1", "suffix");
    expect(mockRedis.append).toHaveBeenCalledWith("app:key1", "suffix");
  });

  it("strlen 获取字符串长度", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const str = vredis.getRedisString();

    await str.strlen("key1");
    expect(mockRedis.strlen).toHaveBeenCalledWith("app:key1");
  });
});

describe("RedisKey", () => {
  it("delete 删除 key", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.delete("mykey");
    expect(mockRedis.del).toHaveBeenCalledWith("app:mykey");
  });

  it("expire 设置过期时间", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.expire("mykey", 120);
    expect(mockRedis.expire).toHaveBeenCalledWith("app:mykey", 120);
  });

  it("ttl 获取剩余生存时间", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.ttl("mykey");
    expect(mockRedis.ttl).toHaveBeenCalledWith("app:mykey");
  });

  it("exists 检查 key 是否存在", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.exists(["k1", "k2"]);
    expect(mockRedis.exists).toHaveBeenCalledWith(["app:k1", "app:k2"]);
  });

  it("rename 重命名", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.rename("old", "new");
    expect(mockRedis.rename).toHaveBeenCalledWith("app:old", "app:new");
  });

  it("keys 查找匹配的 key 并移除前缀", async () => {
    const { vredis, mockRedis, store } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    store.set("app:user:1", "a");
    store.set("app:user:2", "b");

    await key.keys("app:user:*");
    expect(mockRedis.keys).toHaveBeenCalledWith("app:user:*");
  });

  it("type 获取值类型", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.type("mykey");
    expect(mockRedis.type).toHaveBeenCalledWith("app:mykey");
  });

  it("persist 移除过期时间", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const key = vredis.getRedisKey();

    await key.persist("mykey");
    expect(mockRedis.persist).toHaveBeenCalledWith("app:mykey");
  });
});

describe("RedisHash", () => {
  it("hSet 设置字段值", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hSet("user", "name", "Alice");
    expect(mockRedis.hset).toHaveBeenCalledWith("app:user", { name: "Alice" });
  });

  it("hGet 获取字段值", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hGet("user", "name");
    expect(mockRedis.hget).toHaveBeenCalledWith("app:user", "name");
  });

  it("hmSet 批量设置", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hmSet("user", { name: "Alice", age: "25" });
    expect(mockRedis.hmset).toHaveBeenCalledWith("app:user", { name: "Alice", age: "25" });
  });

  it("hGetAll 获取所有字段和值", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hGetAll("user");
    expect(mockRedis.hgetall).toHaveBeenCalledWith("app:user");
  });

  it("hDel 删除字段", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hDel("user", ["name"]);
    expect(mockRedis.hdel).toHaveBeenCalledWith("app:user", "name");
  });

  it("hExists 检查字段是否存在", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hExists("user", "name");
    expect(mockRedis.hexists).toHaveBeenCalledWith("app:user", "name");
  });

  it("hKeys 获取所有字段名", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const hash = vredis.getRedisHash();

    await hash.hKeys("user");
    expect(mockRedis.hkeys).toHaveBeenCalledWith("app:user");
  });
});

describe("RedisSet", () => {
  it("sAdd 添加成员", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sAdd("tags", ["a", "b"]);
    expect(mockRedis.sadd).toHaveBeenCalledWith("app:tags", ["a", "b"]);
  });

  it("sMembers 获取所有成员", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sMembers("tags");
    expect(mockRedis.smembers).toHaveBeenCalledWith("app:tags");
  });

  it("sIsMember 判断成员是否存在", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sIsMember("tags", "a");
    expect(mockRedis.sismember).toHaveBeenCalledWith("app:tags", "a");
  });

  it("sRem 移除成员", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sRem("tags", ["a"]);
    expect(mockRedis.srem).toHaveBeenCalledWith("app:tags", ["a"]);
  });

  it("sInterStore 交集并存储（参数展开）", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sInterStore("dest", "s1", ["s2", "s3"]);
    // 验证 otherKeys 被正确展开
    expect(mockRedis.sinterstore).toHaveBeenCalledWith("app:dest", "app:s1", "app:s2", "app:s3");
  });

  it("sUnionStore 并集并存储（参数展开）", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const set = vredis.getRedisSet();

    await set.sUnionStore("dest", "s1", ["s2"]);
    expect(mockRedis.sunionstore).toHaveBeenCalledWith("app:dest", "app:s1", "app:s2");
  });
});

describe("RedisList", () => {
  it("lPush 头部插入", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.lPush("queue", "item1");
    expect(mockRedis.lpush).toHaveBeenCalledWith("app:queue", "item1");
  });

  it("rPush 尾部插入", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.rPush("queue", "item1");
    expect(mockRedis.rpush).toHaveBeenCalledWith("app:queue", "item1");
  });

  it("lPop 头部弹出", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.lPop("queue");
    expect(mockRedis.lpop).toHaveBeenCalledWith("app:queue");
  });

  it("rPop 尾部弹出", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.rPop("queue");
    expect(mockRedis.rpop).toHaveBeenCalledWith("app:queue");
  });

  it("lRange 获取区间元素", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.lRange("queue", 0, -1);
    expect(mockRedis.lrange).toHaveBeenCalledWith("app:queue", 0, -1);
  });

  it("lLen 获取列表长度", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.lLen("queue");
    expect(mockRedis.llen).toHaveBeenCalledWith("app:queue");
  });

  it("lInsert 在指定元素前插入", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const list = vredis.getRedisList();

    await list.lInsert("queue", "pivot", "newElement");
    expect(mockRedis.linsert).toHaveBeenCalledWith("app:queue", "BEFORE", "pivot", "newElement");
  });
});

describe("RedisSortedSet", () => {
  it("zAdd 添加成员", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const zset = vredis.getRedisSortedSet();

    await zset.zAdd("scores", "1 member1");
    expect(mockRedis.zadd).toHaveBeenCalledWith("app:scores", "1 member1");
  });

  it("zRange 使用 rev 选项", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const zset = vredis.getRedisSortedSet();

    await zset.zRange("scores", 0, -1, { rev: true });
    expect(mockRedis.zrange).toHaveBeenCalledWith("app:scores", 0, -1, "REV");
  });

  it("zRange 使用 byScore 选项", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const zset = vredis.getRedisSortedSet();

    await zset.zRange("scores", 0, 100, { byScore: true });
    expect(mockRedis.zrange).toHaveBeenCalledWith("app:scores", 0, 100, "BYSCORE");
  });

  it("zIncrBy 增加分数并对 key 设置过期", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const zset = vredis.getRedisSortedSet();

    await zset.zIncrBy("scores", 5, "member1");
    expect(mockRedis.zincrby).toHaveBeenCalledWith("app:scores", 5, "member1");
    // 验证 expireInSide 使用的是 key 而不是 member
    expect(mockRedis.expire).toHaveBeenCalledWith("app:scores", 600);
  });

  it("zScore 获取分数", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const zset = vredis.getRedisSortedSet();

    await zset.zScore("scores", "member1");
    expect(mockRedis.zscore).toHaveBeenCalledWith("app:scores", "member1");
  });
});

describe("RedisAdvanced", () => {
  it("setJSON 和 getJSON", async () => {
    const { vredis, mockRedis, store } = createMockVRedis("app:");
    const adv = vredis.getRedisAdvanced();

    const data = { name: "Alice", age: 25 };
    await adv.setJSON("user", data);

    // 验证 JSON.stringify 被调用
    expect(mockRedis.setex).toHaveBeenCalled();
    const calledValue = mockRedis.setex.mock.calls[0][2];
    expect(JSON.parse(calledValue)).toEqual(data);

    // 模拟存储 JSON 字符串
    store.set("app:user", JSON.stringify(data));
    const result = await adv.getJSON("user");
    expect(result).toEqual(data);
  });

  it("getJSON 返回 null 当 key 不存在", async () => {
    const { vredis } = createMockVRedis("app:");
    const adv = vredis.getRedisAdvanced();

    const result = await adv.getJSON("nonexistent");
    expect(result).toBeNull();
  });

  it("getJSON 抛出异常当 JSON 解析失败", async () => {
    const { vredis, store } = createMockVRedis("app:");
    const adv = vredis.getRedisAdvanced();

    store.set("app:bad", "not-json");
    await expect(adv.getJSON("bad")).rejects.toThrow("value 无法解析为 JSON");
  });

  it("lock 非阻塞模式获取锁", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const adv = vredis.getRedisAdvanced();

    const result = await adv.lock("mylock");
    expect(result).toBe(true);
    expect(mockRedis.eval).toHaveBeenCalledWith(expect.stringContaining("INCR"), 1, "app:lock:mylock", 600);
  });

  it("unlock 释放锁", async () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const adv = vredis.getRedisAdvanced();

    await adv.unlock("mylock");
    expect(mockRedis.del).toHaveBeenCalledWith("app:lock:mylock");
  });
});

describe("RedisTransaction", () => {
  it("pipeline 创建管道", () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    tx.pipeline();
    expect(mockRedis.pipeline).toHaveBeenCalled();
  });

  it("multi 创建事务", () => {
    const { vredis, mockRedis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    tx.multi();
    expect(mockRedis.multi).toHaveBeenCalled();
  });

  it("createCommand 添加 keyHeader", () => {
    const { vredis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    const cmd = tx.createCommand(["set", "mykey", "value"]);
    expect(cmd).toEqual(["set", "app:mykey", "value"]);
  });

  it("createCommand 自定义 keyIndexes", () => {
    const { vredis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    const cmd = tx.createCommand(["mset", "k1", "v1", "k2", "v2"], [1, 3]);
    expect(cmd).toEqual(["mset", "app:k1", "v1", "app:k2", "v2"]);
  });

  it("createCommands 批量创建命令（不重复 push）", () => {
    const { vredis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    const result = tx.createCommands([
      { command: ["set", "k1", "v1"], keyIndexes: [1] },
      { command: ["get", "k2"], keyIndexes: [1] },
    ]);

    // 验证不会因多个 keyIndex 导致重复 push
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual(["set", "app:k1", "v1"]);
    expect(result[1]).toEqual(["get", "app:k2"]);
  });

  it("createCommands 多 keyIndex 正确添加前缀", () => {
    const { vredis } = createMockVRedis("app:");
    const tx = vredis.getRedisTransaction();

    const result = tx.createCommands([
      { command: ["rename", "old", "new"], keyIndexes: [1, 2] },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(["rename", "app:old", "app:new"]);
  });
});

describe("keyHeader 前缀功能", () => {
  it("无 keyHeader 时不添加前缀", async () => {
    const { vredis, mockRedis } = createMockVRedis("");
    const str = vredis.getRedisString();

    await str.set("key1", "value1");
    expect(mockRedis.setex).toHaveBeenCalledWith("key1", 600, "value1");
  });

  it("有 keyHeader 时正确添加前缀", async () => {
    const { vredis, mockRedis } = createMockVRedis("myapp:prod:");
    const str = vredis.getRedisString();

    await str.set("key1", "value1");
    expect(mockRedis.setex).toHaveBeenCalledWith("myapp:prod:key1", 600, "value1");
  });
});
