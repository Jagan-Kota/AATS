import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Vibration,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import Sound from 'react-native-sound';
import { StackNavigationProp } from '@react-navigation/stack';

import { 
  markAttendance, 
  detectFace, 
  storeOfflineAttendance,
  isOnline
} from '../services/api';
import { playNotificationSound } from '../utils/audio';

type TabParamList = {
  Camera: undefined;
  Calendar: undefined;
  MyAttendance: undefined;
};

type CameraScreenNavigationProp = StackNavigationProp<TabParamList, 'Camera'>;

interface Props {
  navigation: CameraScreenNavigationProp;
}

const CameraScreen: React.FC<Props> = ({ navigation }) => {
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const cameraRef = useRef<RNCamera>(null);

  useEffect(() => {
    // Enable vibration
    Vibration.vibrate(0);
  }, []);

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'App needs camera permission to take photos for attendance',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn('Camera permission error:', err);
        return false;
      }
    }
    return true;
  };

  const handleCameraReady = () => {
    setIsCameraReady(true);
  };

  const onFaceDetected = (faces: any) => {
    if (faces.length > 0) {
      setFaceDetected(true);
    } else {
      setFaceDetected(false);
    }
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || !isCameraReady || isProcessing) {
      return;
    }

    setIsProcessing(true);

    try {
      const options = {
        quality: 0.8,
        base64: true,
        skipProcessing: false,
      };

      const data = await cameraRef.current.takePictureAsync(options);
      
      if (data.base64) {
        await processFaceImage(data.base64);
      }
    } catch (error) {
      console.error('Camera capture error:', error);
      Alert.alert('Error', 'Failed to capture photo');
    } finally {
      setIsProcessing(false);
    }
  };

  const processFaceImage = async (imageBase64: string) => {
    try {
      // Show processing indicator
      setIsProcessing(true);

      // Detect face in the captured image
      const faceDetectionResult = await detectFace(imageBase64);
      
      if (!faceDetectionResult.success) {
        Alert.alert('Face Detection Failed', faceDetectionResult.message);
        return;
      }

      // Vibrate and play sound for successful face detection
      Vibration.vibrate(500);
      await playNotificationSound();

      // Show green tick feedback
      setFaceDetected(true);
      
      // Mark attendance
      const online = await isOnline();
      
      if (online) {
        const attendanceResult = await markAttendance(imageBase64, {
          timestamp: new Date().toISOString(),
          location: await getCurrentLocation(),
        });

        if (attendanceResult.success) {
          setAttendanceMarked(true);
          Alert.alert(
            'Success',
            'Attendance marked successfully!',
            [{ text: 'OK', onPress: () => setAttendanceMarked(false) }]
          );
        } else {
          Alert.alert('Error', attendanceResult.message);
        }
      } else {
        // Store offline
        await storeOfflineAttendance({
          imageBase64,
          timestamp: new Date().toISOString(),
          location: await getCurrentLocation(),
          type: 'check-in', // or check-out based on logic
        });

        setAttendanceMarked(true);
        Alert.alert(
          'Offline Mode',
          'Attendance will be synced when you\'re online',
          [{ text: 'OK', onPress: () => setAttendanceMarked(false) }]
        );
      }
    } catch (error) {
      console.error('Face processing error:', error);
      Alert.alert('Error', 'Failed to process face');
    } finally {
      setIsProcessing(false);
      setTimeout(() => setFaceDetected(false), 2000);
    }
  };

  const getCurrentLocation = async (): Promise<string> => {
    try {
      // You would implement actual location fetching here
      // For now, return a placeholder
      return 'Office Location';
    } catch (error) {
      console.error('Location error:', error);
      return 'Unknown Location';
    }
  };

  const renderCameraView = () => {
    return (
      <View style={styles.cameraContainer}>
        <RNCamera
          ref={cameraRef}
          style={styles.camera}
          type={RNCamera.Constants.Type.front}
          flashMode={RNCamera.Constants.FlashMode.off}
          androidCameraPermissionOptions={{
            title: 'Permission to use camera',
            message: 'We need your permission to use your camera',
            buttonPositive: 'Ok',
            buttonNegative: 'Cancel',
          }}
          onCameraReady={handleCameraReady}
          onFacesDetected={onFaceDetected}
          faceDetectionMode={RNCamera.Constants.FaceDetection.Mode.fast}
          faceDetectionLandmarks={RNCamera.Constants.FaceDetection.Landmarks.all}
          captureAudio={false}
        >
          <View style={styles.overlay}>
            {/* Face detection guide */}
            <View style={styles.faceGuide}>
              <View style={[
                styles.faceFrame,
                faceDetected && styles.faceFrameDetected
              ]} />
            </View>

            {/* Status indicators */}
            <View style={styles.statusContainer}>
              {faceDetected && (
                <View style={styles.faceDetectedIndicator}>
                  <Text style={styles.faceDetectedText}>✓ Face Detected</Text>
                </View>
              )}
              
              {attendanceMarked && (
                <View style={styles.successIndicator}>
                  <Text style={styles.successText}>✓ Attendance Marked</Text>
                </View>
              )}
            </View>

            {/* Capture button */}
            <View style={styles.captureContainer}>
              <TouchableOpacity
                style={[
                  styles.captureButton,
                  isProcessing && styles.captureButtonDisabled
                ]}
                onPress={capturePhoto}
                disabled={isProcessing || !isCameraReady}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#fff" size="large" />
                ) : (
                  <View style={styles.captureButtonInner} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </RNCamera>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderCameraView()}
      
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          Position your face within the frame
        </Text>
        <Text style={styles.subInfoText}>
          {isProcessing ? 'Processing...' : 'Tap to capture'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faceGuide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceFrame: {
    width: 200,
    height: 200,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 100,
    position: 'relative',
  },
  faceFrameDetected: {
    borderColor: '#00ff00',
    borderWidth: 3,
  },
  statusContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  faceDetectedIndicator: {
    backgroundColor: 'rgba(0, 255, 0, 0.8)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  faceDetectedText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  successIndicator: {
    backgroundColor: 'rgba(0, 150, 0, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  successText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  captureContainer: {
    marginBottom: 50,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ff3b30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  captureButtonDisabled: {
    backgroundColor: '#ccc',
    borderColor: '#999',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
  infoContainer: {
    position: 'absolute',
    bottom: 150,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  infoText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 5,
  },
  subInfoText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default CameraScreen;
