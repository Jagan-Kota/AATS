'use client'

import { useState, useRef, useEffect } from 'react'

export default function SimpleCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string>('')
  const [status, setStatus] = useState<string>('')

  const startCamera = async () => {
    try {
      setStatus('Requesting camera access...')
      
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera not supported in this browser')
      }
      
      setStatus('Getting user media...')
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      })
      
      setStatus('Camera access granted')
      setStream(mediaStream)
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        setStatus('Video stream attached')
      }
    } catch (err: any) {
      console.error('Camera error:', err)
      let errorMessage = 'Unknown error'
      
      if (err.name === 'NotAllowedError') {
        errorMessage = 'Camera permission denied. Please allow camera access.'
      } else if (err.name === 'NotFoundError') {
        errorMessage = 'No camera found on this device.'
      } else if (err.name === 'NotReadableError') {
        errorMessage = 'Camera is already in use by another application.'
      } else {
        errorMessage = err.message
      }
      
      setError(errorMessage)
      setStatus('Error: ' + errorMessage)
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
      setStatus('Camera stopped')
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current) return
    
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0)
      const imageData = canvas.toDataURL('image/jpeg')
      console.log('Photo captured, data length:', imageData.length)
      setStatus('Photo captured! Check console for data.')
      
      // Create download link for testing
      const link = document.createElement('a')
      link.download = 'test-photo.jpg'
      link.href = imageData
      link.click()
    }
  }

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stream])

  return (
    <div className="p-6 bg-white rounded-lg shadow max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Simple Camera Test</h2>
      
      <div className="space-y-4">
        <div className="flex space-x-4">
          <button
            onClick={startCamera}
            disabled={!!stream}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Start Camera
          </button>
          <button
            onClick={stopCamera}
            disabled={!stream}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
          >
            Stop Camera
          </button>
          <button
            onClick={capturePhoto}
            disabled={!stream}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
          >
            Capture Photo
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            <strong>Error:</strong> {error}
          </div>
        )}

        <div className="bg-gray-100 p-3 rounded">
          <strong>Status:</strong> {status || 'Ready'}
        </div>

        <div className="bg-black rounded-lg overflow-hidden" style={{ minHeight: '400px' }}>
          {stream ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-96 text-white">
              <div className="text-center">
                <p>Camera not started</p>
                <p className="text-sm text-gray-400 mt-2">Click "Start Camera" to begin</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
