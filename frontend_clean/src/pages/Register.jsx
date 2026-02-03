import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { GoogleLogin } from '@react-oauth/google'

export default function Register() {
  const { register, googleAuth } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleRegister = async (e) => {
    e.preventDefault()

    if (!username || !email || !password) {
      setError("All fields are required")
      return
    }

    try {
      setLoading(true)
      setError("")
      await register(username, email, password)
      navigate("/lobby")
    } catch (err) {
      setError(err.message || "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true)
      setError("")
      await googleAuth(credentialResponse.credential)
      navigate("/lobby")
    } catch (err) {
      setError(err.message || "Google sign in failed")
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleError = () => {
    setError("Google sign in failed. Please try again.")
  }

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

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        {/* Logo */}
        <div 
          className={`mb-12 transition-all duration-1000 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-8'
          }`}
        >
          <h1 className="text-6xl md:text-7xl font-black tracking-tighter relative">
            Voxly
            <div className="absolute -bottom-2 left-0 w-16 h-1 bg-white" />
          </h1>
        </div>

        {/* Register Form */}
        <div 
          className={`w-full max-w-md transition-all duration-1000 delay-200 ${
            mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <div className="bg-black border-2 border-white p-8 rounded-lg shadow-2xl">
            <h2 className="text-3xl font-bold mb-8 text-center tracking-wide">
              Get Started
            </h2>

            {error && (
              <div className="mb-6 p-3 bg-red-500/10 border border-red-500 rounded text-red-400 text-sm text-center">
                {error}
              </div>
            )}

            {/* Google Sign In */}
            <div className="mb-6">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                theme="filled_black"
                size="large"
                width="100%"
                text="signup_with"
              />
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-3 bg-black text-gray-400">Or register with email</span>
              </div>
            </div>

            <form onSubmit={handleRegister}>
              <input
                className="w-full mb-4 px-4 py-3 bg-transparent border-2 border-white rounded text-white placeholder-gray-500 focus:outline-none focus:border-gray-400 transition-colors"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />

              <input
                type="email"
                className="w-full mb-4 px-4 py-3 bg-transparent border-2 border-white rounded text-white placeholder-gray-500 focus:outline-none focus:border-gray-400 transition-colors"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />

              <input
                type="password"
                className="w-full mb-6 px-4 py-3 bg-transparent border-2 border-white rounded text-white placeholder-gray-500 focus:outline-none focus:border-gray-400 transition-colors"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />

              <button
                disabled={loading}
                className="w-full bg-white text-black py-3 rounded font-bold tracking-wide hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                {loading ? "Creating account..." : "Register"}
              </button>
            </form>

            <p className="text-sm text-center mt-6 text-gray-400">
              Already have an account?{" "}
              <Link to="/login" className="text-white hover:underline font-semibold">
                Login
              </Link>
            </p>

            <p className="text-sm text-center mt-3">
              <Link to="/" className="text-gray-500 hover:text-white transition-colors">
                ← Back to Home
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent opacity-30" />

      <style>{`
        @keyframes grid-move {
          0% { transform: translateY(0); }
          100% { transform: translateY(60px); }
        }
      `}</style>
    </div>
  )
}