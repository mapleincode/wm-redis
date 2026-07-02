/**
 * 工具函数模块
 * 提供 JSON 序列化装饰器、类型检查、延迟执行等通用功能
 */

import { type keyInterpreter } from "./type";

/**
 * 装饰器：将指定位置的参数序列化为 JSON 字符串
 * @param argsIndex - 要序列化的参数索引，默认 1
 */

export function toJson (argsIndex?: number): keyInterpreter {
  let index = 1;
  if (argsIndex !== undefined) {
    index = argsIndex;
  }

  // eslint-disable-next-line @typescript-eslint/ban-types
  return function (target: any, propertyKey: string, descriptor: TypedPropertyDescriptor<any>): void {
    if (descriptor.value != null) {
      const method = descriptor.value;

      descriptor.value = function (...args: any[]) {
        const data = args[index];
        args[index] = JSON.stringify(data);
        return method.apply(this, args as any);
      };
    }
  };
}

/**
 * 类型守卫：检查对象是否包含指定字段
 * @param s - 要检查的对象
 * @param fields - 要检查的字段名或字段名数组
 * @returns 是否包含所有指定字段
 */
export function testType<D extends object, E extends D> (s: D, fields: string[] | string): s is E {
  if (typeof fields === "string") {
    fields = [fields];
  }

  return fields.every(field => field in s);
}

/**
 * 类型守卫：检查对象是否包含指定单个字段
 * @param s - 要检查的对象
 * @param field - 要检查的字段名
 * @returns 是否包含指定字段
 */
export function testTypeX<D extends object, E extends D> (s: D, field: string): s is E {
  return field in s;
}

/**
 * 类型守卫：检查数组中的每个对象是否都包含指定字段
 * @param items - 要检查的对象数组
 * @param fields - 要检查的字段名或字段名数组
 * @returns 是否所有对象都包含指定字段
 */
export function testTypeList<D extends object, E extends D> (items: D[], fields: string | string[]): items is E[] {
  if (items.length === 0) {
    return true;
  }

  if (!Array.isArray(fields)) {
    fields = [fields];
  }

  for (const item of items) {
    const test = fields.every(field => field in item);
    if (!test) {
      return false;
    }
  }
  return true;
}

/**
 * 延迟执行
 * @param milliseconds - 延迟时间（毫秒）
 * @returns Promise
 */
export async function sleep (milliseconds: number): Promise<number> {
  return await new Promise((resolve) => {
    setTimeout(() => {
      resolve(1);
    }, milliseconds);
  });
}
