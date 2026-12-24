
CREATE OR REPLACE FUNCTION pg_temp.pool_text(v jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE result jsonb; t text;
BEGIN
IF jsonb_typeof(v)='string' THEN t=v#>>'{}';IF t ~* '^(https?://|/|data:|blob:)' THEN RETURN v; END IF;t=regexp_replace(t,'salt[- ]?water[ ]+pool','Swimming Pool','gi');t=regexp_replace(t,'salt[- ]?water[ ]*','','gi');RETURN to_jsonb(t);
ELSIF jsonb_typeof(v)='array' THEN SELECT coalesce(jsonb_agg(pg_temp.pool_text(value)),'[]'::jsonb) INTO result FROM jsonb_array_elements(v);RETURN result;
ELSIF jsonb_typeof(v)='object' THEN SELECT coalesce(jsonb_object_agg(key,pg_temp.pool_text(value)),'{}'::jsonb) INTO result FROM jsonb_each(v);IF result->>'id'='hours' AND result ? 'value' THEN result=jsonb_set(result,'{value}','"06:00 AM – 06:00 PM"');END IF;IF result ? 'operatingHours' THEN result=jsonb_set(result,'{operatingHours}','"06:00 AM – 06:00 PM"');END IF;RETURN result;
END IF;RETURN v;END $$;
UPDATE facility_schedules SET open_hour=6,close_hour=18,peak_start_hour=17,peak_end_hour=18,updated_at=NOW() WHERE service_slug='pool';
UPDATE pool_cms_sections SET content_json=pg_temp.pool_text(content_json),updated_at=NOW();
UPDATE cms_sections SET content_json=pg_temp.pool_text(content_json) WHERE content_json::text ~* 'salt[- ]?water';
UPDATE service_resources SET name=regexp_replace(name,'salt[- ]?water[ ]+pool','Swimming Pool','gi') WHERE service_slug='pool';
UPDATE facility_items SET title=regexp_replace(title,'salt[- ]?water[ ]+pool','Swimming Pool','gi') WHERE title ~* 'salt[- ]?water';

UPDATE facility_items SET subtitle=pg_temp.pool_text(to_jsonb(subtitle))#>>'{}',meta_json=pg_temp.pool_text(meta_json) WHERE facility_key IN ('pool','swimming-pool');
