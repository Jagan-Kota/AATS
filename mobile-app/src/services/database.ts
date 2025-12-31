import SQLite from 'react-native-sqlite-storage';

// Enable debug mode
SQLite.DEBUG(true);
SQLite.enablePromise(true);

let database: SQLite.SQLiteDatabase | null = null;

const DATABASE_NAME = 'attendance.db';
const DATABASE_VERSION = 1;

// Tables
const TABLES = {
  ATTENDANCE: `
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId TEXT NOT NULL,
      organizationId TEXT NOT NULL,
      imageBase64 TEXT,
      timestamp TEXT NOT NULL,
      location TEXT,
      type TEXT NOT NULL CHECK (type IN ('check-in', 'check-out')),
      synced INTEGER DEFAULT 0,
      syncedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
  
  EMPLOYEES: `
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      employeeId TEXT UNIQUE NOT NULL,
      fullName TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      address TEXT,
      pincode TEXT,
      joinDate TEXT,
      status TEXT DEFAULT 'ACTIVE',
      faceData TEXT,
      organizationId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
  
  LEAVES: `
    CREATE TABLE IF NOT EXISTS leaves (
      id TEXT PRIMARY KEY,
      employeeId TEXT NOT NULL,
      date TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT DEFAULT 'PENDING',
      approvedBy TEXT,
      approvedAt TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(employeeId, date)
    );
  `,
  
  HOLIDAYS: `
    CREATE TABLE IF NOT EXISTS holidays (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      organizationId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
  
  USER_SESSION: `
    CREATE TABLE IF NOT EXISTS user_session (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      token TEXT,
      userRole TEXT,
      userData TEXT,
      lastSync TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
  
  SYNC_QUEUE: `
    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entityType TEXT NOT NULL,
      entityId TEXT NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete')),
      data TEXT NOT NULL,
      attempts INTEGER DEFAULT 0,
      lastAttempt TEXT,
      error TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `,
};

// Indexes
const INDEXES = [
  'CREATE INDEX IF NOT EXISTS idx_attendance_employeeId ON attendance(employeeId);',
  'CREATE INDEX IF NOT EXISTS idx_attendance_synced ON attendance(synced);',
  'CREATE INDEX IF NOT EXISTS idx_attendance_timestamp ON attendance(timestamp);',
  'CREATE INDEX IF NOT EXISTS idx_leaves_employeeId ON leaves(employeeId);',
  'CREATE INDEX IF NOT EXISTS idx_leaves_status ON leaves(status);',
  'CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);',
  'CREATE INDEX IF NOT EXISTS idx_sync_queue_entity ON sync_queue(entityType, entityId);',
];

export const initDatabase = async (): Promise<void> => {
  try {
    console.log('Opening database...');
    
    database = await SQLite.openDatabase({
      name: DATABASE_NAME,
      location: 'default',
    });

    console.log('Database opened successfully');

    // Create tables
    for (const [tableName, createSQL] of Object.entries(TABLES)) {
      await database.executeSql(createSQL);
      console.log(`Table ${tableName} created or already exists`);
    }

    // Create indexes
    for (const indexSQL of INDEXES) {
      await database.executeSql(indexSQL);
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!database) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return database;
};

// Generic CRUD operations
export const executeQuery = async (
  query: string,
  params: any[] = []
): Promise<any[]> => {
  try {
    const db = getDatabase();
    const [results] = await db.executeSql(query, params);
    
    const rows: any[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      rows.push(results.rows.item(i));
    }
    
    return rows;
  } catch (error) {
    console.error('Query execution error:', error);
    throw error;
  }
};

export const executeTransaction = async (
  queries: Array<{ query: string; params?: any[] }>
): Promise<void> => {
  try {
    const db = getDatabase();
    
    await db.transaction(async (tx) => {
      for (const { query, params = [] } of queries) {
        await tx.executeSql(query, params);
      }
    });
  } catch (error) {
    console.error('Transaction execution error:', error);
    throw error;
  }
};

// Attendance operations
export const storeOfflineAttendance = async (data: {
  employeeId: string;
  organizationId: string;
  imageBase64: string;
  timestamp: string;
  location: string;
  type: 'check-in' | 'check-out';
}): Promise<void> => {
  const query = `
    INSERT INTO attendance (
      employeeId, organizationId, imageBase64, timestamp, 
      location, type, synced, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `;
  
  const params = [
    data.employeeId,
    data.organizationId,
    data.imageBase64,
    data.timestamp,
    data.location,
    data.type,
    new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
  
  // Add to sync queue
  await addToSyncQueue('attendance', 'create', data);
};

export const getOfflineAttendance = async (
  employeeId?: string,
  synced: boolean = false
): Promise<any[]> => {
  let query = 'SELECT * FROM attendance WHERE synced = ?';
  let params = [synced ? 1 : 0];
  
  if (employeeId) {
    query += ' AND employeeId = ?';
    params.push(employeeId);
  }
  
  query += ' ORDER BY timestamp DESC';
  
  return await executeQuery(query, params);
};

export const markAttendanceAsSynced = async (id: number): Promise<void> => {
  const query = `
    UPDATE attendance 
    SET synced = 1, syncedAt = ?, updatedAt = ?
    WHERE id = ?
  `;
  
  const params = [
    new Date().toISOString(),
    new Date().toISOString(),
    id,
  ];
  
  await executeQuery(query, params);
};

// Employee operations
export const storeEmployee = async (employee: any): Promise<void> => {
  const query = `
    INSERT OR REPLACE INTO employees (
      id, employeeId, fullName, email, phone, address, pincode,
      joinDate, status, faceData, organizationId, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  const params = [
    employee.id,
    employee.employeeId,
    employee.fullName,
    employee.email,
    employee.phone,
    employee.address,
    employee.pincode,
    employee.joinDate,
    employee.status,
    employee.faceData,
    employee.organizationId,
    employee.createdAt || new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
};

export const getEmployees = async (organizationId?: string): Promise<any[]> => {
  let query = 'SELECT * FROM employees';
  let params: any[] = [];
  
  if (organizationId) {
    query += ' WHERE organizationId = ?';
    params.push(organizationId);
  }
  
  query += ' ORDER BY fullName';
  
  return await executeQuery(query, params);
};

export const getEmployeeByEmail = async (email: string): Promise<any | null> => {
  const query = 'SELECT * FROM employees WHERE email = ?';
  const results = await executeQuery(query, [email]);
  return results.length > 0 ? results[0] : null;
};

// Leave operations
export const storeLeave = async (leave: any): Promise<void> => {
  const query = `
    INSERT OR REPLACE INTO leaves (
      id, employeeId, date, reason, status, approvedBy, approvedAt, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  const params = [
    leave.id,
    leave.employeeId,
    leave.date,
    leave.reason,
    leave.status,
    leave.approvedBy,
    leave.approvedAt,
    leave.createdAt || new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
};

export const getLeaves = async (employeeId?: string, status?: string): Promise<any[]> => {
  let query = 'SELECT * FROM leaves';
  let params: any[] = [];
  
  const conditions = [];
  if (employeeId) {
    conditions.push('employeeId = ?');
    params.push(employeeId);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  
  query += ' ORDER BY date DESC';
  
  return await executeQuery(query, params);
};

// Holiday operations
export const storeHoliday = async (holiday: any): Promise<void> => {
  const query = `
    INSERT OR REPLACE INTO holidays (
      id, date, name, description, organizationId, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  const params = [
    holiday.id,
    holiday.date,
    holiday.name,
    holiday.description,
    holiday.organizationId,
    holiday.createdAt || new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
};

export const getHolidays = async (organizationId?: string): Promise<any[]> => {
  let query = 'SELECT * FROM holidays';
  let params: any[] = [];
  
  if (organizationId) {
    query += ' WHERE organizationId = ?';
    params.push(organizationId);
  }
  
  query += ' ORDER BY date';
  
  return await executeQuery(query, params);
};

// User session operations
export const storeUserSession = async (session: {
  token?: string;
  userRole?: string;
  userData?: string;
}): Promise<void> => {
  const query = `
    INSERT OR REPLACE INTO user_session (
      id, token, userRole, userData, createdAt, updatedAt
    ) VALUES (1, ?, ?, ?, ?, ?)
  `;
  
  const params = [
    session.token || null,
    session.userRole || null,
    session.userData || null,
    new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
};

export const getUserSession = async (): Promise<any | null> => {
  const query = 'SELECT * FROM user_session WHERE id = 1';
  const results = await executeQuery(query);
  return results.length > 0 ? results[0] : null;
};

export const clearUserSession = async (): Promise<void> => {
  const query = 'DELETE FROM user_session WHERE id = 1';
  await executeQuery(query);
};

// Sync queue operations
export const addToSyncQueue = async (
  entityType: string,
  action: string,
  data: any
): Promise<void> => {
  const query = `
    INSERT INTO sync_queue (
      entityType, entityId, action, data, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  const params = [
    entityType,
    data.id || data.employeeId || Date.now().toString(),
    action,
    JSON.stringify(data),
    new Date().toISOString(),
    new Date().toISOString(),
  ];
  
  await executeQuery(query, params);
};

export const getSyncQueue = async (entityType?: string): Promise<any[]> => {
  let query = 'SELECT * FROM sync_queue';
  let params: any[] = [];
  
  if (entityType) {
    query += ' WHERE entityType = ?';
    params.push(entityType);
  }
  
  query += ' ORDER BY createdAt ASC';
  
  return await executeQuery(query, params);
};

export const removeFromSyncQueue = async (id: number): Promise<void> => {
  const query = 'DELETE FROM sync_queue WHERE id = ?';
  await executeQuery(query, [id]);
};

export const incrementSyncAttempts = async (
  id: number,
  error: string
): Promise<void> => {
  const query = `
    UPDATE sync_queue 
    SET attempts = attempts + 1, lastAttempt = ?, error = ?, updatedAt = ?
    WHERE id = ?
  `;
  
  const params = [
    new Date().toISOString(),
    error,
    new Date().toISOString(),
    id,
  ];
  
  await executeQuery(query, params);
};

// Utility functions
export const clearDatabase = async (): Promise<void> => {
  const tables = [
    'attendance',
    'employees',
    'leaves',
    'holidays',
    'user_session',
    'sync_queue',
  ];
  
  for (const table of tables) {
    await executeQuery(`DELETE FROM ${table}`);
  }
};

export const getDatabaseStats = async (): Promise<any> => {
  const stats: any = {};
  
  const tables = [
    'attendance',
    'employees', 
    'leaves',
    'holidays',
    'sync_queue',
  ];
  
  for (const table of tables) {
    const result = await executeQuery(`SELECT COUNT(*) as count FROM ${table}`);
    stats[table] = result[0].count;
  }
  
  return stats;
};

// Generic store function for backward compatibility
export const storeOfflineData = async (
  entityType: string,
  data: any
): Promise<void> => {
  switch (entityType) {
    case 'attendance':
      await storeOfflineAttendance(data);
      break;
    case 'employee':
      await storeEmployee(data);
      break;
    case 'leave':
      await storeLeave(data);
      break;
    case 'holiday':
      await storeHoliday(data);
      break;
    default:
      await addToSyncQueue(entityType, 'create', data);
  }
};

export const getOfflineData = async (entityType: string): Promise<any[]> => {
  switch (entityType) {
    case 'attendance':
      return await getOfflineAttendance();
    case 'employee':
      return await getEmployees();
    case 'leave':
      return await getLeaves();
    case 'holiday':
      return await getHolidays();
    default:
      return await getSyncQueue(entityType);
  }
};
