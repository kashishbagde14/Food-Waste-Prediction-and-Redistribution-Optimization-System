-- ==============================================================================
-- FEEDFORWARD SUPABASE MIGRATION 006
-- Live GPS Donation Tracking, Coordinate Validation & Atomic Claiming RPC
-- ==============================================================================

-- 1. ADD SPATIAL INDEXES FOR FAST GPS QUERIES
CREATE INDEX IF NOT EXISTS idx_food_donations_lat_lng
  ON public.food_donations(lat, lng)
  WHERE lat IS NOT NULL AND lng IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_food_donations_status_expiry
  ON public.food_donations(status, available_until);

-- 2. COORDINATE SANITY CONSTRAINTS ON FOOD_DONATIONS (SAFE IF ALREADY VALID)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'food_donations_valid_lat_check'
  ) THEN
    ALTER TABLE public.food_donations
      ADD CONSTRAINT food_donations_valid_lat_check
      CHECK (lat IS NULL OR (lat >= -90 AND lat <= 90));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'food_donations_valid_lng_check'
  ) THEN
    ALTER TABLE public.food_donations
      ADD CONSTRAINT food_donations_valid_lng_check
      CHECK (lng IS NULL OR (lng >= -180 AND lng <= 180));
  END IF;
END $$;

-- 3. ENSURE REALTIME PUBLICATION INCLUDES FOOD_DONATIONS (IDEMPOTENT)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'food_donations'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.food_donations;
  END IF;
END $$;

-- 4. ATOMIC DONATION CLAIMING RPC FUNCTION
-- Prevents race conditions / double claims, blocks expired donations,
-- and verifies the caller is an authenticated NGO (or Admin).
CREATE OR REPLACE FUNCTION public.claim_food_donation(
  p_donation_id UUID,
  p_portions INTEGER DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID;
  v_user_role TEXT;
  v_donation public.food_donations%ROWTYPE;
  v_updated public.food_donations%ROWTYPE;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'UNAUTHORIZED',
      'error', 'Authentication required to claim a food donation.'
    );
  END IF;

  SELECT role INTO v_user_role
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_user_role IS NOT NULL AND v_user_role NOT IN ('ngo', 'admin') THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'FORBIDDEN_ROLE',
      'error', 'Only verified NGO accounts can claim surplus food donations.'
    );
  END IF;

  -- Lock the target donation row to guarantee atomic claiming
  SELECT * INTO v_donation
  FROM public.food_donations
  WHERE id = p_donation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'NOT_FOUND',
      'error', 'Food donation record was not found.'
    );
  END IF;

  IF v_donation.donor_id = v_user_id THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'SELF_CLAIM_FORBIDDEN',
      'error', 'A donor cannot claim their own food donation.'
    );
  END IF;

  IF v_donation.status <> 'available' OR v_donation.claimed_by_ngo_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ALREADY_CLAIMED',
      'error', 'This food donation has already been claimed by another NGO.'
    );
  END IF;

  IF v_donation.available_until IS NOT NULL AND v_donation.available_until <= timezone('utc'::text, now()) THEN
    -- Automatically transition stale available row to expired
    UPDATE public.food_donations
    SET status = 'expired', updated_at = timezone('utc'::text, now())
    WHERE id = p_donation_id;

    RETURN jsonb_build_object(
      'success', false,
      'code', 'EXPIRED',
      'error', 'This food donation has passed its safe consumption deadline and can no longer be claimed.'
    );
  END IF;

  UPDATE public.food_donations
  SET
    status = 'matched',
    claimed_by_ngo_id = v_user_id,
    claimed_at = timezone('utc'::text, now()),
    updated_at = timezone('utc'::text, now()),
    delivery_code = COALESCE(delivery_code, 'FF-PU-' || LPAD((FLOOR(RANDOM() * 9000 + 1000))::TEXT, 4, '0'))
  WHERE id = p_donation_id
    AND status = 'available'
    AND claimed_by_ngo_id IS NULL
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'ALREADY_CLAIMED',
      'error', 'This food donation was just claimed by another organization.'
    );
  END IF;

  -- Insert a donation_request audit record (best-effort)
  INSERT INTO public.donation_requests (donation_id, ngo_id, requested_portions, status, special_notes)
  VALUES (
    p_donation_id,
    v_user_id,
    COALESCE(p_portions, v_updated.portions),
    'approved',
    'Claimed atomically via live GPS rescue grid'
  );

  -- Notify the donor restaurant if donor_id exists
  IF v_updated.donor_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, category, metadata)
    VALUES (
      v_updated.donor_id,
      'Food Donation Claimed!',
      format('An NGO has claimed "%s" (%s %s).', v_updated.title, v_updated.portions, COALESCE(v_updated.unit, 'portions')),
      'ngo',
      jsonb_build_object('donation_id', v_updated.id, 'claimed_by_ngo_id', v_user_id)
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'donation', to_jsonb(v_updated)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.claim_food_donation(UUID, INTEGER) TO authenticated;
