-- ==============================================================================
-- FEEDFORWARD SUPABASE MIGRATION 007
-- Complete Delivery Partner Ecosystem, 10-Stage Tracking, & Handover Reviews
-- ==============================================================================

-- 1. CREATE TABLE: delivery_partners
-- Comprehensive logistics profile for verified couriers and EV riders
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  vehicle_type TEXT DEFAULT 'escooter' CHECK (vehicle_type IN ('ebicycle', 'escooter', 'bicycle', 'other')),
  vehicle_number TEXT DEFAULT '',
  delivery_capacity_kg NUMERIC(6,2) DEFAULT 25.0,
  preferred_area TEXT DEFAULT 'Pune Central',
  availability_status TEXT DEFAULT 'available' CHECK (availability_status IN ('online', 'offline', 'available', 'delivering', 'paused')),
  verification_status TEXT DEFAULT 'verified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  is_verified BOOLEAN DEFAULT true,
  current_lat DOUBLE PRECISION,
  current_lng DOUBLE PRECISION,
  last_location_update TIMESTAMPTZ,
  total_deliveries_completed INTEGER DEFAULT 0,
  total_distance_km NUMERIC(8,2) DEFAULT 0,
  total_meals_delivered INTEGER DEFAULT 0,
  rating NUMERIC(3,2) DEFAULT 5.0,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. EXTEND DELIVERIES TABLE WITH REAL-TIME STAGES & TELEMETRY
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT 'courier_assigned';
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS route_distance_km NUMERIC(6,2);
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS estimated_duration_mins INTEGER;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS feasibility_score INTEGER;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS freshness_status TEXT DEFAULT 'Good';
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS delivery_code TEXT;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS partner_accepted_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS arrived_pickup_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS pickup_confirmed_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS departed_pickup_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS arrived_dropoff_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS handover_confirmed_at TIMESTAMPTZ;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS ngo_rating INTEGER;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS ngo_feedback TEXT;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS partner_rating INTEGER;
ALTER TABLE public.deliveries ADD COLUMN IF NOT EXISTS partner_feedback TEXT;

-- 3. CREATE TABLE: delivery_status_history
-- 10-stage historical ledger tracking each milestone with timestamp and location
CREATE TABLE IF NOT EXISTS public.delivery_status_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID REFERENCES public.deliveries(id) ON DELETE CASCADE,
  donation_id UUID REFERENCES public.food_donations(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,
  stage_label TEXT NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. CREATE TABLE: delivery_rejections
-- Records courier rejections so requests are removed from their feed without canceling NGO claim
CREATE TABLE IF NOT EXISTS public.delivery_rejections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  courier_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  donation_id UUID REFERENCES public.food_donations(id) ON DELETE CASCADE NOT NULL,
  reason TEXT DEFAULT 'Distance or capacity mismatch',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(courier_id, donation_id)
);

-- 5. CREATE TABLE: delivery_reviews
-- Formal rating & feedback upon completed rescue handover
CREATE TABLE IF NOT EXISTS public.delivery_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  donation_id UUID REFERENCES public.food_donations(id) ON DELETE CASCADE NOT NULL,
  delivery_id UUID REFERENCES public.deliveries(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  reviewer_role TEXT NOT NULL CHECK (reviewer_role IN ('ngo', 'courier', 'restaurant')),
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  food_quality_rating INTEGER CHECK (food_quality_rating BETWEEN 1 AND 5),
  punctuality_rating INTEGER CHECK (punctuality_rating BETWEEN 1 AND 5),
  packaging_rating INTEGER CHECK (packaging_rating BETWEEN 1 AND 5),
  overall_rating INTEGER CHECK (overall_rating BETWEEN 1 AND 5) NOT NULL,
  feedback_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. EXTEND FOOD_DONATIONS STATUS CHECK CONSTRAINT TO SUPPORT ALL 10 STAGES
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'food_donations_status_check'
  ) THEN
    ALTER TABLE public.food_donations DROP CONSTRAINT food_donations_status_check;
  END IF;

  ALTER TABLE public.food_donations ADD CONSTRAINT food_donations_status_check
    CHECK (status IN (
      'available',
      'claim_submitted',
      'awaiting_confirmation',
      'matched',
      'confirmed',
      'pickup_scheduled',
      'assigned',
      'courier_assigned',
      'heading_to_pickup',
      'arrived_at_pickup',
      'picked_up',
      'departed_pickup',
      'in_transit',
      'approaching_dropoff',
      'arrived_at_dropoff',
      'handover_confirmed',
      'delivered',
      'completed',
      'collected',
      'rejected',
      'cancelled',
      'pickup_failed',
      'delivery_failed',
      'expired'
    ));
END $$;

-- 7. EXTEND DELIVERIES STATUS CHECK CONSTRAINT
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'deliveries_status_check'
  ) THEN
    ALTER TABLE public.deliveries DROP CONSTRAINT deliveries_status_check;
  END IF;

  ALTER TABLE public.deliveries ADD CONSTRAINT deliveries_status_check
    CHECK (status IN (
      'pending',
      'assigned',
      'courier_assigned',
      'heading_to_pickup',
      'arrived_at_pickup',
      'picked_up',
      'departed_pickup',
      'in_transit',
      'approaching_dropoff',
      'arrived_at_dropoff',
      'handover_confirmed',
      'delivered',
      'completed',
      'cancelled',
      'failed'
    ));
END $$;

-- 8. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_delivery_partners_profile ON public.delivery_partners(profile_id);
CREATE INDEX IF NOT EXISTS idx_delivery_partners_availability ON public.delivery_partners(availability_status);
CREATE INDEX IF NOT EXISTS idx_deliveries_stage ON public.deliveries(stage);
CREATE INDEX IF NOT EXISTS idx_status_history_delivery ON public.delivery_status_history(delivery_id);
CREATE INDEX IF NOT EXISTS idx_status_history_donation ON public.delivery_status_history(donation_id);
CREATE INDEX IF NOT EXISTS idx_rejections_courier ON public.delivery_rejections(courier_id);
CREATE INDEX IF NOT EXISTS idx_reviews_donation ON public.delivery_reviews(donation_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON public.delivery_reviews(reviewer_id);

-- 9. ROW LEVEL SECURITY POLICIES
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_rejections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_reviews ENABLE ROW LEVEL SECURITY;

-- Delivery partners policies
DROP POLICY IF EXISTS "Public can view active delivery partners" ON public.delivery_partners;
CREATE POLICY "Public can view active delivery partners"
  ON public.delivery_partners FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Delivery partners can manage own profile" ON public.delivery_partners;
CREATE POLICY "Delivery partners can manage own profile"
  ON public.delivery_partners FOR ALL
  USING (auth.uid() = profile_id)
  WITH CHECK (auth.uid() = profile_id);

-- Status history policies
DROP POLICY IF EXISTS "Authenticated users can view status history" ON public.delivery_status_history;
CREATE POLICY "Authenticated users can view status history"
  ON public.delivery_status_history FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Couriers and actors can insert status history" ON public.delivery_status_history;
CREATE POLICY "Couriers and actors can insert status history"
  ON public.delivery_status_history FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Rejections policies
DROP POLICY IF EXISTS "Couriers can manage own rejections" ON public.delivery_rejections;
CREATE POLICY "Couriers can manage own rejections"
  ON public.delivery_rejections FOR ALL
  USING (auth.uid() = courier_id)
  WITH CHECK (auth.uid() = courier_id);

-- Reviews policies
DROP POLICY IF EXISTS "Users can view reviews" ON public.delivery_reviews;
CREATE POLICY "Users can view reviews"
  ON public.delivery_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can submit reviews" ON public.delivery_reviews;
CREATE POLICY "Authenticated users can submit reviews"
  ON public.delivery_reviews FOR INSERT
  WITH CHECK (auth.uid() = reviewer_id);
