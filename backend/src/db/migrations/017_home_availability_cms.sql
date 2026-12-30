INSERT INTO cms_sections (page_key, section_key, content_json, is_visible)
VALUES (
  'global',
  'home_availability',
  jsonb_build_object(
    'heading', 'Check Availability',
    'description', 'Today’s turf slots and pool sessions',
    'actionLabel', 'View times',
    'imageUrl', '/home-availability/turf.webp'
  ),
  TRUE
)
ON CONFLICT (page_key, section_key) DO NOTHING;
