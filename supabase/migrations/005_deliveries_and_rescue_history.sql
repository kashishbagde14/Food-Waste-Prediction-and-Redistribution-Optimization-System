-- ==============================================================================
-- FEEDFORWARD SUPABASE MIGRATION 005
-- Delivery Lifecycle Workflow & Rescue History Schema
-- ==============================================================================

-- 1. ADD WORKFLOW AND HISTORY COLUMNS TO FOOD_DONATIONS
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS pickup_scheduled_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS courier_name TEXT DEFAULT 'Rohan Shinde';
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS courier_phone TEXT DEFAULT '+91 98220 12345';
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS courier_vehicle TEXT DEFAULT 'Ather 450X Green EV';
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS delivery_code TEXT;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS temperature_verified TEXT DEFAULT 'Insulated Thermal Box (68°C)';

-- 2. UPDATE STATUS CHECK CONSTRAINTS ON FOOD_DONATIONS TO SUPPORT FULL WORKFLOW
DO $$
BEGIN
  -- Drop existing status check constraint if present
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'food_donations_status_check'
  ) THEN
    ALTER TABLE public.food_donations DROP CONSTRAINT food_donations_status_check;
  END IF;
  
  -- Add comprehensive workflow status check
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
      'courier_dispatched',
      'picked_up',
      'in_transit',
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

-- 3. UPDATE STATUS CHECK ON DELIVERIES TABLE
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
      'courier_dispatched',
      'picked_up',
      'in_transit',
      'delivered',
      'completed',
      'cancelled',
      'failed'
    ));
END $$;

-- 4. ENSURE RLS PERMITS NGOS TO QUERY AND UPDATE THEIR OWN CLAIMS & DELIVERIES
DROP POLICY IF EXISTS "NGOs can view own claimed donations" ON public.food_donations;
CREATE POLICY "NGOs can view own claimed donations"
  ON public.food_donations FOR SELECT
  USING (
    status = 'available'
    OR claimed_by_ngo_id = auth.uid()
    OR auth.role() = 'authenticated'
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "NGOs can update own active deliveries" ON public.food_donations;
CREATE POLICY "NGOs can update own active deliveries"
  ON public.food_donations FOR UPDATE
  USING (
    claimed_by_ngo_id = auth.uid()
    OR (status = 'available' AND auth.role() = 'authenticated')
    OR public.is_admin()
  )
  WITH CHECK (
    claimed_by_ngo_id = auth.uid()
    OR public.is_admin()
  );

-- 5. SEED INITIAL ACTIVE DELIVERIES & RESCUE HISTORY FOR PUNE PARTNERS (IDEMPOTENT)
DO $$
DECLARE
  v_active_count INTEGER;
  v_history_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_active_count
  FROM public.food_donations
  WHERE status IN ('matched', 'confirmed', 'pickup_scheduled', 'courier_dispatched', 'in_transit');

  -- Seed Active Deliveries if none exist
  IF v_active_count = 0 THEN
    -- Active Delivery 1: In Transit from German Bakery
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-2', 'German Bakery',
      'Organic Sourdough Breads & Whole Wheat Focaccia',
      'Bakery items', 45, 'meals',
      ARRAY['Vegetarian', 'Vegan']::TEXT[], ARRAY['Gluten']::TEXT[],
      'Sealed packaged food', 'Dry food',
      'Fresh artisanal bakery batch. Sealed in paper bags, in transit via Ather EV courier.',
      '292, North Main Road, Koregaon Park, Pune', 18.5362, 73.8940,
      now() - interval '2 hours', now() + interval '4 hours', 'In 4h',
      'in_transit', now() - interval '40 minutes', now() - interval '15 minutes',
      'Rohan Shinde', '+91 98220 12345', 'Ather 450X Green EV', 'FF-PU-7741', 'Ambient dry seal intact',
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80'
    );

    -- Active Delivery 2: Pickup Scheduled from Vaishali Restaurant
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-1', 'Vaishali Restaurant',
      'Steamed Idli, Sambhar & Coconut Chutney Pods',
      'Cooked meals', 60, 'meals',
      ARRAY['Vegetarian', 'Jain food']::TEXT[], ARRAY[]::TEXT[],
      'Freshly prepared food', 'Refrigerated or hot-holding',
      'Fresh South Indian breakfast surplus. Courier arriving at kitchen bay in 10 minutes.',
      '1218/1, FC Road, Shivajinagar, Pune', 18.5246, 73.8415,
      now() - interval '1 hour', now() + interval '3 hours', 'In 3h',
      'pickup_scheduled', now() - interval '20 minutes', now() + interval '10 minutes',
      'Sachin Patil', '+91 98221 44556', 'Bajaj Chetak EV', 'FF-PU-3329', 'Thermal hot holding unit (65°C)',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80'
    );

    -- Active Delivery 3: Courier Dispatched from Malaka Spice
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-7', 'Malaka Spice',
      'Steamed Jasmine Rice & Tofu Vegetable Stir-Fry',
      'Cooked meals', 50, 'meals',
      ARRAY['Vegetarian', 'Vegan']::TEXT[], ARRAY['Soy']::TEXT[],
      'Properly packed food', 'Refrigerated food',
      'Farm-to-table vegetable stir fry. Driver dispatched to Koregaon Park lane 5.',
      'Lane 5, Opp Godrej Nature Basket, Koregaon Park, Pune', 18.5398, 73.8967,
      now() - interval '45 minutes', now() + interval '2 hours 30 minutes', 'In 2h 30m',
      'courier_dispatched', now() - interval '15 minutes', now() + interval '5 minutes',
      'Vikas Kadam', '+91 98223 88990', 'Ather 450X Green EV', 'FF-PU-5512', 'Insulated thermal pouch active',
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80'
    );
  END IF;

  SELECT COUNT(*) INTO v_history_count
  FROM public.food_donations
  WHERE status IN ('delivered', 'completed', 'cancelled', 'rejected');

  -- Seed Rescue History if none exist
  IF v_history_count = 0 THEN
    -- Historical 1: Successfully Delivered from Sante Spa Cuisine
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at, delivered_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-10', 'Sante Spa Cuisine',
      'Organic Quinoa Salad & Roasted Vegetable Bowls',
      'Cooked meals', 40, 'meals',
      ARRAY['Vegetarian', 'Vegan']::TEXT[], ARRAY[]::TEXT[],
      'Properly packed food', 'Refrigerated food',
      'Delivered cleanly to child shelter dinner shift. Verified 100% consumption.',
      'Lane 1, Near Osho Ashram, Koregaon Park, Pune', 18.5385, 73.8912,
      now() - interval '1 day 4 hours', now() - interval '1 day', 'Completed',
      'delivered', now() - interval '1 day 3 hours', now() - interval '1 day 2 hours', now() - interval '1 day 1 hour',
      'Rohan Shinde', '+91 98220 12345', 'Ather 450X Green EV', 'FF-PU-9910', 'Temperature verified at delivery (4°C)',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80'
    );

    -- Historical 2: Successfully Delivered from Shabree Traditional Thali
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at, delivered_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-5', 'Shabree Traditional Thali',
      'Maharashtrian Pithla, Bhakri & Dal Khichdi Trays',
      'Cooked meals', 80, 'meals',
      ARRAY['Vegetarian', 'Jain food']::TEXT[], ARRAY[]::TEXT[],
      'Freshly prepared food', 'Refrigerated or hot-holding',
      'Delivered hot to community shelter. Fed 80 residents with wholesome regional meals.',
      '1199/1A, Parichay Hotel, FC Road, Pune', 18.5262, 73.8428,
      now() - interval '2 days 6 hours', now() - interval '2 days 2 hours', 'Completed',
      'delivered', now() - interval '2 days 5 hours', now() - interval '2 days 4 hours', now() - interval '2 days 3 hours',
      'Amit Shinde', '+91 98224 11223', 'Ather 450X Green EV', 'FF-PU-4418', 'Thermal holding intact (68°C)',
      'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80'
    );

    -- Historical 3: Successfully Delivered from Marz-O-Rin
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, pickup_scheduled_at, delivered_at,
      courier_name, courier_phone, courier_vehicle, delivery_code, temperature_verified,
      image_url
    ) VALUES (
      'pune-3', 'Marz-O-Rin',
      'Heritage Chutney Sandwiches & Macaroni Trays',
      'Packaged food', 50, 'meals',
      ARRAY['Vegetarian']::TEXT[], ARRAY['Dairy', 'Gluten']::TEXT[],
      'Sealed packaged food', 'Refrigerated food',
      'Individual sandwich packs distributed to evening youth study program.',
      'Bakthiar Plaza, 6, MG Road, Camp, Pune', 18.5173, 73.8783,
      now() - interval '4 days', now() - interval '3 days 20 hours', 'Completed',
      'delivered', now() - interval '4 days', now() - interval '3 days 22 hours', now() - interval '3 days 21 hours',
      'Rahul More', '+91 98225 66778', 'Ola S1 Pro EV', 'FF-PU-1205', 'Ambient freshness verified',
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80'
    );

    -- Historical 4: Cancelled Claim from The Urban Foundry
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window,
      status, claimed_at, cancellation_reason,
      courier_name, delivery_code,
      image_url
    ) VALUES (
      'pune-8', 'The Urban Foundry',
      'Soya Chaap Gravy & Jeera Rice Bins',
      'Cooked meals', 35, 'meals',
      ARRAY['Vegetarian']::TEXT[], ARRAY['Soy']::TEXT[],
      'Properly packed food', 'Refrigerated food',
      'Batch cancelled due to extreme rain obstruction on Baner highway.',
      '1, Balewadi High Street, Baner, Pune', 18.5721, 73.7742,
      now() - interval '6 days', now() - interval '5 days 20 hours', 'Cancelled',
      'cancelled', now() - interval '6 days', 'Heavy monsoon flooding in Baner route; shelter staff rescheduled.',
      'Unassigned', 'FF-PU-0081',
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80'
    );
  END IF;
END $$;
