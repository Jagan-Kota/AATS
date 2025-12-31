'use client'

import React, { useState, useEffect, useRef } from 'react'
import * as faceapi from '@vladmandic/face-api'
import axios from 'axios'
import { Employee } from '@/types/employee'
import { UserCircle, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'

// Helper to load image from base64/url
const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
    })
}

export default function AttendanceCamera() {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [initializing, setInitializing] = useState(true)
    const [employees, setEmployees] = useState<Employee[]>([])
    const [faceMatcher, setFaceMatcher] = useState<faceapi.FaceMatcher | null>(null)
    const [detectedName, setDetectedName] = useState<string>('')
    const [isRegistered, setIsRegistered] = useState<boolean>(false)

    // TTS State to prevent spamming
    const lastSpokenRef = useRef<number>(0)
    const lastSpokenNameRef = useRef<string>('')

    // 1. Load Models & Data
    useEffect(() => {
        const loadResources = async () => {
            try {
                setInitializing(true)

                // Load models
                const modelPath = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model'
                await Promise.all([
                    faceapi.nets.ssdMobilenetv1.loadFromUri(modelPath),
                    faceapi.nets.faceLandmark68Net.loadFromUri(modelPath),
                    faceapi.nets.faceRecognitionNet.loadFromUri(modelPath),
                ])

                // Fetch employees
                const token = localStorage.getItem('token')
                const { data } = await axios.get('/api/employees', {
                    headers: { Authorization: `Bearer ${token}` }
                })
                const empList: Employee[] = data.data.employees
                setEmployees(empList)

                // Generate Matcher
                const labeledDescriptors: faceapi.LabeledFaceDescriptors[] = []

                for (const emp of empList) {
                    if (emp.faceImage) {
                        try {
                            const img = await loadImage(emp.faceImage)
                            const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor()

                            if (detection) {
                                labeledDescriptors.push(
                                    new faceapi.LabeledFaceDescriptors(emp.fullName, [detection.descriptor])
                                )
                            }
                        } catch (err) {
                            console.warn(`Failed to process face for ${emp.fullName}`, err)
                        }
                    }
                }

                if (labeledDescriptors.length > 0) {
                    // Adjusted threshold to 0.55 to balance accuracy and usability
                    setFaceMatcher(new faceapi.FaceMatcher(labeledDescriptors, 0.55))
                }

                startVideo()
                setInitializing(false)
            } catch (error) {
                console.error('Initialization error:', error)
                setInitializing(false)
            }
        }

        loadResources()

        return () => {
            stopVideo()
            speechSynthesis.cancel()
        }
    }, [])

    const startVideo = () => {
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(stream => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                }
            })
            .catch(err => console.error("Camera error:", err))
    }

    const stopVideo = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream
            stream.getTracks().forEach(track => track.stop())
        }
    }

    const speak = (text: string) => {
        const now = Date.now()
        // Speak if > 3 seconds since last speech OR different name
        if (now - lastSpokenRef.current > 3000 || text !== lastSpokenNameRef.current) {
            speechSynthesis.cancel() // Stop current
            const utterance = new SpeechSynthesisUtterance(text)
            speechSynthesis.speak(utterance)
            lastSpokenRef.current = now
            lastSpokenNameRef.current = text
        }
    }

    // 2. Detection Loop
    const handleVideoPlay = () => {
        setInterval(async () => {
            if (!videoRef.current || !canvasRef.current || !faceMatcher || videoRef.current.paused || videoRef.current.ended) return

            const displaySize = {
                width: videoRef.current.videoWidth,
                height: videoRef.current.videoHeight
            }

            faceapi.matchDimensions(canvasRef.current, displaySize)

            const detections = await faceapi.detectAllFaces(videoRef.current)
                .withFaceLandmarks()
                .withFaceDescriptors()

            const resizedDetections = faceapi.resizeResults(detections, displaySize)

            const ctx = canvasRef.current?.getContext('2d')
            if (ctx && canvasRef.current) {
                ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)

                resizedDetections.forEach(detection => {
                    const match = faceMatcher.findBestMatch(detection.descriptor)
                    const box = detection.detection.box

                    let label = 'Not Registered'
                    let color = '#ef4444' // red

                    if (match.label !== 'unknown') {
                        label = match.label
                        color = '#22c55e' // green
                        speak(label)
                        setDetectedName(label)
                        setIsRegistered(true)
                    } else {
                        label = 'Not Registered'
                        speak('Not Registered')
                        setDetectedName('Not Registered')
                        setIsRegistered(false)
                    }

                    const drawBox = new faceapi.draw.DrawBox(box, { label, boxColor: color })
                    drawBox.draw(canvasRef.current!)
                })

                if (resizedDetections.length === 0) {
                    setDetectedName('')
                }
            }
        }, 100) // Run every 100ms
    }

    return (
        <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-lg min-h-[300px]">
            <h2 className="text-xl font-bold text-gray-800 mb-8 flex items-center gap-2">
                <UserCircle className="w-6 h-6 text-blue-600" />
                Smart Attendance
            </h2>

            {initializing ? (
                <div className="flex flex-col items-center space-y-4">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                    <p className="text-gray-500 text-sm">Loading AI...</p>
                </div>
            ) : (
                <div className="flex items-center gap-10">
                    {/* Rotating Border Camera Frame */}
                    {/* Camera Section */}
                    <div className="relative flex items-center justify-center w-52 h-52">

                        {/* 1. Orbit Track (Static line) */}
                        <div className={`absolute inset-0 rounded-full border-2 ${detectedName
                            ? isRegistered ? 'border-green-500' : 'border-red-500' // Solid color on detection
                            : 'border-blue-100' // Light line when scanning
                            }`}></div>

                        {/* 2. The "Earth" (Orbiting Dot) - Only shows when scanning */}
                        {!detectedName && (
                            <div className="absolute inset-0 animate-[spin_4s_linear_infinite]">
                                {/* The 'Earth' dot positioned on the ring */}
                                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-[50%] w-5 h-5 bg-blue-600 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.6)]"></div>
                            </div>
                        )}

                        {/* 3. Camera Circle */}
                        <div className="relative w-40 h-40 rounded-full border-4 border-white shadow-xl overflow-hidden flex-shrink-0 bg-gray-100 z-10">
                            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-auto h-full min-w-full flex justify-center">
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    muted
                                    onPlay={handleVideoPlay}
                                    className="h-full w-auto max-w-none"
                                    style={{ transform: 'scaleX(-1)' }}
                                />
                                <canvas
                                    ref={canvasRef}
                                    className="absolute top-0 left-0 w-full h-full"
                                    style={{ transform: 'scaleX(-1)' }}
                                />

                                {/* 4. OVERLAY ICONS (Tick/Cross on face) */}
                                {detectedName && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20 animate-in fade-in zoom-in duration-300">
                                        {isRegistered ? (
                                            <CheckCircle className="w-16 h-16 text-green-500 drop-shadow-md bg-white/20 rounded-full" />
                                        ) : (
                                            <XCircle className="w-16 h-16 text-red-500 drop-shadow-md bg-white/20 rounded-full" />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Side Status - Icons & Text Only (No Scanning Text) */}
                    {/* Side Status Text Only (No Icons Here anymore) */}
                    <div className="flex flex-col justify-center min-w-[180px]">
                        {detectedName && (
                            <div className="flex flex-col gap-2 animate-in fade-in slide-in-from-left-4 duration-500">
                                {isRegistered ? (
                                    <div>
                                        <h3 className="text-3xl font-bold text-gray-800">{detectedName}</h3>
                                        <p className="text-green-600 font-bold text-lg flex items-center gap-2 mt-1">
                                            Employee ID
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <h3 className="text-2xl font-bold text-red-600">Not Registered</h3>
                                        <p className="text-red-400 font-medium">Access Denied</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {!detectedName && (
                            <div className="text-gray-400">
                                <h3 className="text-xl font-semibold">Scanning...</h3>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
