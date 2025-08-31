import React, { useState, useEffect } from 'react';
import { LogoIcon } from './icons/LogoIcon';
import { GoogleIcon } from './icons/GoogleIcon';
import { AppleIcon } from './icons/AppleIcon';
import { User } from '../types';
import { EmailIcon } from './icons/EmailIcon';
import { ShieldCheckIcon } from './icons/ShieldCheckIcon';


interface LoginPageProps {
  onLogin: (user: User) => void;
  isAnimatingOut: boolean;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin, isAnimatingOut }) => {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  const [tokenClient, setTokenClient] = useState<any>(null);

  // State for the OTP login flow
  const [email, setEmail] = useState('demo@example.com');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    // Force dark mode for this page's aesthetic
    document.documentElement.classList.add('dark');
  }, []);
  
  useEffect(() => {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    if (typeof window !== 'undefined' && (window as any).google && GOOGLE_CLIENT_ID) {
      try {
        const client = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
          callback: (tokenResponse: any) => {
            if (tokenResponse && tokenResponse.access_token) {
              fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { 'Authorization': `Bearer ${tokenResponse.access_token}` }
              })
              .then(res => res.json())
              .then(data => {
                onLogin({
                  name: data.name || 'Anonymous User',
                  email: data.email || 'no-email@example.com',
                  avatarUrl: data.picture || `https://i.pravatar.cc/150?u=${data.email}`,
                });
              })
              .catch(err => {
                console.error("Error fetching user info:", err);
                setIsGoogleLoading(false);
              });
            } else {
              console.error('Google Sign-In failed: No access token received.');
              setIsGoogleLoading(false);
            }
          },
          error_callback: (error: any) => {
            console.error("Google Sign-In Error:", error);
            setIsGoogleLoading(false);
          }
        });
        setTokenClient(() => client);
      } catch (error) {
        console.error("Error initializing Google Auth Client:", error);
      }
    } else if (typeof window !== 'undefined' && !(window as any).google) {
      console.warn('Google Identity Services script not loaded.');
    }
  }, [onLogin]);
  
  const handleSendOtp = () => {
    setError(null);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
  
    setIsSendingOtp(true);
    setTimeout(() => {
      // Simulate OTP sending. For this demo, only 'demo@example.com' works.
      if (email === 'demo@example.com') {
        const newOtp = '123456'; // Mock OTP
        setGeneratedOtp(newOtp);
        setOtpSent(true);
        console.log(`OTP for demo user (${email}): ${newOtp}`); // For development/testing
      } else {
        setError('This email is not registered. Please use "demo@example.com".');
      }
      setIsSendingOtp(false);
    }, 1500); // Simulate network delay
  };

  const handleVerifyOtp = () => {
    setError(null);
    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    
    setIsVerifying(true);
    setTimeout(() => {
      if (otp === generatedOtp) {
        onLogin({
          name: 'Demo User',
          email: email,
          avatarUrl: `https://i.pravatar.cc/150?u=${email}`,
        });
      } else {
        setError('Invalid OTP. Please try again.');
      }
      setIsVerifying(false);
    }, 1000); // Simulate network delay
  };

  const handleGoogleLogin = () => {
    if (isSubmitting) return;
    if (tokenClient) {
      setIsGoogleLoading(true);
      tokenClient.requestAccessToken({ prompt: '' });
    } else {
      console.warn("Google Client ID not configured or client not initialized. Simulating login.");
      setIsGoogleLoading(true);
      setTimeout(() => {
        onLogin({
          name: 'Demo User (Google)',
          email: 'demo-google@example.com',
          avatarUrl: 'https://i.pravatar.cc/150?u=google-demo'
        });
      }, 1200);
    }
  };

  const handleAppleLogin = () => {
    if (isSubmitting) return;
    console.warn("Simulating Apple Sign In.");
    setIsAppleLoading(true);
    setTimeout(() => {
      onLogin({
        name: 'Demo User (Apple)',
        email: 'demo-apple@example.com',
        avatarUrl: 'https://i.pravatar.cc/150?u=apple-demo'
      });
    }, 1200);
  };
  
  const isSubmitting = isAnimatingOut || isGoogleLoading || isAppleLoading || isSendingOtp || isVerifying;

  return (
    <div className={`relative flex items-center justify-center min-h-screen overflow-hidden bg-[#0a0a1a] transition-colors duration-300 ${isAnimatingOut ? 'animate-fadeOutZoomOut' : ''}`}>
      {/* Background Orbiting Spheres */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 w-1 h-1">
          <div className="absolute w-6 h-6 -m-3 rounded-full bg-neon-blue/40 filter blur-lg animate-orbit" style={{animationDelay: '0s', animationDuration: '30s'}}></div>
          <div className="absolute w-8 h-8 -m-4 rounded-full bg-neon-green/30 filter blur-xl animate-orbit" style={{animationDelay: '-5s', animationDuration: '45s', animationDirection: 'reverse', transformOrigin: '35vw 0'}}></div>
          <div className="absolute w-4 h-4 -m-2 rounded-full bg-purple-500/50 filter blur-md animate-orbit" style={{animationDelay: '-12s', animationDuration: '60s', transformOrigin: '20vw 0'}}></div>
        </div>
      </div>
      
      <main className="relative z-10 w-full max-w-sm m-4 opacity-0 animate-card-fade-in">
        <div className="p-8 space-y-6 bg-gray-900/50 backdrop-blur-xl border border-gray-700/50 rounded-2xl shadow-2xl shadow-blue-500/10">

          <div className="text-center">
            <div className="inline-block p-3 bg-gray-700/40 rounded-full mb-4">
              <LogoIcon className="w-10 h-10 text-neon-blue" />
            </div>
            <h1 className="text-3xl font-bold text-white">Welcome Back</h1>
            <p className="text-gray-300 mt-2">Sign in to the future of chat</p>
          </div>

          {/* Orbiting Icons */}
          <div className="absolute top-1/2 left-1/2 w-1 h-1">
            <div className="absolute w-12 h-12 -m-6 flex items-center justify-center animate-icon-orbit-email">
                <EmailIcon className="w-6 h-6 text-neon-blue" />
            </div>
          </div>
          
          <div className="opacity-0 animate-delayed-fade-in">
            <fieldset disabled={isSubmitting} className="space-y-4">
               <div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <EmailIcon className="w-5 h-5 text-gray-400" />
                  </span>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className={`pl-10 block w-full px-4 py-3 bg-gray-800/60 border rounded-lg shadow-sm text-white focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-300 ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-neon-blue focus:shadow-[0_0_20px_theme(colors.neon-blue/0.5)]'} disabled:opacity-70 disabled:cursor-not-allowed`}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    disabled={otpSent}
                    required
                  />
                </div>
              </div>

              {otpSent && (
                  <div className="animate-fadeIn">
                    <div className="relative">
                       <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                        <ShieldCheckIcon className="w-5 h-5 text-gray-400" />
                      </span>
                      <input
                        type="text"
                        id="otp"
                        className={`pl-10 block w-full px-4 py-3 bg-gray-800/60 border rounded-lg shadow-sm text-white focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-300 ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-700 focus:ring-neon-blue focus:shadow-[0_0_20px_theme(colors.neon-blue/0.5)]'}`}
                        placeholder="6-digit OTP"
                        value={otp}
                        onChange={(e) => {
                           setOtp(e.target.value.replace(/[^0-9]/g, ''));
                           if (error) setError(null);
                        }}
                        maxLength={6}
                        required
                      />
                    </div>
                  </div>
              )}

              {error && <p className="text-sm text-red-400 text-center pt-1">{error}</p>}
              
              {!otpSent ? (
                <button
                    onClick={handleSendOtp}
                    className="relative overflow-hidden w-full py-3 px-4 text-white font-semibold bg-blue-600 rounded-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-neon-blue dark:text-gray-900 dark:hover:bg-opacity-90 dark:focus:ring-offset-gray-800 transition-all transform hover:scale-105 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed solar-flare-btn"
                >
                    {isSendingOtp ? 'Sending...' : 'Send OTP'}
                </button>
              ) : (
                <div className="space-y-3 pt-2">
                    <button
                        onClick={handleVerifyOtp}
                        className="relative overflow-hidden w-full py-3 px-4 text-white font-semibold bg-blue-600 rounded-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-neon-blue dark:text-gray-900 dark:hover:bg-opacity-90 dark:focus:ring-offset-gray-800 transition-all transform hover:scale-105 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed solar-flare-btn"
                    >
                       {isVerifying ? (
                           <span className="flex items-center justify-center">
                               <div className="w-5 h-5 border-2 border-gray-900/50 border-t-gray-900 rounded-full animate-spin mr-2"></div>
                               Verifying...
                           </span>
                       ) : 'Verify & Login'}
                    </button>
                    <button
                        onClick={() => {
                            setOtpSent(false);
                            setOtp('');
                            setError(null);
                        }}
                        className="w-full text-center text-sm text-neon-blue hover:underline disabled:opacity-50"
                        disabled={isVerifying}
                    >
                        Use a different email
                    </button>
                </div>
              )}

            </fieldset>
          </div>

          <div className="relative my-4 opacity-0 animate-delayed-fade-in">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-700/50"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-900 text-gray-400">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 opacity-0 animate-delayed-fade-in">
            <button
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="flex items-center justify-center py-3 px-4 bg-gray-800/60 border border-gray-700 text-white rounded-lg shadow-sm hover:bg-gray-700 transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGoogleLoading ? (
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <GoogleIcon className="w-5 h-5 mr-3" /> Google
                </>
              )}
            </button>
            <button
              onClick={handleAppleLogin}
              disabled={isSubmitting}
              className="flex items-center justify-center py-3 px-4 bg-gray-800/60 border border-gray-700 text-white rounded-lg shadow-sm hover:bg-gray-700 transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAppleLoading ? (
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <AppleIcon className="w-5 h-5 mr-3" /> Apple
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;