
import React, { useState } from "react";

import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ShieldCheck,
} from "lucide-react";

import Dashboard from "./pages/Dashboard";
import logo from "./assets/manjalkaru-logo.webp";

import "./App.css";

function App() {
  const [username, setUsername] = useState("superadmin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // TEMPORARY FRONTEND LOGIN
  // Pavi will connect the real backend authentication later.

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter username and password.");
      return;
    }

    setLoading(true);

    if (
      username.trim() === "superadmin" &&
      password === "demo-only"
    ) {
      setAuthenticated(true);
      setPassword("");
      setError("");
    } else {
      setError("Invalid username or password.");
    }

    setLoading(false);
  };

  // LOGOUT

  const handleLogout = () => {
    setAuthenticated(false);
    setUsername("superadmin");
    setPassword("");
    setError("");
  };

  // SHOW DASHBOARD AFTER LOGIN

  if (authenticated) {
    return <Dashboard onLogout={handleLogout} />;
  }

  // LOGIN PAGE

  return (
    <div className="login-page">
      <div className="login-container">

        {/* LEFT SECTION */}

        <div className="login-left">

          <div className="login-brand">
            <img src={logo} alt="ManjalKaru Logo" />
          </div>

          <div className="login-message">

            <span className="login-tag">
              SUPER ADMIN PORTAL
            </span>

            <h1>
              One Platform.
              <br />
              Complete Control.
            </h1>

            <p>
              Manage your organizations, projects, products,
              subscriptions and business operations from one place.
            </p>

          </div>

          <div className="login-footer">
            MANJALKARU MASTER CONTROL PLATFORM
          </div>

        </div>

        {/* RIGHT SECTION */}

        <div className="login-right">

          <div className="login-form-wrapper">

            <div className="login-icon">
              <ShieldCheck size={30} />
            </div>

            <h2>Welcome Back</h2>

            <p className="login-subtitle">
              Sign in to your Super Admin account
            </p>

            <form onSubmit={handleLogin}>

              {/* USERNAME */}

              <label htmlFor="username">
                Username
              </label>

              <div className="login-input">

                <UserRound size={19} />

                <input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                />

              </div>

              {/* PASSWORD */}

              <label htmlFor="password">
                Password
              </label>

              <div className="login-input">

                <LockKeyhole size={19} />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {/* ERROR MESSAGE */}

              {error && (
                <div className="login-error">
                  {error}
                </div>
              )}

              {/* LOGIN BUTTON */}

              <button
                type="submit"
                className="login-submit"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>

            </form>

            <div className="login-security">
              <LockKeyhole size={14} />
              Secure Super Admin Access
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}

export default App;
