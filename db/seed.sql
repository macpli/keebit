-- Keebit Seed Data: 5 default item_types + demo accounts & sample collections for documentation
-- Demo Credentials:
--   1) demo@keebit.local / keebit123
--   2) alex@keebit.local / keebit123

-- 1. Required 5 default item types (case-sensitive names matching lib/modelLoader.ts & lib/cameraConfig.ts)
INSERT INTO item_types (id, "userId", name, description, is_default)
VALUES
  ('bb6bc406-6431-4b93-96ee-41906aca6275', NULL, 'Keyboard', 'Complete custom mechanical keyboard build or kit', TRUE),
  ('d0fa9f3b-12b4-4c14-a9b5-92cb004e0d74', NULL, 'Switch', 'Mechanical keyboard switches (linear, tactile, clicky)', TRUE),
  ('3a2f0f70-9c1d-4d6e-8c1a-100000000003', NULL, 'PCB', 'Printed circuit board (hot-swap or solder)', TRUE),
  ('3a2f0f70-9c1d-4d6e-8c1a-100000000004', NULL, 'Plate', 'Switch mounting plate (aluminum, polycarbonate, FR4, brass)', TRUE),
  ('3a2f0f70-9c1d-4d6e-8c1a-100000000005', NULL, 'Stabilizers', 'Screw-in or plate-mount stabilizers for long keys', TRUE)
ON CONFLICT DO NOTHING;

-- 2. Demo users (trigger automatically creates user_details rows)
INSERT INTO users (name, email, username, password)
VALUES
  ('Demo Builder', 'demo@keebit.local', 'demo_builder', crypt('keebit123', gen_salt('bf', 10))),
  ('Alex Keebs', 'alex@keebit.local', 'alex_keebs', crypt('keebit123', gen_salt('bf', 10)))
ON CONFLICT (email) DO NOTHING;

-- Populate rich user_details for demo accounts
UPDATE user_details
SET
  bio = 'Custom mechanical keyboard enthusiast cataloging daily drivers, tactile switches, and gasket-mount builds.',
  location = 'Warsaw, PL',
  website = 'https://keebit.local',
  keyboard_preferences = ARRAY['Gasket Mount', 'Hot-Swap', 'PBT Keycaps', 'Thocky Sound'],
  switch_preference = 'Tactile',
  layout_preference = '65%'
WHERE user_id = (SELECT id FROM users WHERE email = 'demo@keebit.local');

UPDATE user_details
SET
  bio = 'TKL collector & switch modder. Testing every linear switch under the sun.',
  location = 'Krakow, PL',
  website = 'https://github.com/macpli/keebit',
  keyboard_preferences = ARRAY['Top Mount', 'Aluminum Case', 'GMK Keycaps'],
  switch_preference = 'Linear',
  layout_preference = 'TKL'
WHERE user_id = (SELECT id FROM users WHERE email = 'alex@keebit.local');

-- 3. Sample collections
INSERT INTO collections (id, "userId", name, description, is_public)
SELECT
  '11111111-1111-4111-8111-111111111101',
  id,
  'Daily Driver 65% Build',
  'Primary desk setup featuring a gasket-mount 65% board, Boba U4T switches, and tuned screw-in stabilizers.',
  TRUE
FROM users WHERE email = 'demo@keebit.local'
ON CONFLICT (id) DO NOTHING;

INSERT INTO collections (id, "userId", name, description, is_public)
SELECT
  '11111111-1111-4111-8111-111111111102',
  id,
  'Switch & Parts Stash',
  'Private inventory of spare switches, PCBs, plates, and stabilizers waiting for future builds.',
  FALSE
FROM users WHERE email = 'demo@keebit.local'
ON CONFLICT (id) DO NOTHING;

INSERT INTO collections (id, "userId", name, description, is_public)
SELECT
  '11111111-1111-4111-8111-111111111103',
  id,
  'Endgame TKL Collection',
  'Showcase of classic tenkeyless builds with lubed linear switches and custom anodized cases.',
  TRUE
FROM users WHERE email = 'alex@keebit.local'
ON CONFLICT (id) DO NOTHING;

-- 4. Sample containers
INSERT INTO containers (id, "collectionId", name, description)
VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Core Internals', 'PCB, mounting plate, and stabilizers installed inside the 65% build'),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111102', 'Linear Switch Jars', 'Lubed & filmed linear switches stored in acrylic jars')
ON CONFLICT (id) DO NOTHING;

-- 5. Sample items covering all 5 3D models (Keyboard, Switch, PCB, Plate, Stabilizers)
INSERT INTO items (id, "collectionId", "containerId", "typeId", name, description, quantity, additional_data)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    NULL,
    'bb6bc406-6431-4b93-96ee-41906aca6275',
    'Mode Envoy 65%',
    'Green anodized aluminum 65% case with copper weight and lattice block mount.',
    1,
    '{"mount": "Lattice Block", "colorway": "Forest Green", "weight": "Copper"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    NULL,
    'd0fa9f3b-12b4-4c14-a9b5-92cb004e0d74',
    'Gazzew Boba U4T 62g',
    'Thocky tactile switches with long-pole stems, lightly lubed with Tribosys 3203.',
    70,
    '{"actuationForce": "62g", "type": "Tactile", "lube": "Tribosys 3203"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '3a2f0f70-9c1d-4d6e-8c1a-100000000003',
    'Hot-Swap 65% QMK/VIA PCB',
    '1.6mm non-flex-cut hot-swap PCB with south-facing sockets and USB-C daughterboard.',
    1,
    '{"firmware": "QMK/VIA", "thickness": "1.6mm", "hotswap": "Yes"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '3a2f0f70-9c1d-4d6e-8c1a-100000000004',
    'FR4 Plate',
    'Balanced flex FR4 switch plate with gold accents for deeper acoustics.',
    1,
    '{"material": "FR4", "layout": "ANSI 65%"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '3a2f0f70-9c1d-4d6e-8c1a-100000000005',
    'TX AP Screw-in Stabilizers',
    'Rev 4 screw-in stabilizers tuned with Krytox 205g0 and XHT-BDZ on wires.',
    1,
    '{"mount": "Screw-in", "kit": "1x 6.25u + 4x 2u"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '11111111-1111-4111-8111-111111111102',
    '22222222-2222-4222-8222-222222222202',
    'd0fa9f3b-12b4-4c14-a9b5-92cb004e0d74',
    'Gateron Oil King',
    'Factory-lubed full-nylon linear switches with 55g actuation force.',
    90,
    '{"actuationForce": "55g", "type": "Linear", "filmed": "No"}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    '11111111-1111-4111-8111-111111111103',
    NULL,
    'bb6bc406-6431-4b93-96ee-41906aca6275',
    'Frog TKL Silver',
    'Geonworks Frog TKL in anodized silver with tadpole mount and cherry MX blacks.',
    1,
    '{"mount": "Tadpole", "layout": "WKL TKL"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Sample follow relationship
INSERT INTO followers (follower_id, followed_id)
SELECT u1.id, u2.id
FROM users u1, users u2
WHERE u1.email = 'alex@keebit.local' AND u2.email = 'demo@keebit.local'
ON CONFLICT DO NOTHING;
