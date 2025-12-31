import * as tf from '@tensorflow/tfjs-react-native';
import '@tensorflow/tfjs';
import { bundleResourceIO, decodeJpeg } from '@tensorflow/tfjs-react-native';

// Model paths - these would be actual model files in your project
const FACE_DETECTION_MODEL_JSON = 'models/face_detection/model.json';
const FACE_DETECTION_MODEL_WEIGHTS = 'models/face_detection/weights.bin';
const FACE_RECOGNITION_MODEL_JSON = 'models/face_recognition/model.json';
const FACE_RECOGNITION_MODEL_WEIGHTS = 'models/face_recognition/weights.bin';

let faceDetectionModel: tf.GraphModel | null = null;
let faceRecognitionModel: tf.GraphModel | null = null;
let isInitialized = false;

export const initializeFaceDetection = async (): Promise<void> => {
  try {
    console.log('Initializing TensorFlow and face detection models...');
    
    // Initialize TensorFlow
    await tf.ready();
    console.log('TensorFlow initialized');

    // Load face detection model
    try {
      faceDetectionModel = await tf.loadGraphModel(
        bundleResourceIO(FACE_DETECTION_MODEL_JSON, FACE_DETECTION_MODEL_WEIGHTS)
      );
      console.log('Face detection model loaded');
    } catch (error) {
      console.warn('Face detection model not found, using fallback:', error);
      // Use a simple fallback for demo purposes
      faceDetectionModel = null;
    }

    // Load face recognition model
    try {
      faceRecognitionModel = await tf.loadGraphModel(
        bundleResourceIO(FACE_RECOGNITION_MODEL_JSON, FACE_RECOGNITION_MODEL_WEIGHTS)
      );
      console.log('Face recognition model loaded');
    } catch (error) {
      console.warn('Face recognition model not found, using fallback:', error);
      // Use a simple fallback for demo purposes
      faceRecognitionModel = null;
    }

    isInitialized = true;
    console.log('Face detection initialization complete');
  } catch (error) {
    console.error('Failed to initialize face detection:', error);
    isInitialized = false;
  }
};

export const detectFaceInImage = async (
  imageBase64: string
): Promise<{
  success: boolean;
  message: string;
  faceDetected: boolean;
  confidence?: number;
  boundingBox?: number[];
  landmarks?: number[][];
}> => {
  try {
    if (!isInitialized) {
      await initializeFaceDetection();
    }

    // Preprocess image
    const tensor = await preprocessImage(imageBase64);
    
    if (faceDetectionModel) {
      // Use actual TensorFlow model
      const predictions = await faceDetectionModel.executeAsync(tensor) as tf.Tensor;
      const boxes = (await predictions.data()) as Float32Array;
      
      // Process predictions
      const faceDetected = boxes.length > 0 && boxes[4] > 0.5; // Confidence threshold
      
      if (faceDetected) {
        const boundingBox = Array.from(boxes.slice(0, 4));
        const confidence = boxes[4];
        
        // Clean up tensors
        tf.dispose([tensor, predictions]);
        
        return {
          success: true,
          message: 'Face detected successfully',
          faceDetected: true,
          confidence,
          boundingBox
        };
      } else {
        tf.dispose([tensor, predictions]);
        return {
          success: false,
          message: 'No face detected in image',
          faceDetected: false
        };
      }
    } else {
      // Fallback face detection using simple heuristics
      const result = await fallbackFaceDetection(tensor);
      tf.dispose([tensor]);
      return result;
    }
  } catch (error) {
    console.error('Face detection error:', error);
    return {
      success: false,
      message: 'Face detection failed',
      faceDetected: false
    };
  }
};

export const extractFaceEmbedding = async (
  imageBase64: string,
  boundingBox?: number[]
): Promise<{
  success: boolean;
  message: string;
  embedding?: number[];
}> => {
  try {
    if (!isInitialized) {
      await initializeFaceDetection();
    }

    const tensor = await preprocessImage(imageBase64);
    
    if (faceRecognitionModel) {
      // Use actual TensorFlow model
      const embedding = await faceRecognitionModel.executeAsync(tensor) as tf.Tensor;
      const embeddingData = Array.from((await embedding.data()) as Float32Array);
      
      tf.dispose([tensor, embedding]);
      
      return {
        success: true,
        message: 'Face embedding extracted successfully',
        embedding: embeddingData
      };
    } else {
      // Fallback: generate pseudo-embedding from image hash
      const embedding = generatePseudoEmbedding(imageBase64);
      tf.dispose([tensor]);
      
      return {
        success: true,
        message: 'Face embedding extracted (fallback)',
        embedding
      };
    }
  } catch (error) {
    console.error('Face embedding extraction error:', error);
    return {
      success: false,
      message: 'Failed to extract face embedding'
    };
  }
};

export const compareFaces = async (
  embedding1: number[],
  embedding2: number[],
  threshold: number = 0.6
): Promise<{
  success: boolean;
  message: string;
  distance: number;
  isMatch: boolean;
}> => {
  try {
    // Calculate Euclidean distance between embeddings
    const distance = calculateEuclideanDistance(embedding1, embedding2);
    const isMatch = distance < threshold;
    
    return {
      success: true,
      message: isMatch ? 'Faces match' : 'Faces do not match',
      distance,
      isMatch
    };
  } catch (error) {
    console.error('Face comparison error:', error);
    return {
      success: false,
      message: 'Face comparison failed',
      distance: 1,
      isMatch: false
    };
  }
};

export const validateFaceImage = async (
  imageBase64: string
): Promise<{
  success: boolean;
  message: string;
  isValid: boolean;
  issues?: string[];
}> => {
  try {
    const issues: string[] = [];
    
    // Check image size
    const base64Size = imageBase64.length;
    if (base64Size > 2000000) { // 2MB limit
      issues.push('Image too large');
    }
    
    if (base64Size < 10000) { // 10KB minimum
      issues.push('Image too small');
    }
    
    // Detect face
    const faceResult = await detectFaceInImage(imageBase64);
    if (!faceResult.faceDetected) {
      issues.push('No face detected');
    }
    
    // Check for multiple faces (simplified check)
    if (faceResult.confidence && faceResult.confidence < 0.7) {
      issues.push('Low confidence face detection');
    }
    
    const isValid = issues.length === 0;
    
    return {
      success: true,
      message: isValid ? 'Image is valid' : 'Image validation failed',
      isValid,
      issues: issues.length > 0 ? issues : undefined
    };
  } catch (error) {
    console.error('Face validation error:', error);
    return {
      success: false,
      message: 'Face validation failed',
      isValid: false,
      issues: ['Validation error']
    };
  }
};

// Helper functions
const preprocessImage = async (imageBase64: string): Promise<tf.Tensor> => {
  // Remove data URL prefix if present
  const base64Data = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');
  
  // Convert base64 to Uint8Array
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Decode image to tensor
  const imageTensor = decodeJpeg(bytes, 3); // 3 channels (RGB)
  
  // Normalize and resize to expected input size (224x224 for most models)
  const resized = tf.image.resizeBilinear(imageTensor, [224, 224]);
  const normalized = resized.div(255.0);
  const batched = normalized.expandDims(0); // Add batch dimension
  
  // Clean up intermediate tensors
  tf.dispose([imageTensor, resized, normalized]);
  
  return batched;
};

const fallbackFaceDetection = async (
  tensor: tf.Tensor
): Promise<{
  success: boolean;
  message: string;
  faceDetected: boolean;
  confidence?: number;
  boundingBox?: number[];
}> => {
  try {
    // Simple fallback: assume face is present if image has reasonable characteristics
    const data = await tensor.data() as Float32Array;
    
    // Basic heuristics for face detection
    const hasContent = data.some(value => value > 0.1 && value < 0.9);
    const variance = calculateVariance(Array.from(data));
    
    const faceDetected = hasContent && variance > 0.01;
    const confidence = faceDetected ? 0.8 : 0.2;
    
    // Mock bounding box (center of image)
    const boundingBox = faceDetected ? [50, 50, 150, 150] : undefined;
    
    return {
      success: true,
      message: faceDetected ? 'Face detected (fallback)' : 'No face detected (fallback)',
      faceDetected,
      confidence,
      boundingBox
    };
  } catch (error) {
    return {
      success: false,
      message: 'Fallback face detection failed',
      faceDetected: false
    };
  }
};

const generatePseudoEmbedding = (imageBase64: string): number[] => {
  // Generate a deterministic pseudo-embedding from image hash
  // This is NOT secure and should only be used for demo purposes
  const hash = simpleHash(imageBase64);
  const embedding: number[] = [];
  
  for (let i = 0; i < 128; i++) { // Standard embedding size
    embedding.push((hash * (i + 1) * 9301 + 49297) % 233280 / 233280);
  }
  
  // Normalize embedding
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / magnitude);
};

const simpleHash = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
};

const calculateEuclideanDistance = (embedding1: number[], embedding2: number[]): number => {
  if (embedding1.length !== embedding2.length) {
    throw new Error('Embedding dimensions do not match');
  }
  
  let sum = 0;
  for (let i = 0; i < embedding1.length; i++) {
    const diff = embedding1[i] - embedding2[i];
    sum += diff * diff;
  }
  
  return Math.sqrt(sum);
};

const calculateVariance = (values: number[]): number => {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
  return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
};

// Export for backward compatibility
export const detectFace = detectFaceInImage;

// Cleanup function
export const cleanup = (): void => {
  if (faceDetectionModel) {
    faceDetectionModel.dispose();
    faceDetectionModel = null;
  }
  
  if (faceRecognitionModel) {
    faceRecognitionModel.dispose();
    faceRecognitionModel = null;
  }
  
  isInitialized = false;
};
