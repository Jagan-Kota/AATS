declare module 'react-native-sqlite-storage' {
    export interface DBConnection {
        executeSql(
            sql: string,
            params?: any[],
            success?: (result: ResultSet) => void,
            error?: (error: any) => void
        ): Promise<[ResultSet]>;
        transaction(
            callback: (tx: Transaction) => void,
            error?: (error: any) => void,
            success?: () => void
        ): Promise<void>;
    }

    export interface ResultSet {
        rows: {
            length: number;
            item(index: number): any;
        };
        rowsAffected: number;
        insertId: number;
    }

    export interface Transaction {
        executeSql(
            sql: string,
            params?: any[],
            success?: (tx: Transaction, result: ResultSet) => void,
            error?: (tx: Transaction, error: any) => void
        ): void;
    }

    export interface SQLiteDatabase extends DBConnection { }

    export function openDatabase(
        params: {
            name: string;
            location?: string;
            createFromLocation?: string;
        },
        success?: () => void,
        error?: (error: any) => void
    ): Promise<SQLiteDatabase>;

    export function DEBUG(debug: boolean): void;
    export function enablePromise(enable: boolean): void;

    export default {
        openDatabase,
        DEBUG,
        enablePromise,
    };
}
