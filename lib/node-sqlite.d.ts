declare module "node:sqlite" {
  type SQLValue = string | number | null | Uint8Array;
  type Statement = {
    all(...values: SQLValue[]): Record<string, unknown>[];
    get(...values: SQLValue[]): Record<string, unknown> | undefined;
    run(...values: SQLValue[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  };

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): Statement;
  }
}
