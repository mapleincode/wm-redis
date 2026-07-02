/**
 * Redis 事务与管道操作封装
 * 提供 pipeline、multi 事务、命令创建等功能
 */
import { RedisBase } from "./RedisBase";
import { type ChainableCommander } from "ioredis";
import { type Command } from "../type";
import { testType } from "../utils";

type CommandsUnion = unknown[][] | Command[];

export class RedisTransaction extends RedisBase {
  /**
   * 创建 pipeline（非事务）
   * @returns ChainableCommander 对象
   */
  pipeline (): ChainableCommander {
    return this.redis.pipeline();
  }

  /**
   * 事务执行，直接执行命令数组
   * Command 对象的 key 会自动添加 keyHeader（unknown[][] 不会添加 key）
   * @param commands - 命令数组，可以是 Command[] 或 unknown[][]
   * @returns 执行结果数组
   */
  async multiWithExec (commands: CommandsUnion): Promise<Array<[error: Error | null, result: unknown]> | null> {
    if (testType<CommandsUnion, Command[]>(commands, "command")) {
      commands = this.createCommands(commands);
    }
    return await this.redis.multi(commands).exec();
  }

  /**
   * 返回 ChainableCommander 对象，用于手动拼接事务命令
   * 注意：key 默认不会添加 keyHeader，需手动处理
   * @returns ChainableCommander 对象，最后调用 exec() 执行
   */
  multi (): ChainableCommander {
    return this.redis.multi();
  }

  /**
   * 创建命令数组，自动为 key 添加 keyHeader
   * @param command - 命令参数数组
   * @param keyIndexes - 指定哪些位置是 key，需要添加 keyHeader，默认 [1]
   * @returns 处理后的命令数组
   */
  createCommand (command: string[], keyIndexes?: number[]): string[] {
    if (keyIndexes == null) {
      keyIndexes = [1];
    }

    for (const keyIndex of keyIndexes) {
      if (keyIndex >= command.length) {
        continue;
      }
      command[keyIndex] = this.addKeyHeader(command[keyIndex]);
    }

    return command;
  }

  /**
   * 批量创建命令，自动为 key 添加 keyHeader
   * @param commands - Command 对象数组
   * @returns 处理后的命令二维数组
   */
  createCommands (commands: Command[]): string[][] {
    const resultCommands: string[][] = [];
    for (const command of commands) {
      const commandFields = command.command;
      const keyIndexes = command.keyIndexes == null ? [1] : command.keyIndexes;

      for (const keyIndex of keyIndexes) {
        if (keyIndex >= commandFields.length) {
          continue;
        }
        commandFields[keyIndex] = this.addKeyHeader(commandFields[keyIndex]);
      }
      resultCommands.push(commandFields);
    }
    return resultCommands;
  }
}
