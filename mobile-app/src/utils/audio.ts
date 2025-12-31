import Sound from 'react-native-sound';

// Enable playback in silence mode
Sound.setCategory('Playback');

let notificationSound: Sound | null = null;

export const initializeAudio = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    // Load notification sound
    notificationSound = new Sound('notification.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.warn('Failed to load notification sound:', error);
        // Fallback to system sound
        notificationSound = null;
      }
      resolve();
    });
  });
};

export const playNotificationSound = async (): Promise<void> => {
  try {
    if (notificationSound) {
      notificationSound.play((success) => {
        if (!success) {
          console.warn('Notification sound playback failed');
        }
      });
    } else {
      // Fallback: use system vibration
      // Vibration.vibrate([0, 500, 200, 500]); // Pattern: wait, vibrate, wait, vibrate
    }
  } catch (error) {
    console.error('Error playing notification sound:', error);
  }
};

export const playSuccessSound = async (): Promise<void> => {
  try {
    // You could have different sounds for different actions
    await playNotificationSound();
  } catch (error) {
    console.error('Error playing success sound:', error);
  }
};

export const playErrorSound = async (): Promise<void> => {
  try {
    // You could have a different error sound
    // For now, use a short vibration pattern
    // Vibration.vibrate(200);
  } catch (error) {
    console.error('Error playing error sound:', error);
  }
};

export const cleanupAudio = (): void => {
  if (notificationSound) {
    notificationSound.release();
    notificationSound = null;
  }
};
