import { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import AgoraRTC from "agora-rtc-sdk-ng"
import axios from "axios"
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MessageSquare,
  X,
  Volume2,
  VolumeX,
  ArrowLeft,
} from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { API_BASE_URL, WS_BASE_URL } from "../config"

const APP_ID = "05895611c83b4515b2b8dc0dfe05f3b5"

AgoraRTC.setLogLevel(3)

export default function Room() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [roomName, setRoomName] = useState("")
  const [micOn, setMicOn] = useState(true)
  const [cameraOn, setCameraOn] = useState(true)
  const [speakerOn, setSpeakerOn] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const clientRef = useRef(null)
  const localTracksRef = useRef([])
  const localUidRef = useRef(null)
  const remoteAudioTracksRef = useRef({})
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState("")
  const socketRef = useRef(null)
  const [socketReady, setSocketReady] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const messagesEndRef = useRef(null)
  const [userNames, setUserNames] = useState({})
  const userMappingSocketRef = useRef(null)
  const isInitializedRef = useRef(false)
  const speakerOnRef = useRef(speakerOn)

  // Keep speakerOnRef in sync
  useEffect(() => {
    speakerOnRef.current = speakerOn
  }, [speakerOn])

  useEffect(() => {
    if (!user) {
      navigate("/login")
      return
    }
  }, [user, navigate])

  useEffect(() => {
    const room = searchParams.get("room")
    if (!room) {
      navigate("/lobby")
      return
    }
    setRoomName(room)
    sessionStorage.setItem("room", room)
  }, [searchParams, navigate])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const toggleMic = async () => {
    const track = localTracksRef.current[0]
    if (!track) return

    try {
      await track.setEnabled(!micOn)
      setMicOn(!micOn)
    } catch (err) {
      console.error("Mic toggle error:", err)
    }
  }

  const toggleSpeaker = () => {
    const newSpeakerState = !speakerOn
    setSpeakerOn(newSpeakerState)
    Object.values(remoteAudioTracksRef.current).forEach(audioTrack => {
      if (audioTrack) {
        audioTrack.setVolume(newSpeakerState ? 100 : 0)
      }
    })
  }

  const toggleCamera = async () => {
    const client = clientRef.current
    const camTrack = localTracksRef.current[1]
    const uid = localUidRef.current
    if (!client || !uid) return

    try {
      if (cameraOn && camTrack) {
        await client.unpublish(camTrack)
        camTrack.stop()
        camTrack.close()
        localTracksRef.current[1] = null
        setCameraOn(false)
      } else {
        if (localTracksRef.current[1]) {
          try {
            localTracksRef.current[1].stop()
            localTracksRef.current[1].close()
          } catch (e) {
            console.warn("Cleanup warning:", e)
          }
          localTracksRef.current[1] = null
        }

        const newCamTrack = await AgoraRTC.createCameraVideoTrack({
          encoderConfig: "360p_7",
          optimizationMode: "motion"
        })
        localTracksRef.current[1] = newCamTrack

        let container = document.getElementById(`user-${uid}`)
        if (!container) {
          container = document.createElement("div")
          container.id = `user-${uid}`
          container.className = "relative bg-black rounded-xl overflow-hidden shadow-lg aspect-video border-2 border-white/20"
          container.innerHTML = `
            <div class="absolute bottom-2 left-2 bg-black/80 border border-white/30 px-3 py-1 text-sm rounded-lg z-10 backdrop-blur-sm">
              ${user?.username || "You"}
            </div>
          `
          document.getElementById("video-grid")?.appendChild(container)
        }

        newCamTrack.play(container)
        await client.publish(newCamTrack)
        setCameraOn(true)
      }
    } catch (err) {
      console.error("Camera toggle error:", err)
      let errorMsg = "Failed to toggle camera"
      if (err.name === "NotAllowedError") {
        errorMsg = "Camera permission denied."
      } else if (err.name === "NotFoundError") {
        errorMsg = "No camera found."
      } else if (err.name === "NotReadableError") {
        errorMsg = "Camera is in use by another app."
      }
      alert(errorMsg)
      if (localTracksRef.current[1]) {
        try {
          localTracksRef.current[1].stop()
          localTracksRef.current[1].close()
        } catch (e) {}
        localTracksRef.current[1] = null
      }
      setCameraOn(false)
    }
  }

  const leaveRoom = async () => {
    try {
      // Send leave message first
      if (userMappingSocketRef.current && userMappingSocketRef.current.readyState === WebSocket.OPEN) {
        userMappingSocketRef.current.send(JSON.stringify({
          type: "user_left",
          username: user?.username,
          uid: localUidRef.current,
        }))
      }

      // Stop tracks
      localTracksRef.current.forEach((t) => {
        if (t) {
          t.stop()
          t.close()
        }
      })
      
      // Leave Agora
      if (clientRef.current) {
        await clientRef.current.leave()
      }
      
      // Close sockets
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close()
      }
      if (userMappingSocketRef.current && userMappingSocketRef.current.readyState === WebSocket.OPEN) {
        userMappingSocketRef.current.close()
      }
    } catch (err) {
      console.error("Leave room error:", err)
    }
    
    sessionStorage.removeItem("room")
    sessionStorage.removeItem("agora_uid")
    navigate("/lobby", { replace: true })
  }

  // Generate or retrieve UID - this runs ONCE
  useEffect(() => {
    if (!roomName || !user) return

    // Try to get existing UID from session storage first
    let uid = parseInt(sessionStorage.getItem("agora_uid"))
    
    // If no UID exists or it's invalid, generate new one
    if (!uid || isNaN(uid)) {
      uid = Math.floor(Math.random() * 100000)
      sessionStorage.setItem("agora_uid", uid.toString())
    }
    
    localUidRef.current = uid
    console.log("Using UID:", uid)

    // Add own username immediately
    setUserNames((prev) => ({
      ...prev,
      [uid]: user.username
    }))
  }, [roomName, user])

  // User mapping WebSocket - runs after UID is set
  useEffect(() => {
    if (!roomName || !user || !localUidRef.current) return

    const uid = localUidRef.current
    const socket = new WebSocket(`${WS_BASE_URL}/ws/user-mapping/${roomName}/`)
    userMappingSocketRef.current = socket

    socket.onopen = () => {
      console.log("User mapping WebSocket opened")
      socket.send(JSON.stringify({
        type: "user_joined",
        username: user.username,
        uid: uid,
      }))
    }

    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        console.log("Received user mapping message:", data)
        
        if (data.type === "user_joined") {
          console.log(`User ${data.username} joined with UID ${data.uid}`)
          setUserNames((prev) => ({
            ...prev,
            [data.uid]: data.username,
          }))
        }
        
        if (data.type === "user_left") {
          console.log(`User with UID ${data.uid} left`)
          setUserNames((prev) => {
            const updated = { ...prev }
            delete updated[data.uid]
            return updated
          })
        }

        // Handle existing users when joining
        if (data.type === "existing_users" && data.users) {
          console.log("Received existing users:", data.users)
          const newUserNames = {}
          data.users.forEach(u => {
            newUserNames[u.uid] = u.username
          })
          setUserNames((prev) => ({
            ...prev,
            ...newUserNames
          }))
        }
      } catch (err) {
        console.error("WebSocket message error:", err)
      }
    }

    socket.onerror = (error) => {
      console.error("User mapping socket error:", error)
    }

    socket.onclose = () => {
      console.log("User mapping WebSocket closed")
    }

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close()
      }
    }
  }, [roomName, user])

  // Main Agora initialization - REMOVED userNames and speakerOn from dependencies
  useEffect(() => {
    if (!roomName || !user || !localUidRef.current || isInitializedRef.current) return
    
    isInitializedRef.current = true

    const initAgora = async () => {
      try {
        setIsLoading(true)
        
        const uid = localUidRef.current
        console.log("Initializing Agora with UID:", uid)

        const res = await axios.post(
          `${API_BASE_URL}/api/get-token/`, 
          { channel: roomName, uid },
          {
            withCredentials: true,
            headers: { 'Content-Type': 'application/json' }
          }
        )

        const client = AgoraRTC.createClient({ 
          mode: "rtc", 
          codec: "vp8"
        })
        clientRef.current = client

        // Join with the same UID
        await client.join(APP_ID, roomName, res.data.token, uid)
        console.log("Successfully joined Agora channel with UID:", uid)

        const tracks = await AgoraRTC.createMicrophoneAndCameraTracks(
          {
            AEC: true,
            AGC: true,
            ANS: true
          },
          {
            encoderConfig: "360p_7",
            optimizationMode: "motion"
          }
        )
        localTracksRef.current = tracks

        const localPlayer = document.createElement("div")
        localPlayer.id = `user-${uid}`
        localPlayer.className = "relative bg-black rounded-xl overflow-hidden shadow-lg aspect-video border-2 border-white/20"
        localPlayer.innerHTML = `
          <div class="absolute bottom-2 left-2 bg-black/80 border border-white/30 px-3 py-1 text-sm rounded-lg z-10 backdrop-blur-sm" data-uid="${uid}">
            ${user?.username || "You"}
          </div>
        `
        document.getElementById("video-grid")?.appendChild(localPlayer)
        
        tracks[1].play(localPlayer)
        await client.publish(tracks)

        setIsLoading(false)

        client.on("user-published", async (remoteUser, mediaType) => {
          await client.subscribe(remoteUser, mediaType)
          
          if (mediaType === "video") {
            let el = document.getElementById(`user-${remoteUser.uid}`)
            if (!el) {
              el = document.createElement("div")
              el.id = `user-${remoteUser.uid}`
              el.className = "relative bg-black rounded-xl overflow-hidden shadow-lg aspect-video border-2 border-white/20"
              
              // Get username from state - will be updated by separate effect
              const displayName = "User"
              
              el.innerHTML = `
                <div class="absolute bottom-2 left-2 bg-black/80 border border-white/30 px-3 py-1 text-sm rounded-lg z-10 backdrop-blur-sm" data-uid="${remoteUser.uid}">
                  ${displayName}
                </div>
              `
              document.getElementById("video-grid")?.appendChild(el)
            }
            remoteUser.videoTrack.play(el)
          }
          
          if (mediaType === "audio") {
            remoteAudioTracksRef.current[remoteUser.uid] = remoteUser.audioTrack
            // Use ref to get current speaker state
            remoteUser.audioTrack.setVolume(speakerOnRef.current ? 100 : 0)
            remoteUser.audioTrack.play()
          }
        })

        client.on("user-unpublished", (remoteUser, mediaType) => {
          if (mediaType === "audio") {
            delete remoteAudioTracksRef.current[remoteUser.uid]
          }
        })

        client.on("user-left", (remoteUser) => {
          document.getElementById(`user-${remoteUser.uid}`)?.remove()
          delete remoteAudioTracksRef.current[remoteUser.uid]
        })

      } catch (err) {
        console.error("Agora init error:", err)
        setIsLoading(false)
        
        // Handle UID conflict specifically
        if (err.code === "UID_CONFLICT") {
          alert("Someone else is using your session. Generating new ID...")
          sessionStorage.removeItem("agora_uid")
          window.location.reload()
        } else {
          alert("Failed to join room. Please check your connection and try again.")
          navigate("/lobby")
        }
      }
    }

    initAgora()

    return () => {
      localTracksRef.current.forEach((t) => {
        if (t) {
          try {
            t.stop()
            t.close()
          } catch (e) {
            console.error("Cleanup error:", e)
          }
        }
      })
      if (clientRef.current) {
        clientRef.current.leave().catch((e) => console.error("Leave error:", e))
      }
      remoteAudioTracksRef.current = {}
      isInitializedRef.current = false
    }
  }, [roomName, user, navigate]) // REMOVED userNames and speakerOn from dependencies!

  // Update user name labels whenever userNames changes
  useEffect(() => {
    Object.keys(userNames).forEach((uid) => {
      const label = document.querySelector(`[data-uid="${uid}"]`)
      if (label) {
        console.log(`Updating label for UID ${uid} to ${userNames[uid]}`)
        label.textContent = userNames[uid]
      }
    })
  }, [userNames])

  // Chat WebSocket
  useEffect(() => {
    if (!roomName || !user) return

    const socket = new WebSocket(`${WS_BASE_URL}/ws/chat/${roomName}/`)
    socketRef.current = socket

    socket.onopen = () => {
      setSocketReady(true)
    }
    
    socket.onclose = () => {
      setSocketReady(false)
    }

    socket.onerror = (error) => {
      console.error("Chat WebSocket error:", error)
    }

    socket.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        setMessages((m) => [...m, data])
      } catch (err) {
        console.error("Chat message error:", err)
      }
    }

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close()
      }
    }
  }, [roomName, user])

  const sendMessage = () => {
    if (!chatInput.trim() || !socketReady || !user) return

    try {
      socketRef.current.send(
        JSON.stringify({
          message: chatInput,
          user: user.username,
        })
      )
      setChatInput("")
    } catch (err) {
      console.error("Send message error:", err)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  if (!roomName || !user) return null

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      {isLoading && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center backdrop-blur-sm">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-xl font-bold">Connecting to room...</p>
            <p className="text-gray-400 mt-2">Please wait</p>
          </div>
        </div>
      )}

      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
          animation: 'grid-move 20s linear infinite'
        }} />
      </div>

      <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10 p-6 border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate("/lobby", { replace: true })}
              className="p-2 border-2 border-white rounded-lg hover:bg-white hover:text-black transition-all duration-300"
              title="Back to Lobby"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="text-sm text-gray-400">Room</div>
              <div className="text-xl font-black tracking-tight">{roomName}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 p-6 pt-8 pb-32">
        <div 
          id="video-grid" 
          className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto"
        />
      </div>

      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20">
        <div className="bg-black border-2 border-white px-6 py-4 rounded-full flex gap-4 shadow-2xl backdrop-blur-sm">
          <button 
            onClick={toggleMic}
            className={`p-4 rounded-full transition-all duration-300 ${
              micOn 
                ? "bg-white/10 hover:bg-white/20 border-2 border-white/30" 
                : "bg-red-500 hover:bg-red-600 border-2 border-red-400"
            }`}
            title={micOn ? "Mute mic" : "Unmute mic"}
          >
            {micOn ? <Mic size={22} /> : <MicOff size={22} />}
          </button>

          <button 
            onClick={toggleSpeaker}
            className={`p-4 rounded-full transition-all duration-300 ${
              speakerOn 
                ? "bg-white/10 hover:bg-white/20 border-2 border-white/30" 
                : "bg-red-500 hover:bg-red-600 border-2 border-red-400"
            }`}
            title={speakerOn ? "Mute speaker" : "Unmute speaker"}
          >
            {speakerOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
          </button>

          <button 
            onClick={toggleCamera}
            className={`p-4 rounded-full transition-all duration-300 ${
              cameraOn 
                ? "bg-white/10 hover:bg-white/20 border-2 border-white/30" 
                : "bg-red-500 hover:bg-red-600 border-2 border-red-400"
            }`}
            title={cameraOn ? "Turn off camera" : "Turn on camera"}
          >
            {cameraOn ? <Video size={22} /> : <VideoOff size={22} />}
          </button>

          <button 
            onClick={() => setShowChat(!showChat)}
            className="p-4 rounded-full bg-white/10 hover:bg-white/20 border-2 border-white/30 transition-all duration-300"
            title="Toggle chat"
          >
            <MessageSquare size={22} />
          </button>

          <button 
            onClick={leaveRoom}
            className="p-4 rounded-full bg-red-500 hover:bg-red-600 border-2 border-red-400 transition-all duration-300"
            title="Leave room"
          >
            <PhoneOff size={22} />
          </button>
        </div>
      </div>

      {showChat && (
        <div className="fixed right-6 top-24 bottom-32 w-96 z-30 bg-black border-2 border-white rounded-2xl shadow-2xl flex flex-col backdrop-blur-sm">
          <div className="flex justify-between items-center p-5 border-b border-white/10">
            <h3 className="font-bold text-lg tracking-wide">Chat</h3>
            <button 
              onClick={() => setShowChat(false)}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X size={22} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {messages.length === 0 ? (
              <p className="text-gray-500 text-sm text-center mt-8">
                No messages yet. Say hi! 👋
              </p>
            ) : (
              messages.map((msg, i) => (
                <div 
                  key={i} 
                  className={`p-3 rounded-lg border ${
                    msg.user === user.username 
                      ? "bg-white/10 border-white/30 ml-auto" 
                      : "bg-white/5 border-white/20"
                  } max-w-[85%] ${
                    msg.user === user.username ? "text-right" : ""
                  }`}
                >
                  <div className="text-xs text-gray-400 mb-1 font-semibold">
                    {msg.user}
                  </div>
                  <div className="text-sm break-words">
                    {msg.message}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-5 border-t border-white/10">
            <div className="flex gap-3">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 px-4 py-3 bg-white/5 border-2 border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-white/40 transition-colors"
                placeholder="Type a message..."
                disabled={!socketReady}
              />
              <button
                onClick={sendMessage}
                disabled={!socketReady || !chatInput.trim()}
                className="px-5 py-3 bg-white text-black rounded-lg font-bold hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Send
              </button>
            </div>
            {!socketReady && (
              <p className="text-xs text-red-400 mt-3 text-center">
                Chat disconnected. Reconnecting...
              </p>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes grid-move {
          0% { transform: translateY(0); }
          100% { transform: translateY(60px); }
        }
      `}</style>
    </div>
  )
}