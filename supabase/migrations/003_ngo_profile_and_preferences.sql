-- ==============================================================================
-- FEEDFORWARD SUPABASE MIGRATION 003
-- Comprehensive NGO Organization Profile & Food Preferences Schema
-- ==============================================================================

-- 1. ADD EXTENDED PROFILE COLUMNS TO PUBLIC.NGOS SAFELY
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS cover_image_url TEXT;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS mission TEXT;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS vision TEXT;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS established_year INTEGER;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS beneficiaries_served INTEGER DEFAULT 250;
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS areas_served TEXT DEFAULT 'Pune Urban, Shivajinagar, Koregaon Park';
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS main_activities TEXT DEFAULT 'Daily Food Redistribution, Community Annadanam, Slum Relief';
ALTER TABLE public.ngos ADD COLUMN IF NOT EXISTS operating_hours TEXT DEFAULT '08:00 AM - 09:00 PM';

-- 2. CREATE DEDICATED TABLE FOR NGO FOOD PREFERENCES
CREATE TABLE IF NOT EXISTS public.ngo_food_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ngo_id UUID REFERENCES public.ngos(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- A. Accepted Food Categories
  accepted_categories TEXT[] DEFAULT ARRAY['Cooked meals', 'Packaged food', 'Bakery items']::TEXT[],
  
  -- B. Dietary Preferences
  dietary_preferences TEXT[] DEFAULT ARRAY['Vegetarian', 'Vegan']::TEXT[],
  
  -- C. Food Restrictions
  food_restrictions TEXT DEFAULT '',
  
  -- D. Allergen Restrictions
  allergen_restrictions TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- E. Food Quality and Packaging
  food_quality_packaging TEXT[] DEFAULT ARRAY['Freshly prepared food', 'Properly packed food']::TEXT[],
  
  -- F. Quantity Capacity
  min_quantity_portions INTEGER DEFAULT 15,
  max_quantity_portions INTEGER DEFAULT 500,
  preferred_unit TEXT DEFAULT 'meals',
  
  -- G. Beneficiary Capacity
  beneficiaries_count INTEGER DEFAULT 200,
  daily_food_requirement_portions INTEGER DEFAULT 250,
  
  -- H. Pickup Preferences
  max_pickup_distance_km NUMERIC(5,2) DEFAULT 10.0,
  can_arrange_pickup BOOLEAN DEFAULT false,
  requires_delivery_assistance BOOLEAN DEFAULT true,
  
  -- I. Storage Capacity
  storage_capacity_description TEXT DEFAULT 'Refrigeration unit and cold storage pantry',
  has_refrigeration BOOLEAN DEFAULT true,
  storage_type TEXT DEFAULT 'Cold room & dry storage',
  
  -- J. Pickup Availability
  available_days TEXT[] DEFAULT ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']::TEXT[],
  operating_hours TEXT DEFAULT '08:00 AM - 09:00 PM',
  special_notes TEXT DEFAULT '',
  
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  
  CONSTRAINT ngo_food_preferences_ngo_id_key UNIQUE (ngo_id)
);

-- 3. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.ngo_food_preferences ENABLE ROW LEVEL SECURITY;

-- 4. ROW LEVEL SECURITY POLICIES FOR NGO FOOD PREFERENCES
-- Anyone (authenticated or public) can view preferences (needed for restaurant smart matching & Pune rescue grid)
DROP POLICY IF EXISTS "Public can view ngo food preferences" ON public.ngo_food_preferences;
CREATE POLICY "Public can view ngo food preferences"
  ON public.ngo_food_preferences FOR SELECT
  USING (true);

-- Authenticated NGO representative can insert their preferences
DROP POLICY IF EXISTS "NGO representatives can insert food preferences" ON public.ngo_food_preferences;
CREATE POLICY "NGO representatives can insert food preferences"
  ON public.ngo_food_preferences FOR INSERT
  WITH CHECK (
    auth.uid() = profile_id
    OR EXISTS (
      SELECT 1 FROM public.ngos
      WHERE ngos.id = ngo_id AND ngos.profile_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Authenticated NGO representative can update their preferences
DROP POLICY IF EXISTS "NGO representatives can update food preferences" ON public.ngo_food_preferences;
CREATE POLICY "NGO representatives can update food preferences"
  ON public.ngo_food_preferences FOR UPDATE
  USING (
    auth.uid() = profile_id
    OR EXISTS (
      SELECT 1 FROM public.ngos
      WHERE ngos.id = ngo_id AND ngos.profile_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    auth.uid() = profile_id
    OR EXISTS (
      SELECT 1 FROM public.ngos
      WHERE ngos.id = ngo_id AND ngos.profile_id = auth.uid()
    )
    OR public.is_admin()
  );

-- 5. POLICIES TO ALLOW REGISTERED NGOS TO CLAIM OR UPDATE THEIR NGO ROW
-- Allows linking an existing Pune NGO record when logged in if profile_id is unlinked
DROP POLICY IF EXISTS "NGO users can claim or update their profile" ON public.ngos;
CREATE POLICY "NGO users can claim or update their profile"
  ON public.ngos FOR UPDATE
  USING (
    profile_id = auth.uid()
    OR (profile_id IS NULL AND auth.role() = 'authenticated')
    OR public.is_admin()
  )
  WITH CHECK (
    profile_id = auth.uid()
    OR public.is_admin()
  );

-- 6. POPULATE INITIAL DEFAULT PREFERENCES FOR SEED NGOS
INSERT INTO public.ngo_food_preferences (
  ngo_id,
  accepted_categories,
  dietary_preferences,
  food_restrictions,
  allergen_restrictions,
  food_quality_packaging,
  min_quantity_portions,
  max_quantity_portions,
  preferred_unit,
  beneficiaries_count,
  daily_food_requirement_portions,
  max_pickup_distance_km,
  can_arrange_pickup,
  requires_delivery_assistance,
  storage_capacity_description,
  has_refrigeration,
  storage_type,
  available_days,
  operating_hours,
  special_notes
)
SELECT
  id,
  ARRAY['Cooked meals', 'Packaged food', 'Bakery items', 'Fruits']::TEXT[],
  ARRAY['Vegetarian', 'Vegan']::TEXT[],
  'No stale or unpackaged street food',
  ARRAY[]::TEXT[],
  ARRAY['Freshly prepared food', 'Properly packed food']::TEXT[],
  15,
  capacity_portions_per_day,
  'meals',
  capacity_portions_per_day,
  capacity_portions_per_day,
  12.0,
  false,
  true,
  'Commercial refrigeration unit (4°C) & thermal insulated hot boxes',
  true,
  'Cold room & dry storage',
  ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']::TEXT[],
  '08:00 AM - 09:00 PM',
  'Priority to lunch and dinner surplus distributions for child shelters'
FROM public.ngos
ON CONFLICT (ngo_id) DO NOTHING;
