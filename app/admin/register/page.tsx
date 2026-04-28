"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Shield, Eye, EyeOff, UserPlus, ArrowLeft, CheckCircle } from "lucide-react";

export default function AdminRegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Chave secreta para proteger o registro (defina a mesma no .env.local)
  const ADMIN_SECRET = process.env.NEXT_PUBLIC_ADMIN_REGISTER_SECRET || "admin123";

  const validate = () => {
    if (!email || !password || !confirmPassword || !secretKey) {
      setError("Preencha todos os campos");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("E-mail inválido");
      return false;
    }
    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres");
      return false;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem");
      return false;
    }
    if (secretKey !== ADMIN_SECRET) {
      setError("Chave de acesso inválida");
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    setError("");
    if (!validate()) return;

    setLoading(true);
    const { error: err } = await supabase.auth.signUp({ email, password });

    if (err) {
      setError(err.message === "User already registered"
        ? "Este e-mail já está cadastrado"
        : err.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md animate-fade-in text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-green-400/10 border border-green-400/30 mb-6">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h1 className="font-display text-5xl text-gold tracking-wider mb-3">CADASTRADO!</h1>
          <p className="text-green-300/60 mb-2">Admin criado com sucesso.</p>
          <p className="text-green-300/40 text-sm mb-8">
            Verifique seu e-mail para confirmar a conta (se necessário) e faça login.
          </p>
          <Link href="/admin/login">
            <button className="btn-gold px-8 py-4 rounded-xl font-display text-xl tracking-widest uppercase w-full">
              Ir para o Login
            </button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-fade-in">

        {/* Back link */}
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-2 text-green-300/40 hover:text-gold transition-colors text-sm mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para o login
        </Link>

        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gold/10 border border-gold/30 mb-5">
            <Shield className="w-10 h-10 text-gold" />
          </div>
          <h1 className="font-display text-5xl text-gold tracking-wider mb-2">CADASTRO</h1>
          <p className="text-green-300/40 tracking-widest text-sm uppercase">Criar conta Administrador</p>
        </div>

        {/* Form */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 space-y-5">

          {/* Email */}
          <div>
            <label className="block text-xs text-green-300/50 uppercase tracking-widest mb-2">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(""); }}
              placeholder="admin@exemplo.com"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs text-green-300/50 uppercase tracking-widest mb-2">
              Senha
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder="Mínimo 6 caracteres"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20 pr-12"
              />
              <button
                onClick={() => setShowPass(!showPass)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-green-300/30 hover:text-gold transition-colors"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs text-green-300/50 uppercase tracking-widest mb-2">
              Confirmar Senha
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                placeholder="Repita a senha"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20 pr-12"
              />
              <button
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-green-300/30 hover:text-gold transition-colors"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Secret Key */}
          <div>
            <label className="block text-xs text-green-300/50 uppercase tracking-widest mb-2">
              Chave de Acesso
            </label>
            <input
              type="password"
              value={secretKey}
              onChange={(e) => { setSecretKey(e.target.value); setError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleRegister()}
              placeholder="Chave secreta de admin"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-gold/50 transition-colors placeholder:text-green-300/20"
            />
            <p className="text-xs text-green-300/25 mt-1.5">
              Defina em NEXT_PUBLIC_ADMIN_REGISTER_SECRET no .env.local
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleRegister}
            disabled={loading}
            className="btn-gold w-full py-4 rounded-xl font-display text-xl tracking-widest uppercase flex items-center justify-center gap-2 mt-2"
          >
            <UserPlus className="w-5 h-5" />
            {loading ? "Cadastrando..." : "Criar Admin"}
          </button>
        </div>

        <p className="text-center text-green-300/20 text-xs mt-6">
          Apenas pessoas com a chave de acesso podem se cadastrar como admin
        </p>
      </div>
    </main>
  );
}
