// Fallback face detection utility for demo purposes
const crypto = require('crypto');

// Mock face detection for development
exports.detectFace = async (imageData) => {
  try {
    // Simulate face detection with random confidence
    const confidence = Math.random() > 0.2 ? Math.random() * 0.3 + 0.7 : 0;
    
    return {
      success: confidence > 0.5,
      message: confidence > 0.5 ? 'Face detected successfully' : 'No face detected',
      faceDetected: confidence > 0.5,
      confidence: confidence,
      boundingBox: confidence > 0.5 ? [50, 50, 150, 150] : null
    };
  } catch (error) {
    console.error('Face detection error:', error);
    return {
      success: false,
      message: 'Face detection failed',
      faceDetected: false
    };
  }
};

// Mock face comparison for development
exports.compareFaces = async (faceData1, faceData2, threshold = 0.6) => {
  try {
    // Generate pseudo-embeddings from image data
    const embedding1 = generatePseudoEmbedding(faceData1);
    const embedding2 = generatePseudoEmbedding(faceData2);
    
    // Calculate distance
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

// Helper function to generate pseudo-embedding
function generatePseudoEmbedding(imageData) {
  const hash = crypto.createHash('md5').update(imageData).digest('hex');
  const embedding = [];
  
  for (let i = 0; i < 128; i++) {
    embedding.push((parseInt(hash.substr(i * 2, 2), 16) / 255) * 2 - 1);
  }
  
  // Normalize embedding
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / magnitude);
}

// Calculate Euclidean distance between embeddings
function calculateEuclideanDistance(embedding1, embedding2) {
  if (embedding1.length !== embedding2.length) {
    throw new Error('Embedding dimensions do not match');
  }
  
  let sum = 0;
  for (let i = 0; i < embedding1.length; i++) {
    const diff = embedding1[i] - embedding2[i];
    sum += diff * diff;
  }
  
  return Math.sqrt(sum);
}
