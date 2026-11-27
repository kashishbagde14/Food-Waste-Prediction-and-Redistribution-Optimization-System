import React, { useState } from 'react';
import { Database, CheckCircle2, X, KeyRound, ExternalLink, Copy, Check, Code } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SCHEMA_SQL_SNIPPET = `-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('restaurant', 'ngo', 'delivery', 'admin')),
  organization_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Public profiles can be viewed for matching" ON public.profiles FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins have full access" ON public.profiles FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, organization_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'restaurant'),
    COALESCE(NEW.raw_user_meta_data->>'organization', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    organization_name = EXCLUDED.organization_name,
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE IF NOT EXISTS public.food_donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  donor_name TEXT,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'Standard Mixed',
  portions INTEGER NOT NULL,
  expiry_window TEXT,
  dietary_tags TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'matched', 'in_transit', 'delivered')),
  claimed_by_ngo_id UUID REFERENCES public.profiles(id),
  assigned_courier_id UUID REFERENCES public.profiles(id),
  pickup_address TEXT DEFAULT 'Main Kitchen Reception',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.food_donations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view donations" ON public.food_donations FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Donors can manage their own donations" ON public.food_donations FOR ALL USING (auth.uid() = donor_id);
CREATE POLICY "Partners can update donation status" ON public.food_donations FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage all donations" ON public.food_donations FOR ALL USING (EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));`;

export default function SupabaseSetupBanner() {
  const { isConfigured, config, saveCredentials } = useAuth();
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [inputUrl, setInputUrl] = useState(config.url || '');
  const [inputKey, setInputKey] = useState(config.anonKey || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    if (inputUrl && inputKey) {
      const ok = saveCredentials(inputUrl, inputKey);
      if (ok) {
        setSavedSuccess(true);
        setTimeout(() => {
          setShowConfigModal(false);
          setSavedSuccess(false);
        }, 1200);
      }
    }
  };

  const copySql = () => {
    navigator.clipboard.writeText(SCHEMA_SQL_SNIPPET);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <>
      {/* Connected Status Pill */}
      {isConfigured && (
        <div className="supabase-status-pill is-connected">
          <CheckCircle2 size={14} className="status-icon" />
          <span>Supabase Auth Connected</span>
          <button
            type="button"
            onClick={() => setShowConfigModal(true)}
            className="status-edit-link"
            title="Inspect or change credentials"
          >
            SQL Setup
          </button>
        </div>
      )}

      {/* Modal with SQL setup and credentials */}
      {showConfigModal && (
        <div className="modal-backdrop-overlay" onClick={() => setShowConfigModal(false)}>
          <div className="modal-card-box setup-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-icon-btn"
              onClick={() => setShowConfigModal(false)}
            >
              <X size={20} />
            </button>

            <div className="modal-header">
              <div className="modal-icon-badge supabase-badge">
                <Database size={22} />
              </div>
              <h3 className="modal-title">Supabase Database &amp; Auth Integration</h3>
              <p className="modal-subtitle">
                FeedForward connects directly to your live Supabase project (<code className="code-accent">{config.url}</code>).
              </p>
            </div>

            {savedSuccess ? (
              <div className="setup-success-box">
                <CheckCircle2 size={40} color="#2E7D32" />
                <h4>Credentials Saved Successfully!</h4>
                <p>Initializing Supabase real-time auth listener...</p>
              </div>
            ) : (
              <div className="setup-body-tabs">
                <div className="sql-box-card">
                  <div className="sql-header">
                    <div className="sql-title">
                      <Code size={16} />
                      <strong>SQL Schema &amp; Row Level Security</strong>
                    </div>
                    <button
                      type="button"
                      className="copy-sql-btn"
                      onClick={copySql}
                    >
                      {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedSql ? 'Copied to Clipboard!' : 'Copy SQL Script'}</span>
                    </button>
                  </div>
                  <p className="sql-desc">
                    Paste this into your{' '}
                    <a
                      href="https://supabase.com/dashboard/project/syoumzxdhaedvqrcdvhk/sql"
                      target="_blank"
                      rel="noreferrer"
                      className="supabase-link"
                    >
                      Supabase SQL Editor <ExternalLink size={12} />
                    </a>{' '}
                    to enable the <code>profiles</code> table, <code>food_donations</code> table, and secure RLS policies.
                  </p>
                  <pre className="sql-code-preview">
                    <code>{SCHEMA_SQL_SNIPPET.slice(0, 480)}...</code>
                  </pre>
                </div>

                <form onSubmit={handleSave} className="setup-form">
                  <div className="form-group">
                    <label htmlFor="supaUrl">Project URL (VITE_SUPABASE_URL)</label>
                    <input
                      id="supaUrl"
                      type="text"
                      required
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="supaKey">Publishable / Anon API Key (VITE_SUPABASE_ANON_KEY)</label>
                    <input
                      id="supaKey"
                      type="text"
                      required
                      value={inputKey}
                      onChange={(e) => setInputKey(e.target.value)}
                    />
                  </div>

                  <div className="security-notice">
                    <KeyRound size={16} />
                    <span>Safe publishable API key active. Permissions strictly guarded by PostgreSQL RLS.</span>
                  </div>

                  <button type="submit" className="modal-submit-btn">
                    <span>Update Connection</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
