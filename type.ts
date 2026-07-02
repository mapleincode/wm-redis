/**
 * 类型定义模块
 * 定义 VRedis 配置、命令、范围查询等接口和类型
 */

/** VRedis 配置选项 */
export interface VRedisOptions {
  /** key 前缀，用于多租户或环境隔离 */
  keyHeader?: string
  /** 默认过期时间（秒），默认 600 */
  defaultExpireTime?: number
  /** 默认阻塞超时时间（秒），默认 600 */
  defaultTimeout?: number
  /** 设置过期时间失败时是否抛出异常，默认 false */
  throwExpireError?: boolean
  /** 默认最大重试次数，默认 250 */
  defaultRetryTimes?: number
  /** 默认重试延迟（秒），默认 2 */
  defaultRetryDelaySeconds?: number
}

/** key 解释器类型（装饰器用） */
export type keyInterpreter = (target: any, propertyKey: string, descriptor: TypedPropertyDescriptor<any>) => void

/** 按字典区间查询的选项 */
export interface RangByLexOptions {
  offset?: number
  count?: number
}

/** SCAN 命令选项 */
export interface ScanOptions {
  pattern?: string
  count?: number
}

/** ZRANGE 命令参数枚举 */
export enum RangeArgs {
  WITH_SCORES = "WITHSCORES",
  LIMIT = "LIMIT",
  BY_SCORE = "BYSCORE",
  REV = "REV",
  BY_LEX = "BYLEX"
}

/** ZRANGE 命令选项 */
export interface RangeOptions {
  withScores?: boolean
  byScore?: boolean
  byLex?: boolean
  rev?: boolean
  offset?: number
  count?: number
}

/** MULTI 事务选项 */
export interface MultiOptions {
  pipeline: boolean
}

/** 事务命令对象 */
export interface Command {
  command: string[]
  keyIndexes?: number[]
}

/** 分布式锁选项 */
export interface LockOptions {
  blocking?: boolean
  seconds?: number
  timeout?: number
  maxRetryTimes?: number
  retryDelaySeconds?: number
}
