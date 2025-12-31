import { useState, useRef, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import * as faceapi from '@vladmandic/face-api'

interface FaceCaptureProps {
  onCapture: (imageData: string, descriptor?: Float32Array) => void
  onClose: () => void
  title?: string
}

type EnrollmentStep = 'CENTER' | 'LEFT' | 'RIGHT' | 'DONE'

// ML Model Configuration
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model'

export default function FaceCapture({ onCapture, onClose, title = "Face Enrollment" }: FaceCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const bestCaptureRef = useRef<{ image: string, descriptor: Float32Array } | null>(null) // To store the "Good Position" (frontal) image

  const [isStreaming, setIsStreaming] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isModelLoaded, setIsModelLoaded] = useState(false)
  const [faceDetected, setFaceDetected] = useState(false)
  const [step, setStep] = useState<EnrollmentStep>('CENTER')
  const [progress, setProgress] = useState(0)

  const [yaw, setYaw] = useState(0)

  // Use refs for detection logic to avoid stale closures
  const stepRef = useRef<EnrollmentStep>('CENTER')
  const progressRef = useRef(0)

  useEffect(() => { stepRef.current = step }, [step])
  useEffect(() => { progressRef.current = progress }, [progress])

  // Load ML Models
  useEffect(() => {
    const loadModels = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL) // Added for FaceID-like descriptor
        ])
        setIsModelLoaded(true)
        setIsLoading(false)
        console.log('Face-api models loaded')
      } catch (error) {
        console.error('Failed to load face-api models:', error)
        toast.error('Failed to load face detection models. Please check your internet connection.')
        setIsLoading(false)
      }
    }
    loadModels()
  }, [])

  const getStepInstruction = () => {
    switch (step) {
      case 'CENTER': return 'Center your face'
      case 'RIGHT': // Swapped logic based on user feedback (Mirror effect)
        if (yaw < -0.1) return 'Turn More Right'
        return 'Rotate Head Right'
      case 'LEFT':  // Swapped logic
        if (yaw > 0.1) return 'Turn More Left'
        return 'Rotate Head Left'
      case 'DONE': return 'Detection Complete'
      default: return ''
    }
  }

  const startCamera = async () => {
    if (streamRef.current) return
    setIsLoading(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        streamRef.current = stream
        videoRef.current.onloadedmetadata = () => {
          setIsStreaming(true)
          if (isModelLoaded) setIsLoading(false)
        }
      }
    } catch (error: any) {
      console.error('Camera Error:', error)
      toast.error(`Camera error: ${error.name === 'NotReadableError' ? 'Device in use' : error.message}`)
      setIsLoading(false)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
    setIsStreaming(false)
  }

  const captureFrame = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      // Ensure canvas matches video dimensions
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(video, 0, 0)
        return canvas.toDataURL('image/jpeg', 0.9)
      }
    }
    return null
  }, [])

  const processFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isModelLoaded || stepRef.current === 'DONE') return

    const video = videoRef.current
    if (video.paused || video.ended || video.readyState < 2) return

    // Optimized for mobile: Lower threshold and smaller input size for speed/reliability
    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 })
    // With Descriptor for "FaceID" style matching
    const detections = await faceapi.detectSingleFace(video, options).withFaceLandmarks().withFaceDescriptor()

    if (!detections) {
      setFaceDetected(false)
      return
    }

    setFaceDetected(true)
    const landmarks = detections.landmarks
    const descriptor = detections.descriptor
    const nose = landmarks.getNose()[0]
    const leftEye = landmarks.getLeftEye()[0]
    const rightEye = landmarks.getRightEye()[3]

    // Calculate Head Yaw (Rotation)
    const eyeMidpoint = (leftEye.x + rightEye.x) / 2
    const totalEyeDistance = rightEye.x - leftEye.x
    const relativeNosePosition = (nose.x - eyeMidpoint) / totalEyeDistance
    setYaw(relativeNosePosition)

    const currentStep = stepRef.current
    const currentProgress = progressRef.current

    // Ultra-lenient thresholds: 0.18 (further reduced from 0.25)
    if (currentStep === 'CENTER') {
      // CAPTURE STRATEGY: While in CENTER mode, continuously capture if perfectly centered
      if (Math.abs(relativeNosePosition) < 0.12) {
        const frame = captureFrame()
        if (frame) bestCaptureRef.current = { image: frame, descriptor: descriptor } // Save this "Good Position" frame

        const nextProgress = Math.min(33, currentProgress + 3)
        setProgress(nextProgress)
        if (nextProgress >= 33) setStep('RIGHT')
      }
    } else if (currentStep === 'RIGHT' && relativeNosePosition < -0.18) { // Swapped: Expect negative yaw for visual Right (mirrored)
      const nextProgress = Math.min(66, currentProgress + 3)
      setProgress(nextProgress)
      if (nextProgress >= 66) setStep('LEFT')
    } else if (currentStep === 'LEFT' && relativeNosePosition > 0.18) { // Swapped: Expect positive yaw for visual Left
      const nextProgress = Math.min(100, currentProgress + 3)
      setProgress(nextProgress)
      if (nextProgress >= 100) {
        setStep('DONE')
        // Final fallback capture if absolutely nothing was captured (rare)
        if (!bestCaptureRef.current) {
          const frame = captureFrame()
          if (frame) bestCaptureRef.current = { image: frame, descriptor: descriptor }
        }
      }
    }
  }, [isModelLoaded, captureFrame])

  useEffect(() => {
    startCamera()
    const interval = setInterval(processFrame, 150)
    return () => {
      stopCamera()
      clearInterval(interval)
    }
  }, [processFrame])

  useEffect(() => {
    if (step === 'DONE') {
      // Use the BEST capture (frontal), not the current frame (side)
      const finalCapture = bestCaptureRef.current
      if (finalCapture) {
        setTimeout(() => {
          onCapture(finalCapture.image, finalCapture.descriptor)
          onClose()
        }, 1500)
      } else {
        // Fallback safety (should not happen due to fallback in processFrame)
        onCapture('') // fallback or handle error
        onClose()
      }
    }
  }, [step, onCapture, onClose])

  const radius = 90
  const circ = 2 * Math.PI * radius
  const offset = circ - (progress / 100) * circ

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl overflow-y-auto max-h-[90vh]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 decoration-none outline-none">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex flex-col items-center">
          <div className="relative w-64 h-64 rounded-full overflow-hidden mb-6 border-8 border-gray-50 bg-gray-900 shadow-xl">
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover transition-opacity duration-300 ${!isStreaming ? 'opacity-0' : 'opacity-100'}`} />
            <canvas ref={canvasRef} className="hidden" />

            {/* Circular Progress Bar */}
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 200 200">
              <circle cx="100" cy="100" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="6" />
              <circle cx="100" cy="100" r={radius} fill="none" stroke={step === 'DONE' ? '#10B981' : '#3B82F6'} strokeWidth="8" strokeLinecap="round" strokeDasharray={circ} style={{ strokeDashoffset: offset, transition: 'stroke-dashoffset 0.2s linear' }} />
            </svg>

            {/* Status Feedback */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {!isStreaming && isLoading && <div className="text-white font-medium animate-pulse">Initializing...</div>}
              {step === 'DONE' && (
                <div className="bg-green-500 rounded-full p-6 animate-bounce shadow-2xl">
                  <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>
                </div>
              )}
            </div>
          </div>

          <div className="text-center w-full">
            <div className={`text-2xl font-black mb-1 tracking-tight ${step === 'DONE' ? 'text-green-600' : 'text-blue-600'}`}>{getStepInstruction()}</div>
            <div className="text-5xl font-black text-gray-900 leading-none">{Math.round(progress)}%</div>
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-2">Enrollment Progress</div>

            {/* Calibration Indicator */}
            {isStreaming && step !== 'DONE' && (
              <div className="mt-2 text-[10px] text-gray-400 font-mono">
                Calibration: {yaw.toFixed(2)} / {step === 'RIGHT' ? '-0.18' : step === 'LEFT' ? '0.18' : '±0.12'}
              </div>
            )}
          </div>

          {isStreaming && step !== 'DONE' && (
            <div className="flex flex-col items-center gap-3 w-full mt-6">
              <div className={`px-6 py-2 rounded-full text-xs font-bold transition-all shadow-sm ${faceDetected ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600 animate-pulse'}`}>
                {faceDetected ? '✓ Face Position Verified' : '! Adjust Face Position'}
              </div>

              {/* Manual Enrollment removed as per request */}
            </div>
          )}

          <div className="mt-8 text-sm font-medium text-gray-400">
            {step === 'CENTER' && 'Please keep your face centered'}
            {step === 'RIGHT' && 'Now slowly rotate to the right'}
            {step === 'LEFT' && 'Final step: rotate to the left'}
          </div>


          {!isStreaming && !isLoading && (
            <div className="mt-6">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm underline underline-offset-4"
              >
                Or upload a photo instead
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = (ev) => {
                    onCapture(ev.target?.result as string)
                    onClose()
                  }
                  reader.readAsDataURL(file)
                }
              }} className="hidden" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
