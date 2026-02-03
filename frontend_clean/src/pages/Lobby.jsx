import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { ArrowLeft, LogOut, Video } from "lucide-react"

export default function Lobby() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mounted, setMounted] = useState(false)
  const [roomName, setRoomName] = useState("")

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!user) {
      navigate("/login")
      return
    }
  }, [user, navigate])

  // ✅ BROWSER KE BACK BUTTON KO HANDLE KARO
  useEffect(() => {
    const handlePopState = () => {
      navigate("/login", { replace: true })
    }

    window.addEventListener("popstate", handlePopState)
    
    return () => {
      window.removeEventListener("popstate", handlePopState)
    }
  }, [navigate])

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  // ✅ BACK TO LOGIN HANDLER
  const handleBackToLogin = () => {
    navigate("/login", { replace: true })
  }

  const handleCreateRoom = (e) => {
    e.preventDefault()
    if (roomName && roomName.trim()) {
      navigate(`/room?room=${roomName.trim()}`)
    }
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      {/* Animated grid background */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(white 1px, transparent 1px),
            linear-gradient(90deg, white 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
          animation: 'grid-move 20s linear infinite'
        }} />
      </div>

      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <div 
          className={`p-6 border-b border-white/10 transition-all duration-1000 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-8'
          }`}
        >
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-6">
              <button
                onClick={handleBackToLogin}
                className="p-2 border-2 border-white rounded-lg hover:bg-white hover:text-black transition-all duration-300"
                title="Back to Login"
              >
                <ArrowLeft size={20} />
              </button>
              
              <div>
                <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                  Voxly Lobby
                </h1>
                <p className="text-sm text-gray-400 mt-1">
                  Welcome, <span className="text-white font-semibold">{user?.username}</span>
                </p>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 border-2 border-red-500 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all duration-300 font-semibold"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-8">
          <div 
            className={`max-w-2xl w-full text-center transition-all duration-1000 delay-200 ${
              mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
          >
            {/* Welcome Message */}
            <div className="mb-12">
              <h2 className="text-5xl md:text-6xl font-black tracking-tighter mb-6">
                Ready to Connect?
              </h2>
              <p className="text-xl text-gray-400 leading-relaxed">
                Create a new room to start your meeting
              </p>
            </div>

            {/* Create Room Card */}
            <div className="bg-black border-2 border-white p-8 md:p-10 rounded-2xl">
              <div className="mb-8">
                <div className="w-20 h-20 mx-auto bg-white rounded-full flex items-center justify-center mb-4">
                  <Video size={40} className="text-black" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Create New Room</h3>
                <p className="text-gray-400">
                  Enter a room name and start your meeting
                </p>
              </div>

              {/* Room Name Input Form */}
              <form onSubmit={handleCreateRoom} className="space-y-6">
                <input
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Enter room name..."
                  className="w-full px-4 py-4 bg-transparent border-2 border-white rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-gray-400 transition-colors text-lg"
                  autoFocus
                />

                <button
                  type="submit"
                  disabled={!roomName.trim()}
                  className="group w-full px-8 py-4 bg-white text-black text-lg font-bold tracking-wide relative overflow-hidden transition-all duration-300 hover:bg-black hover:text-white border-2 border-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-black"
                >
                  <span className="relative z-10">Join Room</span>
                  <div className="absolute inset-0 bg-black transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
                </button>
              </form>
            </div>

            {/* Info Text */}
            <div className="mt-8 text-sm text-gray-500">
              <p>Your room will be secured with a unique name</p>
              <p className="mt-1">Share the room name with others to let them join</p>
            </div>
          </div>
        </div>

        {/* Footer accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent opacity-30" />
      </div>

      <style>{`
        @keyframes grid-move {
          0% { transform: translateY(0); }
          100% { transform: translateY(60px); }
        }
      `}</style>
    </div>
  )
}