import { useState, FormEvent } from "react";
import { login, register, AuthResult } from "../api/auth";

interface LoginProps {
  onAuthed: (result: AuthResult) => void;
}

export default function Login({ onAuthed }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const result = mode === "login"
        ? await login(username, password)
        : await register(username, password);
      onAuthed(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "something went wrong");
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h1>PairCode</h1>
      <p>Real-time collaborative code editor</p>
      <input
        placeholder="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <input
        placeholder="password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit">{mode === "login" ? "Log in" : "Create account"}</button>
      <button
        type="button"
        className="link-button"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "Need an account? Register" : "Have an account? Log in"}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
}
