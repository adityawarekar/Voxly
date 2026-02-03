import { Link } from "react-router-dom"
import { useEffect, useState } from "react"

export default function LandingPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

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

      {/* Static decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
        {/* Logo/Brand with animation */}
        <div 
          className={`mb-16 transition-all duration-1000 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-8'
          }`}
        >
          <div className="relative">
            <h1 className="text-8xl md:text-9xl font-black tracking-tighter mb-4 relative">
              Voxly
              <div className="absolute -bottom-2 left-0 w-24 h-1 bg-white" />
            </h1>
          </div>
        </div>

        {/* Tagline */}
        <p 
          className={`text-xl md:text-2xl tracking-wide mb-16 text-gray-400 max-w-xl text-center transition-all duration-1000 delay-200 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          Connect instantly. Collaborate seamlessly. No friction.
        </p>

        {/* CTA Buttons */}
        <div 
          className={`flex flex-col sm:flex-row gap-6 transition-all duration-1000 delay-400 ${
            mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <Link
            to="/login"
            className="group px-10 py-5 bg-transparent border-2 border-white text-white text-lg font-bold tracking-wide relative overflow-hidden transition-all duration-300 hover:bg-white hover:text-black"
          >
            <span className="relative z-10">Login</span>
            <div className="absolute inset-0 bg-white transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
          </Link>

          <Link
            to="/register"
            className="group px-10 py-5 bg-white text-black text-lg font-bold tracking-wide relative overflow-hidden transition-all duration-300 hover:bg-black hover:text-white border-2 border-white"
          >
            <span className="relative z-10">Get Started</span>
            <div className="absolute inset-0 bg-black transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-300" />
          </Link>
        </div>

        {/* Project info - 2 lines only */}
        <div 
          className={`mt-24 text-center max-w-2xl transition-all duration-1000 delay-600 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <p className="text-lg text-gray-400 leading-relaxed">
            Voxly is a modern video conferencing platform designed for seamless online meetings.
          </p>
          <p className="text-lg text-gray-400 leading-relaxed mt-2">
            Join meetings instantly with secure, password-protected rooms and real-time chat.
          </p>
        </div>
      </div>

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent opacity-30" />

      <style jsx>{`
        @keyframes grid-move {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(60px);
          }
        }

        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&display=swap');
        
        body {
          font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif;
        }
      `}</style>
    </div>
  )
}