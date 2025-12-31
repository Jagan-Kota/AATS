import { NetInfo } from 'react-native-netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  getOfflineAttendance, 
  markAttendanceAsSynced,
  getSyncQueue,
  removeFromSyncQueue,
  incrementSyncAttempts,
  storeOfflineAttendance
} from './database';
import { apiService } from './api';

interface SyncResult {
  success: boolean;
  syncedItems: number;
  failedItems: number;
  errors: string[];
}

class SyncService {
  private isSyncing: boolean = false;
  private syncInterval: NodeJS.Timeout | null = null;
  private maxRetries: number = 3;

  constructor() {
    this.setupNetworkListener();
    this.startPeriodicSync();
  }

  private setupNetworkListener(): void {
    NetInfo.addEventListener(state => {
      if (state.isConnected && !this.isSyncing) {
        // Start sync when coming online
        this.syncAllData();
      }
    });
  }

  private startPeriodicSync(): void {
    // Sync every 5 minutes when online
    this.syncInterval = setInterval(async () => {
      const state = await NetInfo.fetch();
      if (state.isConnected && !this.isSyncing) {
        await this.syncAllData();
      }
    }, 5 * 60 * 1000);
  }

  public async syncAllData(): Promise<SyncResult> {
    if (this.isSyncing) {
      return {
        success: false,
        syncedItems: 0,
        failedItems: 0,
        errors: ['Sync already in progress']
      };
    }

    this.isSyncing = true;

    try {
      console.log('Starting data synchronization...');
      
      const results = await Promise.allSettled([
        this.syncAttendanceData(),
        this.syncQueuedItems()
      ]);

      let totalSynced = 0;
      let totalFailed = 0;
      const allErrors: string[] = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          totalSynced += result.value.syncedItems;
          totalFailed += result.value.failedItems;
          allErrors.push(...result.value.errors);
        } else {
          totalFailed++;
          allErrors.push(`Sync operation ${index} failed: ${result.reason}`);
        }
      });

      const success = totalFailed === 0;
      
      console.log(`Sync completed: ${totalSynced} synced, ${totalFailed} failed`);
      
      return {
        success,
        syncedItems: totalSynced,
        failedItems: totalFailed,
        errors: allErrors
      };
    } catch (error) {
      console.error('Sync service error:', error);
      return {
        success: false,
        syncedItems: 0,
        failedItems: 1,
        errors: [error instanceof Error ? error.message : 'Unknown sync error']
      };
    } finally {
      this.isSyncing = false;
    }
  }

  private async syncAttendanceData(): Promise<SyncResult> {
    try {
      const offlineAttendance = await getOfflineAttendance();
      let syncedCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (const attendance of offlineAttendance) {
        try {
          // Parse the image data if needed
          const imageBase64 = attendance.imageBase64;
          const location = attendance.location;
          const timestamp = attendance.timestamp;

          // Send to server
          const response = await apiService.markAttendance(imageBase64, {
            timestamp,
            location
          });

          if (response.success) {
            // Mark as synced in local database
            await markAttendanceAsSynced(attendance.id);
            syncedCount++;
            console.log(`Attendance synced: ${attendance.id}`);
          } else {
            failedCount++;
            errors.push(`Failed to sync attendance ${attendance.id}: ${response.message}`);
          }
        } catch (error) {
          failedCount++;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`Error syncing attendance ${attendance.id}: ${errorMessage}`);
          console.error(`Error syncing attendance ${attendance.id}:`, error);
        }
      }

      return {
        success: failedCount === 0,
        syncedItems: syncedCount,
        failedItems: failedCount,
        errors
      };
    } catch (error) {
      console.error('Attendance sync error:', error);
      return {
        success: false,
        syncedItems: 0,
        failedItems: 1,
        errors: [error instanceof Error ? error.message : 'Attendance sync failed']
      };
    }
  }

  private async syncQueuedItems(): Promise<SyncResult> {
    try {
      const queuedItems = await getSyncQueue();
      let syncedCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      for (const item of queuedItems) {
        try {
          const data = JSON.parse(item.data);
          let success = false;

          // Handle different entity types
          switch (item.entityType) {
            case 'employee':
              success = await this.syncEmployeeData(item.action, data);
              break;
            case 'leave':
              success = await this.syncLeaveData(item.action, data);
              break;
            case 'holiday':
              success = await this.syncHolidayData(item.action, data);
              break;
            default:
              console.warn(`Unknown entity type: ${item.entityType}`);
              continue;
          }

          if (success) {
            await removeFromSyncQueue(item.id);
            syncedCount++;
            console.log(`Queue item synced: ${item.id}`);
          } else {
            await this.handleSyncFailure(item);
            failedCount++;
          }
        } catch (error) {
          await this.handleSyncFailure(item, error instanceof Error ? error.message : 'Unknown error');
          failedCount++;
        }
      }

      return {
        success: failedCount === 0,
        syncedItems: syncedCount,
        failedItems: failedCount,
        errors
      };
    } catch (error) {
      console.error('Queue sync error:', error);
      return {
        success: false,
        syncedItems: 0,
        failedItems: 1,
        errors: [error instanceof Error ? error.message : 'Queue sync failed']
      };
    }
  }

  private async syncEmployeeData(action: string, data: any): Promise<boolean> {
    try {
      switch (action) {
        case 'create':
          const response = await apiService.registerEmployee(data);
          return response.success;
        case 'update':
          const updateResponse = await apiService.updateEmployee(data.id, data);
          return updateResponse.success;
        default:
          return false;
      }
    } catch (error) {
      console.error('Employee sync error:', error);
      return false;
    }
  }

  private async syncLeaveData(action: string, data: any): Promise<boolean> {
    try {
      switch (action) {
        case 'create':
          const response = await apiService.applyLeave(data);
          return response.success;
        default:
          return false;
      }
    } catch (error) {
      console.error('Leave sync error:', error);
      return false;
    }
  }

  private async syncHolidayData(action: string, data: any): Promise<boolean> {
    try {
      switch (action) {
        case 'create':
          // Holiday creation would be handled by employer/super admin
          return true;
        default:
          return false;
      }
    } catch (error) {
      console.error('Holiday sync error:', error);
      return false;
    }
  }

  private async handleSyncFailure(item: any, error?: string): Promise<void> {
    const errorMessage = error || 'Sync failed';
    await incrementSyncAttempts(item.id, errorMessage);

    // Remove item if it has exceeded max retries
    if (item.attempts >= this.maxRetries) {
      console.warn(`Removing queue item ${item.id} after ${this.maxRetries} failed attempts`);
      await removeFromSyncQueue(item.id);
    }
  }

  public async forceSync(): Promise<SyncResult> {
    return await this.syncAllData();
  }

  public async isOnline(): Promise<boolean> {
    try {
      const state = await NetInfo.fetch();
      return state.isConnected ?? false;
    } catch (error) {
      console.error('Network check error:', error);
      return false;
    }
  }

  public async getSyncStatus(): Promise<{
    isOnline: boolean;
    isSyncing: boolean;
    pendingItems: number;
    lastSync: string | null;
  }> {
    try {
      const isOnline = await this.isOnline();
      const pendingAttendance = await getOfflineAttendance();
      const pendingQueue = await getSyncQueue();
      const totalPending = pendingAttendance.length + pendingQueue.length;
      
      const lastSync = await AsyncStorage.getItem('lastSyncTime');

      return {
        isOnline,
        isSyncing: this.isSyncing,
        pendingItems: totalPending,
        lastSync
      };
    } catch (error) {
      console.error('Sync status error:', error);
      return {
        isOnline: false,
        isSyncing: this.isSyncing,
        pendingItems: 0,
        lastSync: null
      };
    }
  }

  public async setLastSyncTime(): Promise<void> {
    const now = new Date().toISOString();
    await AsyncStorage.setItem('lastSyncTime', now);
  }

  public stop(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
}

// Export singleton instance
export const syncService = new SyncService();

// Export functions for backward compatibility
export const syncOfflineData = (): Promise<SyncResult> => {
  return syncService.syncAllData();
};

export const forceSyncData = (): Promise<SyncResult> => {
  return syncService.forceSync();
};

export const getSyncStatus = () => {
  return syncService.getSyncStatus();
};

export const isOnlineSync = (): Promise<boolean> => {
  return syncService.isOnline();
};
