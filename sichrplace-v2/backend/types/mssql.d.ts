declare module 'mssql' {
  export interface ConnectionPool {
    connect(): Promise<ConnectionPool>;
    closing: boolean;
    connected: boolean;
    request(): any;
  }

  export interface ConnectionPoolOptions {
    server: string;
    database: string;
    authentication: {
      type: string;
      options: {
        userName: string;
        password: string;
      };
    };
    port: number;
    pool: {
      max: number;
      min: number;
      idleTimeoutMillis: number;
    };
    options: {
      trustServerCertificate: boolean;
      encrypt: boolean;
    };
  }

  export const sql: any;
  export = sql;
}
