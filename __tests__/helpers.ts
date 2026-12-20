/**
 * 测试辅助工具
 * 提供 mock 的 VRedis 实例，用于单元测试
 */
import VRedis from "../VRedis";

// 创建 mock Redis 实例
export function createMockRedis () {
  const store = new Map<string, any>();
  const expiries = new Map<string, number>();

  const mockRedis = {
    // String
    set: jest.fn(async (key: string, value: string, ...args: any[]) => {
      // 支持 SET key value [EX seconds] [NX] 形式
      const nx = args.includes("NX");
      if (nx && store.has(key)) return null;
      store.set(key, value);
      const exIndex = args.indexOf("EX");
      if (exIndex >= 0) expiries.set(key, Number(args[exIndex + 1]));
      return "OK";
    }),
    // 模拟 incr 的 Lua 脚本：INCR 后仅首次（值为 1）设置 TTL
    eval: jest.fn(async (script: string, numKeys: number, ...args: any[]) => {
      if (script.includes("INCR")) {
        const key = args[0];
        const seconds = Number(args[numKeys]);
        const val = parseInt(store.get(key) ?? "0") + 1;
        store.set(key, String(val));
        if (val === 1 && seconds > 0) expiries.set(key, seconds);
        return val;
      }
      throw new Error("mock eval: unsupported script");
    }),
    setex: jest.fn(async (key: string, seconds: number, value: string) => { store.set(key, value); expiries.set(key, seconds); return "OK"; }),
    get: jest.fn(async (key: string) => store.get(key) ?? null),
    del: jest.fn(async (...keys: string[]) => { let count = 0; keys.forEach(k => { if (store.delete(k)) count++; }); return count; }),
    expire: jest.fn(async (key: string, seconds: number) => { expiries.set(key, seconds); return 1; }),
    incr: jest.fn(async (key: string) => { const val = parseInt(store.get(key) ?? "0") + 1; store.set(key, String(val)); return val; }),
    decr: jest.fn(async (key: string) => { const val = parseInt(store.get(key) ?? "0") - 1; store.set(key, String(val)); return val; }),
    incrby: jest.fn(async (key: string, increment: number) => { const val = parseInt(store.get(key) ?? "0") + increment; store.set(key, String(val)); return val; }),
    decrby: jest.fn(async (key: string, decrement: number) => { const val = parseInt(store.get(key) ?? "0") - decrement; store.set(key, String(val)); return val; }),
    incrbyfloat: jest.fn(async (key: string, increment: number) => { const val = parseFloat(store.get(key) ?? "0") + increment; store.set(key, String(val)); return String(val); }),
    setnx: jest.fn(async (key: string, value: string) => { if (!store.has(key)) { store.set(key, value); return 1; } return 0; }),
    mset: jest.fn(async (obj: Record<string, string>) => { Object.entries(obj).forEach(([k, v]) => store.set(k, v)); return "OK"; }),
    mget: jest.fn(async (keys: string[]) => keys.map(k => store.get(k) ?? null)),
    msetnx: jest.fn(async (obj: Record<string, string>) => { const hasAny = Object.keys(obj).some(k => store.has(k)); if (!hasAny) { Object.entries(obj).forEach(([k, v]) => store.set(k, v)); return 1; } return 0; }),
    getrange: jest.fn(async (key: string, start: number, end: number) => (store.get(key) ?? "").substring(start, end + 1)),
    setrange: jest.fn(async (key: string, offset: number, value: string) => { const s = store.get(key) ?? ""; const result = s.substring(0, offset) + value + s.substring(offset + value.length); store.set(key, result); return result.length; }),
    strlen: jest.fn(async (key: string) => (store.get(key) ?? "").length),
    getbit: jest.fn(async () => 0),
    setbit: jest.fn(async () => 0),
    append: jest.fn(async (key: string, value: string) => { const s = (store.get(key) ?? "") + value; store.set(key, s); return s.length; }),
    getset: jest.fn(async (key: string, value: string) => { const old = store.get(key) ?? null; store.set(key, value); return old; }),
    psetex: jest.fn(async (key: string, ms: number, value: string) => { store.set(key, value); return "OK"; }),

    // Key
    type: jest.fn(async (key: string) => store.has(key) ? "string" : "none"),
    pexpireat: jest.fn(async () => 1),
    rename: jest.fn(async (key: string, newKey: string) => { const val = store.get(key); store.delete(key); store.set(newKey, val); return "OK"; }),
    persist: jest.fn(async () => 1),
    move: jest.fn(async () => 1),
    randomkey: jest.fn(async () => null),
    dump: jest.fn(async (key: string) => store.get(key) ?? null),
    ttl: jest.fn(async (key: string) => expiries.has(key) ? (expiries.get(key) ?? -1) : -1),
    pttl: jest.fn(async (key: string) => expiries.has(key) ? (expiries.get(key) ?? 0) * 1000 : -1),
    renamenx: jest.fn(async (key: string, newKey: string) => { if (!store.has(newKey)) { const val = store.get(key); store.delete(key); store.set(newKey, val); return 1; } return 0; }),
    exists: jest.fn(async (keys: string[]) => keys.filter(k => store.has(k)).length),
    expireat: jest.fn(async () => 1),
    keys: jest.fn(async (pattern: string) => { const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$"); return [...store.keys()].filter(k => regex.test(k)); }),

    // Hash
    hset: jest.fn(async (key: string, field: Record<string, string>) => { let h = store.get(key) ?? {}; h = { ...h, ...field }; store.set(key, h); return Object.keys(field).length; }),
    hmset: jest.fn(async (key: string, fields: Record<string, string>) => { let h = store.get(key) ?? {}; h = { ...h, ...fields }; store.set(key, h); return "OK"; }),
    hget: jest.fn(async (key: string, field: string) => { const h = store.get(key) ?? {}; return h[field] ?? null; }),
    hmget: jest.fn(async (key: string, ...fields: string[]) => { const h = store.get(key) ?? {}; return fields.map(f => h[f] ?? null); }),
    hgetall: jest.fn(async (key: string) => store.get(key) ?? {}),
    hdexists: jest.fn(async () => 1),
    hexists: jest.fn(async (key: string, field: string) => { const h = store.get(key) ?? {}; return field in h ? 1 : 0; }),
    hincrby: jest.fn(async (key: string, field: string, inc: number) => { let h = store.get(key) ?? {}; const val = parseInt(h[field] ?? "0") + inc; h[field] = String(val); store.set(key, h); return val; }),
    hincrbyfloat: jest.fn(async (key: string, field: string, inc: number) => { let h = store.get(key) ?? {}; const val = parseFloat(h[field] ?? "0") + inc; h[field] = String(val); store.set(key, h); return String(val); }),
    hlen: jest.fn(async (key: string) => Object.keys(store.get(key) ?? {}).length),
    hdel: jest.fn(async (key: string, ...fields: string[]) => { let h = store.get(key) ?? {}; let count = 0; fields.forEach(f => { if (f in h) { delete h[f]; count++; } }); store.set(key, h); return count; }),
    hvals: jest.fn(async (key: string) => Object.values(store.get(key) ?? {})),
    hkeys: jest.fn(async (key: string) => Object.keys(store.get(key) ?? {})),
    hsetnx: jest.fn(async (key: string, field: string, value: string) => { let h = store.get(key) ?? {}; if (!(field in h)) { h[field] = value; store.set(key, h); return 1; } return 0; }),

    // Set
    sadd: jest.fn(async (key: string, members: string[]) => { let s = new Set(store.get(key) ?? []); let count = 0; members.forEach(m => { if (!s.has(m)) { s.add(m); count++; } }); store.set(key, [...s]); return count; }),
    scard: jest.fn(async (key: string) => (store.get(key) ?? []).length),
    sismember: jest.fn(async (key: string, member: string) => (store.get(key) ?? []).includes(member) ? 1 : 0),
    smembers: jest.fn(async (key: string) => store.get(key) ?? []),
    srandmember: jest.fn(async (key: string, count: number) => (store.get(key) ?? []).slice(0, count)),
    spop: jest.fn(async (key: string, count: number) => { const arr = store.get(key) ?? []; const popped = arr.splice(0, count); store.set(key, arr); return popped; }),
    srem: jest.fn(async (key: string, members: string[]) => { let arr = store.get(key) ?? []; let count = 0; members.forEach(m => { const idx = arr.indexOf(m); if (idx >= 0) { arr.splice(idx, 1); count++; } }); store.set(key, arr); return count; }),
    smove: jest.fn(async () => 1),
    sunion: jest.fn(async (sourceKey: string, ...otherKeys: string[]) => { const all = new Set([...(store.get(sourceKey) ?? []), ...otherKeys.flatMap(k => store.get(k) ?? [])]); return [...all]; }),
    sinter: jest.fn(async (sourceKey: string, ...otherKeys: string[]) => { const sets = otherKeys.map(k => new Set(store.get(k) ?? [])); return (store.get(sourceKey) ?? []).filter((m: string) => sets.every(s => s.has(m))); }),
    sdiff: jest.fn(async (sourceKey: string, ...otherKeys: string[]) => { const others = new Set(otherKeys.flatMap(k => store.get(k) ?? [])); return (store.get(sourceKey) ?? []).filter((m: string) => !others.has(m)); }),
    sdiffstore: jest.fn(async (dest: string, sourceKey: string, ...otherKeys: string[]) => { const others = new Set(otherKeys.flatMap(k => store.get(k) ?? [])); const diff = (store.get(sourceKey) ?? []).filter((m: string) => !others.has(m)); store.set(dest, diff); return diff.length; }),
    sinterstore: jest.fn(async (dest: string, sourceKey: string, ...otherKeys: string[]) => { const sets = otherKeys.map(k => new Set(store.get(k) ?? [])); const inter = (store.get(sourceKey) ?? []).filter((m: string) => sets.every(s => s.has(m))); store.set(dest, inter); return inter.length; }),
    sunionstore: jest.fn(async (dest: string, sourceKey: string, ...otherKeys: string[]) => { const all = new Set([...(store.get(sourceKey) ?? []), ...otherKeys.flatMap(k => store.get(k) ?? [])]); store.set(dest, [...all]); return all.size; }),
    sscan: jest.fn(async (key: string, cursor: number) => [String(cursor), store.get(key) ?? []]),

    // List
    lpush: jest.fn(async (key: string, value: any) => { const arr = store.get(key) ?? []; const vals = Array.isArray(value) ? value : [value]; arr.unshift(...vals); store.set(key, arr); return arr.length; }),
    rpush: jest.fn(async (key: string, value: any) => { const arr = store.get(key) ?? []; const vals = Array.isArray(value) ? value : [value]; arr.push(...vals); store.set(key, arr); return arr.length; }),
    lpop: jest.fn(async (key: string) => { const arr = store.get(key) ?? []; return arr.shift() ?? null; }),
    rpop: jest.fn(async (key: string) => { const arr = store.get(key) ?? []; return arr.pop() ?? null; }),
    lpushx: jest.fn(async (key: string, value: any) => { if (!store.has(key)) return 0; const arr = store.get(key); const vals = Array.isArray(value) ? value : [value]; arr.unshift(...vals); return arr.length; }),
    rpushx: jest.fn(async (key: string, value: any) => { if (!store.has(key)) return 0; const arr = store.get(key); const vals = Array.isArray(value) ? value : [value]; arr.push(...vals); return arr.length; }),
    llen: jest.fn(async (key: string) => (store.get(key) ?? []).length),
    lrange: jest.fn(async (key: string, start: number, stop: number) => { const arr = store.get(key) ?? []; return arr.slice(start, stop === -1 ? undefined : stop + 1); }),
    lindex: jest.fn(async (key: string, index: number) => (store.get(key) ?? [])[index] ?? null),
    lset: jest.fn(async (key: string, index: number, value: string) => { const arr = store.get(key) ?? []; arr[index] = value; store.set(key, arr); return "OK"; }),
    lrem: jest.fn(async (key: string, count: number, element: string) => { let arr: string[] = store.get(key) ?? []; const before = arr.length; arr = arr.filter((e: string) => e !== element); store.set(key, arr); return before - arr.length; }),
    ltrim: jest.fn(async (key: string, start: number, stop: number) => { const arr = (store.get(key) ?? []).slice(start, stop === -1 ? undefined : stop + 1); store.set(key, arr); return "OK"; }),
    linsert: jest.fn(async (key: string, pos: string, pivot: string, element: string) => { const arr = store.get(key) ?? []; const idx = arr.indexOf(pivot); if (idx < 0) return -1; arr.splice(idx, 0, element); store.set(key, arr); return arr.length; }),
    rpoplpush: jest.fn(async (src: string, dest: string) => { const arr = store.get(src) ?? []; const val = arr.pop(); if (val) { const destArr = store.get(dest) ?? []; destArr.unshift(val); store.set(dest, destArr); } return val ?? null; }),
    brpoplpush: jest.fn(async (src: string, dest: string) => { const arr = store.get(src) ?? []; const val = arr.pop(); if (val) { const destArr = store.get(dest) ?? []; destArr.unshift(val); store.set(dest, destArr); } return val ?? null; }),
    blpop: jest.fn(async (keys: string | string[]) => { const k = Array.isArray(keys) ? keys[0] : keys; const arr = store.get(k) ?? []; const val = arr.shift(); return val ? [k, val] : null; }),
    brpop: jest.fn(async (keys: string | string[]) => { const k = Array.isArray(keys) ? keys[0] : keys; const arr = store.get(k) ?? []; const val = arr.pop(); return val ? [k, val] : null; }),

    // Sorted Set
    zadd: jest.fn(async () => 1),
    zrem: jest.fn(async () => 1),
    zcard: jest.fn(async () => 0),
    zcount: jest.fn(async () => 0),
    zscore: jest.fn(async () => null),
    zrank: jest.fn(async () => null),
    zrevrank: jest.fn(async () => null),
    zincrby: jest.fn(async () => "1"),
    zrange: jest.fn(async () => []),
    zrevrange: jest.fn(async () => []),
    zrangebyscore: jest.fn(async () => []),
    zrevrangebyscore: jest.fn(async () => []),
    zrangebylex: jest.fn(async () => []),
    zunionstore: jest.fn(async () => 0),
    zinterstore: jest.fn(async () => 0),
    zremrangebyrank: jest.fn(async () => 0),
    zremrangebyscore: jest.fn(async () => 0),
    zremrangebylex: jest.fn(async () => 0),
    zlexcount: jest.fn(async () => 0),
    zscan: jest.fn(async () => ["0", []]),

    // Transaction
    pipeline: jest.fn(() => ({ exec: jest.fn() })),
    multi: jest.fn(() => ({ exec: jest.fn() })),
  };

  return { mockRedis, store, expiries };
}

// 创建带 mock 的 VRedis 实例
export function createMockVRedis (keyHeader = "test:") {
  const { mockRedis, store, expiries } = createMockRedis();

  // 直接构造一个 VRedis-like 对象，绕过构造函数
  const vredis = Object.create(VRedis.prototype);
  (vredis as any).$redis = mockRedis;
  (vredis as any).$options = {
    get keyHeader () { return keyHeader; },
    get defaultExpireTime () { return 600; },
    get defaultTimeout () { return 600; },
    get throwExpireError () { return false; },
    get defaultRetryTimes () { return 250; },
    get defaultRetryDelaySeconds () { return 2; },
  };

  // 初始化组件
  const { RedisKey } = require("../components/RedisKey");
  const { RedisAdvanced } = require("../components/RedisAdvanced");
  const RedisSet = require("../components/RedisSet").default;
  const RedisString = require("../components/RedisString").default;
  const { RedisList } = require("../components/RedisList");
  const { RedisHash } = require("../components/RedisHash");
  const { RedisSortedSet } = require("../components/RedisSortedSet");
  const { RedisTransaction } = require("../components/RedisTransaction");

  (vredis as any).$redisKey = new RedisKey(vredis);
  (vredis as any).$redisSet = new RedisSet(vredis);
  (vredis as any).$redisAdvanced = new RedisAdvanced(vredis);
  (vredis as any).$redisString = new RedisString(vredis);
  (vredis as any).$redisList = new RedisList(vredis);
  (vredis as any).$redisHash = new RedisHash(vredis);
  (vredis as any).$redisSortedSet = new RedisSortedSet(vredis);
  (vredis as any).$redisTransaction = new RedisTransaction(vredis);

  // 添加 getter 方法
  (vredis as any).getRedis = () => mockRedis;
  (vredis as any).getOptions = () => (vredis as any).$options;
  (vredis as any).getRedisKey = () => (vredis as any).$redisKey;
  (vredis as any).getRedisSet = () => (vredis as any).$redisSet;
  (vredis as any).getRedisAdvanced = () => (vredis as any).$redisAdvanced;
  (vredis as any).getRedisString = () => (vredis as any).$redisString;
  (vredis as any).getRedisList = () => (vredis as any).$redisList;
  (vredis as any).getRedisHash = () => (vredis as any).$redisHash;
  (vredis as any).getRedisSortedSet = () => (vredis as any).$redisSortedSet;
  (vredis as any).getRedisTransaction = () => (vredis as any).$redisTransaction;

  return { vredis, mockRedis, store, expiries };
}
