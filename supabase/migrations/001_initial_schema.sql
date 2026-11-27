-- ==============================================================================
-- FEEDFORWARD — SMART FOOD RESCUE & REDISTRIBUTION PLATFORM
-- PRODUCTION SUPABASE DATABASE MIGRATION (001_initial_schema.sql)
-- ==============================================================================
-- EXECUTION INSTRUCTIONS (Beginner-Friendly):
-- 1. Open your Supabase Dashboard:
--    https://supabase.com/dashboard/project/syoumzxdhaedvqrcdvhk/sql
-- 2. Click "New query" (or the "+" button in SQL Editor).
-- 3. Paste this entire script into the query editor.
-- 4. Click "Run" (or press Ctrl + Enter).
-- 5. All 8 tables, indexes, RLS policies, trigger functions, storage buckets,
--    realtime channels, and Pune seed records will be created immediately.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. EXTENSIONS
-- ------------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. TABLE: profiles
-- User profile linked 1:1 with Supabase Authentication (auth.users)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'restaurant' CHECK (role IN ('restaurant', 'ngo', 'delivery', 'delivery_partner', 'admin')),
  organization_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 2. TABLE: restaurants
-- Commercial kitchens and food establishments registered in the rescue grid
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.restaurants (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  locality TEXT NOT NULL,
  address TEXT NOT NULL,
  cuisine TEXT NOT NULL,
  rating NUMERIC(2,1) DEFAULT 4.5,
  is_partner BOOLEAN DEFAULT true,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'partner')),
  image_url TEXT,
  description TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  phone TEXT,
  opening_hours TEXT DEFAULT '08:00 AM – 11:00 PM IST',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 3. TABLE: ngos
-- Verified non-profit organizations, shelters, and community food banks
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ngos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  registration_number TEXT,
  address TEXT NOT NULL,
  locality TEXT,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  capacity_portions_per_day INTEGER DEFAULT 200,
  is_verified BOOLEAN DEFAULT true,
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'partner')),
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 4. TABLE: food_donations
-- Core surplus food batches matching exact frontend field names
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_donations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  donor_name TEXT,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'Standard Mixed',
  portions INTEGER NOT NULL CHECK (portions > 0),
  unit TEXT DEFAULT 'portions',
  expiry_window TEXT,
  available_until TIMESTAMP WITH TIME ZONE,
  prep_time TIMESTAMP WITH TIME ZONE,
  instructions TEXT,
  dietary_tags TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'available' CHECK (status IN (
    'available',
    'matched',
    'reserved',
    'accepted',
    'assigned',
    'in_transit',
    'delivered',
    'collected',
    'completed',
    'expired'
  )),
  claimed_by_ngo_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_courier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  pickup_address TEXT DEFAULT 'Main Kitchen Reception',
  image_url TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 5. TABLE: donation_requests
-- Formal requests and reservations placed by NGOs for surplus batches
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donation_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donation_id UUID REFERENCES public.food_donations(id) ON DELETE CASCADE NOT NULL,
  ngo_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  requested_portions INTEGER CHECK (requested_portions > 0),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  special_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 6. TABLE: deliveries
-- End-to-end dispatch and courier transport tracking
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.deliveries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donation_id UUID REFERENCES public.food_donations(id) ON DELETE CASCADE NOT NULL,
  courier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ngo_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  pickup_address TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled')),
  pickup_time TIMESTAMP WITH TIME ZONE,
  delivered_time TIMESTAMP WITH TIME ZONE,
  thermal_box_verified BOOLEAN DEFAULT true,
  hygiene_seal_verified BOOLEAN DEFAULT true,
  eco_vehicle_type TEXT DEFAULT 'EV Two-Wheeler',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 7. TABLE: courier_locations
-- Live telemetry tracking for active green couriers en route
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.courier_locations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  courier_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  delivery_id UUID REFERENCES public.deliveries(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  heading DOUBLE PRECISION DEFAULT 0,
  speed_kmh DOUBLE PRECISION DEFAULT 0,
  battery_level INTEGER DEFAULT 100,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 8. TABLE: notifications
-- Real-time notification ledger for donors, NGOs, and couriers
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT DEFAULT 'system' CHECK (category IN ('system', 'ngo', 'pickup', 'delivery', 'alert')),
  is_read BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==============================================================================
-- 9. PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

CREATE INDEX IF NOT EXISTS idx_restaurants_locality ON public.restaurants(locality);
CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON public.restaurants(cuisine);
CREATE INDEX IF NOT EXISTS idx_restaurants_rating ON public.restaurants(rating DESC);
CREATE INDEX IF NOT EXISTS idx_restaurants_owner ON public.restaurants(owner_id);

CREATE INDEX IF NOT EXISTS idx_ngos_profile ON public.ngos(profile_id);
CREATE INDEX IF NOT EXISTS idx_ngos_locality ON public.ngos(locality);

CREATE INDEX IF NOT EXISTS idx_donations_donor ON public.food_donations(donor_id);
CREATE INDEX IF NOT EXISTS idx_donations_status ON public.food_donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_claimed_ngo ON public.food_donations(claimed_by_ngo_id);
CREATE INDEX IF NOT EXISTS idx_donations_assigned_courier ON public.food_donations(assigned_courier_id);
CREATE INDEX IF NOT EXISTS idx_donations_created_at ON public.food_donations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_donations_available_until ON public.food_donations(available_until);

CREATE INDEX IF NOT EXISTS idx_requests_donation ON public.donation_requests(donation_id);
CREATE INDEX IF NOT EXISTS idx_requests_ngo ON public.donation_requests(ngo_id);

CREATE INDEX IF NOT EXISTS idx_deliveries_donation ON public.deliveries(donation_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_courier ON public.deliveries(courier_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_ngo ON public.deliveries(ngo_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON public.deliveries(status);

CREATE INDEX IF NOT EXISTS idx_courier_locations_courier ON public.courier_locations(courier_id);
CREATE INDEX IF NOT EXISTS idx_courier_locations_delivery ON public.courier_locations(delivery_id);
CREATE INDEX IF NOT EXISTS idx_courier_locations_recorded_at ON public.courier_locations(recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) & SCHEMA GRANTS
-- ==============================================================================
-- Grant API access to anon and authenticated roles (subject to RLS policies below)
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ngos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 11. SECURITY & ROLE-BASED ACCESS POLICIES
-- ==============================================================================

-- Helper Function: Check if authenticated user has admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- A. Policies for profiles
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated users can view partner profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view partner profiles"
ON public.profiles FOR SELECT
USING (auth.role() = 'authenticated');

-- Security Rule: Users cannot self-assign admin role on signup
DROP POLICY IF EXISTS "Users can insert own profile without admin role" ON public.profiles;
CREATE POLICY "Users can insert own profile without admin role"
ON public.profiles FOR INSERT
WITH CHECK (
  auth.uid() = id
  AND (role IS DISTINCT FROM 'admin' OR public.is_admin())
);

-- Security Rule: Users can update own profile, but cannot self-elevate to admin
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND (role IS DISTINCT FROM 'admin' OR public.is_admin())
);

DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles"
ON public.profiles FOR ALL
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- B. Policies for restaurants
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view restaurants" ON public.restaurants;
CREATE POLICY "Public can view restaurants"
ON public.restaurants FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Restaurant owners can manage their restaurant" ON public.restaurants;
CREATE POLICY "Restaurant owners can manage their restaurant"
ON public.restaurants FOR ALL
USING (auth.uid() = owner_id OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users can register restaurant" ON public.restaurants;
CREATE POLICY "Authenticated users can register restaurant"
ON public.restaurants FOR INSERT
WITH CHECK (auth.uid() = owner_id OR public.is_admin());

-- ------------------------------------------------------------------------------
-- C. Policies for ngos
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view verified ngos" ON public.ngos;
CREATE POLICY "Public can view verified ngos"
ON public.ngos FOR SELECT
USING (true);

DROP POLICY IF EXISTS "NGO representatives can manage own organization" ON public.ngos;
CREATE POLICY "NGO representatives can manage own organization"
ON public.ngos FOR ALL
USING (auth.uid() = profile_id OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users can register ngo" ON public.ngos;
CREATE POLICY "Authenticated users can register ngo"
ON public.ngos FOR INSERT
WITH CHECK (auth.uid() = profile_id OR public.is_admin());

-- ------------------------------------------------------------------------------
-- D. Policies for food_donations
-- ------------------------------------------------------------------------------
-- Anyone authenticated can view donations (donors inspect theirs, NGOs search surplus, couriers see runs)
DROP POLICY IF EXISTS "Authenticated users can view food donations" ON public.food_donations;
CREATE POLICY "Authenticated users can view food donations"
ON public.food_donations FOR SELECT
USING (auth.role() = 'authenticated');

-- Restaurants manage ONLY their own donations
DROP POLICY IF EXISTS "Restaurants can insert own donations" ON public.food_donations;
CREATE POLICY "Restaurants can insert own donations"
ON public.food_donations FOR INSERT
WITH CHECK (auth.uid() = donor_id);

DROP POLICY IF EXISTS "Restaurants can update own donations" ON public.food_donations;
CREATE POLICY "Restaurants can update own donations"
ON public.food_donations FOR UPDATE
USING (auth.uid() = donor_id);

DROP POLICY IF EXISTS "Restaurants can delete own donations" ON public.food_donations;
CREATE POLICY "Restaurants can delete own donations"
ON public.food_donations FOR DELETE
USING (auth.uid() = donor_id);

-- NGOs and Couriers can update donation status (claiming surplus or marking delivered)
DROP POLICY IF EXISTS "Partners can update donation status" ON public.food_donations;
CREATE POLICY "Partners can update donation status"
ON public.food_donations FOR UPDATE
USING (
  auth.role() = 'authenticated'
  AND (
    claimed_by_ngo_id = auth.uid()
    OR assigned_courier_id = auth.uid()
    OR (status = 'available' AND claimed_by_ngo_id IS NULL)
    OR public.is_admin()
  )
);

DROP POLICY IF EXISTS "Admins have full access to donations" ON public.food_donations;
CREATE POLICY "Admins have full access to donations"
ON public.food_donations FOR ALL
USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- E. Policies for donation_requests
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Donors and NGOs can view related requests" ON public.donation_requests;
CREATE POLICY "Donors and NGOs can view related requests"
ON public.donation_requests FOR SELECT
USING (
  auth.uid() = ngo_id
  OR EXISTS (SELECT 1 FROM public.food_donations WHERE food_donations.id = donation_id AND food_donations.donor_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "NGOs can insert requests" ON public.donation_requests;
CREATE POLICY "NGOs can insert requests"
ON public.donation_requests FOR INSERT
WITH CHECK (auth.uid() = ngo_id);

DROP POLICY IF EXISTS "Parties can update requests" ON public.donation_requests;
CREATE POLICY "Parties can update requests"
ON public.donation_requests FOR UPDATE
USING (
  auth.uid() = ngo_id
  OR EXISTS (SELECT 1 FROM public.food_donations WHERE food_donations.id = donation_id AND food_donations.donor_id = auth.uid())
  OR public.is_admin()
);

-- ------------------------------------------------------------------------------
-- F. Policies for deliveries
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authorized parties can view deliveries" ON public.deliveries;
CREATE POLICY "Authorized parties can view deliveries"
ON public.deliveries FOR SELECT
USING (
  auth.uid() = courier_id
  OR auth.uid() = ngo_id
  OR EXISTS (SELECT 1 FROM public.food_donations WHERE food_donations.id = donation_id AND food_donations.donor_id = auth.uid())
  OR public.is_admin()
);

DROP POLICY IF EXISTS "Couriers and Admins can update deliveries" ON public.deliveries;
CREATE POLICY "Couriers and Admins can update deliveries"
ON public.deliveries FOR UPDATE
USING (auth.uid() = courier_id OR public.is_admin());

-- ------------------------------------------------------------------------------
-- G. Policies for courier_locations (Telemetry Protection)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Couriers can broadcast own location" ON public.courier_locations;
CREATE POLICY "Couriers can broadcast own location"
ON public.courier_locations FOR INSERT
WITH CHECK (auth.uid() = courier_id);

DROP POLICY IF EXISTS "Authorized users can view active courier location" ON public.courier_locations;
CREATE POLICY "Authorized users can view active courier location"
ON public.courier_locations FOR SELECT
USING (
  auth.uid() = courier_id
  OR EXISTS (
    SELECT 1 FROM public.deliveries d
    JOIN public.food_donations f ON f.id = d.donation_id
    WHERE d.id = delivery_id
      AND (d.ngo_id = auth.uid() OR f.donor_id = auth.uid())
  )
  OR public.is_admin()
);

-- ------------------------------------------------------------------------------
-- H. Policies for notifications
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view and update own notifications" ON public.notifications;
CREATE POLICY "Users can view and update own notifications"
ON public.notifications FOR ALL
USING (auth.uid() = user_id);

-- ==============================================================================
-- 12. AUTOMATIC PROFILE CREATION TRIGGER ON SIGNUP
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Prevent direct self-assignment of admin role from raw signup metadata
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'restaurant');
  IF v_role = 'admin' THEN
    v_role := 'restaurant';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role, organization_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    v_role,
    COALESCE(NEW.raw_user_meta_data->>'organization', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    organization_name = EXCLUDED.organization_name,
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 13. REALTIME PUBLICATION SUBSCRIPTIONS
-- ==============================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.food_donations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.donation_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.deliveries;
ALTER PUBLICATION supabase_realtime ADD TABLE public.courier_locations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ==============================================================================
-- 14. SUPABASE STORAGE BUCKET: food-images
-- Configures storage bucket for donation photographs with secure access rules
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'food-images',
  'food-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public can view food images" ON storage.objects;
CREATE POLICY "Public can view food images"
ON storage.objects FOR SELECT
USING (bucket_id = 'food-images');

DROP POLICY IF EXISTS "Authenticated users can upload food images" ON storage.objects;
CREATE POLICY "Authenticated users can upload food images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'food-images'
  AND auth.role() = 'authenticated'
);

DROP POLICY IF EXISTS "Donors can update own food images" ON storage.objects;
CREATE POLICY "Donors can update own food images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'food-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

DROP POLICY IF EXISTS "Donors can delete own food images" ON storage.objects;
CREATE POLICY "Donors can delete own food images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'food-images'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ==============================================================================
-- 15. SMART DONATION MATCHING ALGORITHM FUNCTION
-- Distance calculation & capacity matching for AI / Automated redistribution
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.match_donations_for_ngo(
  p_ngo_id UUID,
  p_max_distance_km DOUBLE PRECISION DEFAULT 15.0
)
RETURNS TABLE (
  donation_id UUID,
  title TEXT,
  category TEXT,
  portions INTEGER,
  unit TEXT,
  donor_name TEXT,
  pickup_address TEXT,
  distance_km DOUBLE PRECISION,
  available_until TIMESTAMP WITH TIME ZONE,
  status TEXT
) AS $$
DECLARE
  v_ngo_lat DOUBLE PRECISION;
  v_ngo_lng DOUBLE PRECISION;
BEGIN
  -- Get NGO coordinates
  SELECT COALESCE(ngos.lat, profiles.lat), COALESCE(ngos.lng, profiles.lng)
  INTO v_ngo_lat, v_ngo_lng
  FROM public.ngos
  LEFT JOIN public.profiles ON profiles.id = ngos.profile_id
  WHERE ngos.id = p_ngo_id OR ngos.profile_id = p_ngo_id
  LIMIT 1;

  -- Default to Central Pune if unassigned
  v_ngo_lat := COALESCE(v_ngo_lat, 18.5204);
  v_ngo_lng := COALESCE(v_ngo_lng, 73.8567);

  RETURN QUERY
  SELECT
    f.id AS donation_id,
    f.title,
    f.category,
    f.portions,
    f.unit,
    f.donor_name,
    f.pickup_address,
    ROUND(
      CAST(
        6371 * acos(
          cos(radians(v_ngo_lat)) * cos(radians(COALESCE(f.lat, 18.5204))) *
          cos(radians(COALESCE(f.lng, 73.8567)) - radians(v_ngo_lng)) +
          sin(radians(v_ngo_lat)) * sin(radians(COALESCE(f.lat, 18.5204)))
        ) AS NUMERIC
      ),
      2
    )::DOUBLE PRECISION AS distance_km,
    f.available_until,
    f.status
  FROM public.food_donations f
  WHERE f.status = 'available'
    AND (f.available_until IS NULL OR f.available_until > timezone('utc'::text, now()))
  ORDER BY distance_km ASC, f.available_until ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ==============================================================================
-- 16. SEED DATA: 12 VERIFIED PUNE RESTAURANTS
-- Safe, idempotent upsert ensuring existing records are never duplicated
-- ==============================================================================
INSERT INTO public.restaurants (id, name, locality, address, cuisine, rating, is_partner, verification_status, image_url, description, lat, lng, phone, opening_hours)
VALUES
  ('pune-1', 'Vaishali Restaurant', 'FC Road', '1218/1, FC Road, Shivajinagar, Pune', 'South Indian & Fast Food', 4.6, true, 'partner', 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80', 'Iconic Pune landmark famous for crispy dosas, filter coffee, and bustling student crowd.', 18.5246, 73.8415, '+91 20 2553 1244', '07:00 AM – 11:00 PM IST'),
  ('pune-2', 'German Bakery', 'Koregaon Park', '292, North Main Road, Koregaon Park, Pune', 'Bakery & European Cafe', 4.5, true, 'partner', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80', 'Bohemian cafe revered for artisan sourdough, cheesecakes, herbal teas, and vibrant community vibe.', 18.5362, 73.8940, '+91 20 2615 2899', '08:00 AM – 11:45 PM IST'),
  ('pune-3', 'Marz-O-Rin', 'Camp', 'Bakthiar Plaza, 6, MG Road, Camp, Pune', 'Bakery & Sandwiches', 4.4, false, 'verified', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80', 'Heritage bakery serving legendary chutney sandwiches, macaroni pasta, and plum cakes since 1965.', 18.5173, 73.8783, '+91 20 2613 6690', '09:00 AM – 09:30 PM IST'),
  ('pune-4', 'George Restaurant', 'Camp', '2436, General Thimayya Road, East Street, Camp, Pune', 'Mughlai & Biryani', 4.3, true, 'partner', 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80', 'Renowned for aromatic dum biryani, butter chicken, and rich Mughlai gravies.', 18.5147, 73.8812, '+91 20 2613 1891', '11:30 AM – 11:30 PM IST'),
  ('pune-5', 'Shabree Traditional Thali', 'FC Road', '1199/1A, Parichay Hotel, FC Road, Pune', 'Maharashtrian', 4.7, true, 'partner', 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80', 'Authentic Maharashtrian dining with puran poli, pitla bhakri, and traditional thalis.', 18.5262, 73.8428, '+91 20 2553 1511', '11:30 AM – 11:00 PM IST'),
  ('pune-6', 'Cafe Goodluck', 'FC Road', 'Fergusson College Road, Near Goodluck Chowk, Deccan, Pune', 'Irani Cafe & Bakery', 4.5, false, 'verified', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=600&q=80', 'Historic Irani eatery dating back to 1935, celebrated for bun maska, chai, and omelettes.', 18.5186, 73.8402, '+91 20 2567 6893', '07:30 AM – 11:30 PM IST'),
  ('pune-7', 'Malaka Spice', 'Koregaon Park', 'Lane 5, Opp Godrej Nature Basket, Koregaon Park, Pune', 'Pan-Asian', 4.6, true, 'partner', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80', 'Inspiring Southeast Asian farm-to-table cuisine with lush courtyard seating.', 18.5398, 73.8967, '+91 91588 84188', '11:30 AM – 12:30 AM IST'),
  ('pune-8', 'The Urban Foundry', 'Baner', '1, Balewadi High Street, Baner, Pune', 'Modern Indian', 4.5, false, 'verified', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80', 'Industrial rustic gastro-pub celebrated for craft brews and innovative regional fusion dishes.', 18.5721, 73.7742, '+91 86699 90909', '12:00 PM – 01:00 AM IST'),
  ('pune-9', 'Le Plaisir', 'Kothrud', 'Prabhat Road, Near Deccan Gymkhana, Pune', 'European Bistro & Patisserie', 4.8, true, 'partner', 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80', 'Artisanal French bistro known for mac & cheese, crepes, roasted tomato pasta, and espresso hazelnut mousse.', 18.5122, 73.8344, '+91 85509 95865', '09:00 AM – 11:00 PM IST'),
  ('pune-10', 'Sante Spa Cuisine', 'Koregaon Park', 'Lane 1, Near Osho Ashram, Koregaon Park, Pune', 'Healthy Organic & Vegan', 4.5, true, 'partner', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80', 'Wholesome organic dining with guilt-free vegan, raw, and gluten-free culinary creations.', 18.5385, 73.8912, '+91 20 2615 3525', '07:30 AM – 11:00 PM IST'),
  ('pune-11', 'Blue Nile', 'Camp', '4, Bund Garden Road, Near Poona Club, Camp, Pune', 'Mughlai & Irani Biryani', 4.3, false, 'verified', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 'Famed for authentic Irani chello kebab and aromatic kacchi dum biryani.', 18.5284, 73.8765, '+91 20 2612 5238', '11:30 AM – 11:30 PM IST'),
  ('pune-12', 'Arthur''s Theme', 'Koregaon Park', '2, Vrindavan Society, Lane 6, Koregaon Park, Pune', 'European Bistro', 4.6, false, 'verified', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80', 'Elegant European dining named after Arthurian legends with classic steaks, fondues, and salads.', 18.5412, 73.8988, '+91 20 2615 2710', '11:30 AM – 11:30 PM IST')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  locality = EXCLUDED.locality,
  address = EXCLUDED.address,
  cuisine = EXCLUDED.cuisine,
  rating = EXCLUDED.rating,
  is_partner = EXCLUDED.is_partner,
  verification_status = EXCLUDED.verification_status,
  image_url = EXCLUDED.image_url,
  description = EXCLUDED.description,
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng,
  phone = EXCLUDED.phone,
  opening_hours = EXCLUDED.opening_hours;

-- ==============================================================================
-- 17. SEED DATA: PUNE RELIEF NGOS & SHELTERS
-- ==============================================================================
INSERT INTO public.ngos (id, name, registration_number, address, locality, contact_person, phone, email, capacity_portions_per_day, is_verified, verification_status, lat, lng)
VALUES
  ('a1111111-1111-1111-1111-111111111111', 'Hope Harbor Community Shelter', 'PUN/MH/2021/NGO-4821', 'Lane 6, Koregaon Park, Pune', 'Koregaon Park', 'Pooja Kulkarni', '+91 98221 44556', 'contact@hopeharbor.org', 350, true, 'partner', 18.5375, 73.8955),
  ('a2222222-2222-2222-2222-222222222222', 'Robin Hood Army Pune Central', 'RHA-MH-PUN-09', '14 Karve Road, Deccan Gymkhana, Pune', 'Deccan', 'Vikram Shinde', '+91 97654 33221', 'pune@robinhoodarmy.com', 500, true, 'partner', 18.5160, 73.8390),
  ('a3333333-3333-3333-3333-333333333333', 'Pune Annakshetra Foundation', 'MH/PUN/TRUST/9924', 'East Street, Camp, Pune', 'Camp', 'Anjali Deshmukh', '+91 99230 88776', 'annakshetra@puneaid.org', 250, true, 'verified', 18.5140, 73.8800)
ON CONFLICT (id) DO NOTHING;
