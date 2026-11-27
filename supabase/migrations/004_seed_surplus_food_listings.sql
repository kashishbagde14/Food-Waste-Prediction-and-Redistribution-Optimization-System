-- ==============================================================================
-- FEEDFORWARD SUPABASE MIGRATION 004
-- Surplus Food Schema Enhancements & Pune Restaurant Surplus Listings
-- ==============================================================================

-- 1. ADD EXTENDED COLUMNS TO FOOD_DONATIONS
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS restaurant_id TEXT;
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS allergen_tags TEXT[] DEFAULT '{}'::TEXT[];
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS packaging_type TEXT DEFAULT 'Properly packed food';
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS storage_requirement TEXT DEFAULT 'Refrigerated food';
ALTER TABLE public.food_donations ADD COLUMN IF NOT EXISTS description TEXT;

-- 2. ENSURE DONOR_ID CAN BE NULLABLE FOR RESTAURANT DIRECT PARTNER LISTINGS
ALTER TABLE public.food_donations ALTER COLUMN donor_id DROP NOT NULL;

-- 3. ENSURE NGOS CAN CLAIM AVAILABLE FOOD IN RLS
DROP POLICY IF EXISTS "NGOs can claim available food donations" ON public.food_donations;
CREATE POLICY "NGOs can claim available food donations"
  ON public.food_donations FOR UPDATE
  USING (
    status = 'available'
    OR claimed_by_ngo_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    claimed_by_ngo_id = auth.uid()
    OR public.is_admin()
  );

-- 4. INSERT REALISTIC PUNE RESTAURANT SURPLUS FOOD LISTINGS (ONLY IF CURRENTLY 0 AVAILABLE)
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM public.food_donations WHERE status = 'available';
  
  IF v_count = 0 THEN
    -- A. Vaishali Restaurant (FC Road)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-1', 'Vaishali Restaurant',
      'South Indian Steamed Idli, Medu Vada & Sambar',
      'Cooked meals', 65, 'meals',
      ARRAY['Vegetarian', 'Jain food']::TEXT[],
      ARRAY[]::TEXT[],
      'Properly packed food', 'Refrigerated or hot-holding',
      'Fresh lunch surplus prepared in hygienic commercial kitchen. Packed in thermal containers.',
      '1218/1, FC Road, Shivajinagar, Pune', 18.5246, 73.8415,
      now() - interval '1 hour', now() + interval '3 hours 30 minutes', 'In 3h 30m', 'available',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80'
    );

    -- B. German Bakery (Koregaon Park)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-2', 'German Bakery',
      'Artisan Sourdough Loaves & Butter Croissants',
      'Bakery items', 40, 'packets',
      ARRAY['Vegetarian', 'Vegan']::TEXT[],
      ARRAY['Gluten']::TEXT[],
      'Sealed packaged food', 'Dry food',
      'Fresh evening bakery batch. Baked this morning with organic flour, sealed in kraft bags.',
      '292, North Main Road, Koregaon Park, Pune', 18.5362, 73.8940,
      now() - interval '2 hours', now() + interval '6 hours', 'In 6h 00m', 'available',
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80'
    );

    -- C. Malaka Spice (Koregaon Park)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-7', 'Malaka Spice',
      'Fragrant Jasmine Rice & Tofu Vegetable Stir-Fry',
      'Cooked meals', 50, 'meals',
      ARRAY['Vegetarian', 'Vegan', 'No onion/garlic']::TEXT[],
      ARRAY['Soy']::TEXT[],
      'Freshly prepared food', 'Refrigerated food',
      'Nutrient-dense farm-to-table lunch surplus. High protein vegetable wok.',
      'Lane 5, Opp Godrej Nature Basket, Koregaon Park, Pune', 18.5398, 73.8967,
      now() - interval '45 minutes', now() + interval '2 hours 15 minutes', 'In 2h 15m', 'available',
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80'
    );

    -- D. Sante Spa Cuisine (Koregaon Park)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-10', 'Sante Spa Cuisine',
      'Organic Quinoa Bowls & Roasted Vegetable Medley',
      'Cooked meals', 35, 'meals',
      ARRAY['Vegetarian', 'Vegan']::TEXT[],
      ARRAY[]::TEXT[],
      'Properly packed food', 'Refrigerated food',
      '100% organic wholesome wellness meals, rich in vitamins and dietary fibre.',
      'Lane 1, Near Osho Ashram, Koregaon Park, Pune', 18.5385, 73.8912,
      now() - interval '1 hour', now() + interval '4 hours', 'In 4h 00m', 'available',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80'
    );

    -- E. Marz-O-Rin (Camp)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-3', 'Marz-O-Rin',
      'Heritage Chutney Sandwiches & Macaroni Bake',
      'Packaged food', 55, 'meals',
      ARRAY['Vegetarian']::TEXT[],
      ARRAY['Dairy', 'Gluten']::TEXT[],
      'Sealed packaged food', 'Refrigerated food',
      'Freshly prepared classic sandwiches and baked macaroni trays wrapped individually.',
      'Bakthiar Plaza, 6, MG Road, Camp, Pune', 18.5173, 73.8783,
      now() - interval '1.5 hours', now() + interval '2 hours', 'In 2h 00m', 'available',
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80'
    );

    -- F. Shabree Traditional Thali (FC Road)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-5', 'Shabree Traditional Thali',
      'Maharashtrian Pithla, Bhakri & Dal Khichdi',
      'Cooked meals', 75, 'meals',
      ARRAY['Vegetarian', 'Jain food']::TEXT[],
      ARRAY[]::TEXT[],
      'Freshly prepared food', 'Refrigerated or hot-holding',
      'Traditional nutritious Maharashtrian dinner surplus. Wholesome grain and lentil meals.',
      '1199/1A, Parichay Hotel, FC Road, Pune', 18.5262, 73.8428,
      now() - interval '30 minutes', now() + interval '3 hours', 'In 3h 00m', 'available',
      'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=600&q=80'
    );

    -- G. The Urban Foundry (Baner)
    INSERT INTO public.food_donations (
      restaurant_id, donor_name, title, category, portions, unit,
      dietary_tags, allergen_tags, packaging_type, storage_requirement,
      description, pickup_address, lat, lng,
      prep_time, available_until, expiry_window, status,
      image_url
    ) VALUES (
      'pune-8', 'The Urban Foundry',
      'Soya Chaap Masala & Jeera Pulao',
      'Cooked meals', 45, 'meals',
      ARRAY['Vegetarian', 'High-Protein']::TEXT[],
      ARRAY['Soy']::TEXT[],
      'Properly packed food', 'Refrigerated food',
      'High protein vegetarian curry with rice, packed in aluminium catering containers.',
      '1, Balewadi High Street, Baner, Pune', 18.5721, 73.7742,
      now() - interval '1 hour', now() + interval '3 hours 45 minutes', 'In 3h 45m', 'available',
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80'
    );
  END IF;
END $$;
