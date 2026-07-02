# Changelog

本项目的所有重要变更记录在此文档中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
并且本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.1.0] - 2026-07-01

### Bug Fixes (问题修复)

- **RedisString**: 修复类名错误，将 `RedisKey` 修正为 `RedisString`（`components/RedisString.ts`）
- **RedisSortedSet**: 修复 `zRange` 方法中 `rev` 变量赋值错误，从 `options?.byScore` 修正为 `options?.rev`，此前 `REV` 选项无法正确生效
- **RedisSortedSet**: 修复 `zIncrBy` 方法中 `expireInSide` 参数错误，从 `member` 修正为 `key`，此前错误地对 member 设置过期时间
- **RedisTransaction**: 修复 `createCommands` 方法中 `resultCommands.push()` 位置错误，从 `keyIndexes` 循环内移到循环外，此前多 keyIndex 时命令被重复添加
- **RedisSet**: 修复 `sInterStore` / `sUnionStore` 参数传递错误，`otherKeys` 数组添加展开运算符 `...`
- **RedisHash**: 修复 `HKeys` 方法签名错误，移除多余的 `subKey`、`value`、`seconds` 参数
- **RedisAdvanced**: 修复 `lockWithValue` 中 valueKey 前缀格式不一致问题（`lock:value` -> `lock:value:`），并改进逻辑一致性

### Improvements (代码优化)

- **VRedis**: `getJSON` 改为泛型方法 `getJSON<T>`，返回类型从 `Object | null` 改为 `T | null`
- **VRedis**: `setJSON` 参数类型从 `any` 改为 `unknown`，提升类型安全
- **VRedis**: 构造函数 `options` 参数改为可选（`options?: VRedisOptions`）
- **RedisHash**: 方法命名从 PascalCase 统一为 camelCase（`HMSet` -> `hmSet`，`HSet` -> `hSet` 等）
- **RedisString**: `set` 方法优化，当 `seconds > 0` 时使用 `setex` 原子操作替代 `set + expire` 两步操作，消除竞态风险
- **RedisList**: `blPop` / `brPop` 方法统一使用数组参数调用 ioredis，修复类型兼容问题
- **RedisHash**: `hmGet` / `hDel` 使用展开运算符（`...fields`）适配 ioredis API
- **RedisSortedSet**: `zAdd` 参数类型扩展为 `string | number | Array<string | number>`，支持数组展开
- **RedisSortedSet**: 多个方法中 `defaultTimeout` 修正为 `defaultExpireTime`（`zUnionStore`、`zRank`、`zCount`、`zAdd`）
- **utils**: `sleep` 函数参数从 `seconds` 修正为 `milliseconds`，消除命名歧义
- **utils**: 类型守卫函数泛型从 `Object` 改为 `object`，移除不必要的 `eslint-disable` 注释
- **RedisAdvanced**: `setJSON` 参数从 `any` 改为 `unknown`
- 清理 `utils.ts` 顶部大段注释代码
- 清理 `RedisList.ts` 中注释掉的代码
- 所有组件添加完整 JSDoc 注释（参数说明、返回值说明）
- 修复注释中的错别字（如"设置 key 的过期时间亿以毫秒计" -> "以毫秒为单位"）
- **package.json**: 补充 `description` 字段

### Documentation (文档)

- 新增 `README.md`，包含：
  - 项目简介与特性说明
  - 安装方式
  - 快速开始示例
  - 完整配置参数说明表格
  - 按模块分节的 API 文档（VRedis、RedisString、RedisKey、RedisHash、RedisSet、RedisList、RedisSortedSet、RedisAdvanced、RedisTransaction）
  - 分布式锁使用示例
  - 事务使用示例

### Testing (测试)

- 新增 Jest + ts-jest 测试框架配置（`jest.config.js`）
- 新增 `__tests__/helpers.ts` mock 辅助工具，提供完整的 Redis mock 实现
- 新增 `__tests__/index.test.ts`，包含 57 个测试用例，覆盖：
  - RedisString 模块（11 个测试）
  - RedisKey 模块（8 个测试）
  - RedisHash 模块（7 个测试）
  - RedisSet 模块（6 个测试）
  - RedisList 模块（7 个测试）
  - RedisSortedSet 模块（5 个测试）
  - RedisAdvanced 模块（5 个测试）
  - RedisTransaction 模块（6 个测试）
  - keyHeader 前缀功能（2 个测试）

### Breaking Changes (破坏性变更)

- **RedisHash**: 方法名从 PascalCase 改为 camelCase，如 `HMSet` -> `hmSet`、`HSet` -> `hSet`、`HGet` -> `hGet` 等
- **RedisList**: `lPop` 方法签名变更，移除无用的 `value` 参数
- **RedisAdvanced**: `lockWithValue` 的 valueKey 前缀从 `lock:value` 改为 `lock:value:`，与之前版本不兼容
