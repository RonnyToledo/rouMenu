-- Canonical public knowledge retrieval shared by Store Search and RouAI.
-- Additive only: keeps the legacy RPCs available while consumers migrate.

CREATE OR REPLACE FUNCTION public.search_public_knowledge(
  p_query text DEFAULT NULL,
  p_store_slug text DEFAULT NULL,
  p_scope text DEFAULT 'global',
  p_entity_types text[] DEFAULT NULL,
  p_include_store_context boolean DEFAULT false,
  p_limit integer DEFAULT 30
)
RETURNS TABLE (
  entity_type text,
  entity_id text,
  store_id uuid,
  store_slug text,
  store_name text,
  title text,
  summary text,
  content text,
  href text,
  score real,
  metadata jsonb
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO public, extensions, pg_temp
SET statement_timeout TO '5s'
AS $function$
WITH params AS (
  SELECT
    COALESCE(NULLIF(btrim(p_query), ''), '') AS raw_query,
    public.norm_txt(COALESCE(NULLIF(btrim(p_query), ''), '')) AS normalized_query,
    CASE WHEN lower(COALESCE(p_scope, 'global')) = 'store'
      THEN 'store' ELSE 'global' END AS requested_scope,
    LEAST(GREATEST(COALESCE(p_limit, 30), 1), 50) AS result_limit
),
store_source AS (
  SELECT
    s.id_uuid,
    s.slug,
    s.name,
    s.description,
    s.category_type,
    s.poster_url,
    s.verified,
    s.address,
    s.municipality,
    s.region_code,
    r.name AS region_name,
    s.country_code,
    s.location,
    s.banner_url,
    s.phone,
    s.email,
    s.delivery_enabled,
    s.local_enabled,
    s.stock_enabled,
    s.cart_enabled,
    s.accept_orders_when_closed,
    s.shipping_config,
    s.social_links,
    s.contacts,
    s.timezone_name,
    s.order_config,
    COALESCE(h.items, '[]'::jsonb) AS hours_json,
    COALESCE(m.items, '[]'::jsonb) AS currencies_json,
    COALESCE(public.safe_jsonb(s.shipping_config, 'null'::jsonb), 'null'::jsonb) AS shipping_json,
    concat_ws(' ',
      s.name, s.description, s.category_type, s.address, s.municipality,
      r.name, s.country_code, s.location::text, s.phone::text, s.email,
      CASE WHEN s.delivery_enabled THEN 'entrega domicilio delivery reparto envío' ELSE 'sin entrega a domicilio' END,
      CASE WHEN s.local_enabled THEN 'recogida local recoger en tienda pickup' ELSE 'sin recogida local' END,
      CASE WHEN s.cart_enabled THEN 'carrito pedidos compras' ELSE 'consultar pedido contacto' END,
      CASE WHEN s.accept_orders_when_closed THEN 'acepta pedidos fuera del horario cuando está cerrado' ELSE 'no acepta pedidos al cerrar' END,
      s.shipping_config,
      h.hours_text,
      m.currencies_text,
      to_jsonb(s.contacts)::text,
      to_jsonb(s.social_links)::text
    ) AS search_text
  FROM public.stores s
  LEFT JOIN public.regions r ON r.region_code = s.region_code
  LEFT JOIN LATERAL (
    SELECT
      jsonb_agg(jsonb_build_object(
        'day', h.dia, 'shift', h.turno, 'open', h.open,
        'opens', h.apertura, 'closes', h.cierre
      ) ORDER BY h.dia, h.turno) AS items,
      string_agg(concat_ws(' ', h.dia::text, h.open::text, h.apertura::text, h.cierre::text), ' ') AS hours_text
    FROM public.horarios h
    WHERE h.sitio_id = s.id_uuid
  ) h ON true
  LEFT JOIN LATERAL (
    SELECT
      jsonb_agg(jsonb_build_object(
        'id', m.id, 'name', m.nombre, 'rate', m.valor, 'default', m.defecto
      ) ORDER BY m.defecto DESC, m.id) AS items,
      string_agg(concat_ws(' ', m.nombre, m.valor::text, CASE WHEN m.defecto THEN 'moneda principal predeterminada' END), ' ') AS currencies_text
    FROM public.monedas m
    WHERE m.ui_store = s.id_uuid
  ) m ON true
  CROSS JOIN params prm
  WHERE s.active = true
    AND (
      prm.requested_scope = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )
),
product_source AS (
  SELECT
    p.product_id,
    p.id,
    p.store_id,
    s.slug,
    s.name AS store_name,
    p.title,
    COALESCE(p.description, '') AS description,
    p.characteristics,
    p.info_sections,
    p.favorite,
    p.for_sale,
    p.default_currency_id,
    p.category_id,
    c.name AS category_name,
    c.description AS category_description,
    c.premium AS category_premium,
    s.stock_enabled,
    s.slug AS store_slug,
    COALESCE(v.variant_text, '') AS variant_text,
    COALESCE(v.variant_list, '[]'::jsonb) AS variant_list,
    v.featured_variant,
    v.featured_image,
    m.nombre AS currency_name,
    concat_ws(' ',
      p.title, p.description, p.characteristics,
      c.name, c.description,
      COALESCE(info.info_text, ''),
      COALESCE(v.variant_text, ''),
      COALESCE(combos.combo_text, ''),
      COALESCE(quantity_discounts.discount_text, '')
    ) AS search_text,
    jsonb_build_object(
      'product_id', p.product_id,
      'image', v.featured_image,
      'category', c.name,
      'favorite', COALESCE(p.favorite, false),
      'for_sale', COALESCE(p.for_sale, true),
      'price', v.featured_variant->'price',
      'old_price', v.featured_variant->'old_price',
      'currency', m.nombre,
      'available',
        COALESCE(p.for_sale, true)
        AND CASE WHEN s.stock_enabled
          THEN COALESCE((v.featured_variant->>'stock')::numeric, 0) > 0
          ELSE COALESCE((v.featured_variant->>'stock')::numeric, 0) >= 0
        END
        AND COALESCE((v.featured_variant->>'sold_out')::boolean, false) = false,
      'stock_controlled', s.stock_enabled,
      'featured_variant', v.featured_variant,
      'variants', v.variant_list,
      'combos', COALESCE(combos.combo_products, '[]'::jsonb),
      'quantity_discounts', COALESCE(quantity_discounts.discount_rules, '[]'::jsonb)
    ) AS product_metadata
  FROM public.products p
  JOIN public.stores s ON s.id_uuid = p.store_id AND s.active = true
  LEFT JOIN public.categories c ON c.id = p.category_id
  LEFT JOIN public.monedas m
    ON m.id = p.default_currency_id AND m.ui_store = s.id_uuid
  LEFT JOIN LATERAL (
    SELECT
      string_agg(concat_ws(' ', pv.label, pv.attributes::text), ' ') AS variant_text,
      jsonb_agg(jsonb_build_object(
        'id', pv.id,
        'label', pv.label,
        'attributes', pv.attributes,
        'price', pv.price,
        'old_price', pv.old_price,
        'stock', pv.stock,
        'sold_out', COALESCE(pv.sold_out, false),
        'image', pv.image
      ) ORDER BY pv.default_variant DESC, (pv.stock > 0) DESC, pv.created_at) AS variant_list,
      (array_agg(jsonb_build_object(
        'id', pv.id,
        'label', pv.label,
        'attributes', pv.attributes,
        'price', pv.price,
        'old_price', pv.old_price,
        'stock', pv.stock,
        'sold_out', COALESCE(pv.sold_out, false),
        'image', pv.image
      ) ORDER BY pv.default_variant DESC, (pv.stock > 0) DESC, pv.created_at))[1] AS featured_variant,
      (array_agg(pv.image ORDER BY pv.default_variant DESC, (pv.stock > 0) DESC, pv.created_at)
        FILTER (WHERE NULLIF(pv.image, '') IS NOT NULL))[1] AS featured_image
    FROM public.product_variants pv
    WHERE pv.product_id = p.product_id
  ) v ON true
  LEFT JOIN LATERAL (
    SELECT string_agg(concat_ws(' ',
      section.item->>'label',
      section.item->>'title',
      section.item->>'content',
      section.item->>'description'
    ), ' ') AS info_text
    FROM jsonb_array_elements(COALESCE(to_jsonb(p.info_sections), '[]'::jsonb)) AS section(item)
  ) info ON true
  LEFT JOIN LATERAL (
    SELECT
      string_agg(concat_ws(' ', related.title, related.description, related.characteristics), ' ') AS combo_text,
      jsonb_agg(DISTINCT jsonb_build_object(
        'product_id', related.product_id,
        'title', related.title,
        'description', related.description,
        'characteristics', related.characteristics
      )) AS combo_products
    FROM public.product_combos pc
    JOIN public.products related
      ON related.product_id = CASE
        WHEN pc.product_id = p.product_id THEN pc.related_id
        ELSE pc.product_id
      END
      AND related.store_id = p.store_id
      AND related.visible = true
      AND COALESCE(related.publish_at, '-infinity'::timestamptz) <= now()
    LEFT JOIN public.categories related_category ON related_category.id = related.category_id
    WHERE (pc.product_id = p.product_id OR pc.related_id = p.product_id)
      AND (related_category.id IS NULL OR COALESCE(related_category.active, true))
      AND (
        related_category.id IS NULL
        OR NOT COALESCE(related_category.premium, false)
        OR EXISTS (
          SELECT 1
          FROM public.store_premium_members sp
          WHERE sp.store_id = related.store_id
            AND sp.user_id = auth.uid()
            AND sp.active = true
        )
      )
  ) combos ON true
  LEFT JOIN LATERAL (
    SELECT
      string_agg(concat_ws(' ',
        qd.min_qty::text,
        COALESCE(qd.max_qty::text, 'sin límite'),
        qd.type,
        qd.value::text
      ), ' ') AS discount_text,
      jsonb_agg(jsonb_build_object(
        'variant_id', qd.variant_id,
        'min_qty', qd.min_qty,
        'max_qty', qd.max_qty,
        'type', qd.type,
        'value', qd.value
      ) ORDER BY qd.min_qty DESC) AS discount_rules
    FROM public.quantity_discounts qd
    JOIN public.product_variants qv
      ON qv.id = qd.variant_id
      AND qv.product_id = p.product_id
    WHERE qd.product_id = p.product_id
  ) quantity_discounts ON true
  CROSS JOIN params prm
  WHERE p.visible = true
    AND COALESCE(p.publish_at, '-infinity'::timestamptz) <= now()
    AND (c.id IS NULL OR COALESCE(c.active, true))
    AND (
      c.id IS NULL
      OR NOT COALESCE(c.premium, false)
      OR EXISTS (
        SELECT 1
        FROM public.store_premium_members sp
        WHERE sp.store_id = s.id_uuid
          AND sp.user_id = auth.uid()
          AND sp.active = true
      )
    )
    AND (
      prm.requested_scope = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )
),
docs AS (
  SELECT
    'store_context'::text AS doc_type,
    s.id_uuid,
    s.slug,
    s.name,
    s.name AS doc_title,
    left(COALESCE(s.description, ''), 500) AS doc_summary,
    left(s.search_text, 12000) AS doc_content,
    '/t/' || s.slug AS doc_href,
    90 AS priority,
    jsonb_build_object(
      'poster_url', s.poster_url,
      'banner_url', s.banner_url,
      'location', s.location,
      'verified', s.verified,
      'category_type', s.category_type,
      'address', s.address,
      'municipality', s.municipality,
      'region_code', s.region_code,
      'region_name', s.region_name,
      'country_code', s.country_code,
      'phone', s.phone,
      'email', s.email,
      'delivery_enabled', s.delivery_enabled,
      'local_enabled', s.local_enabled,
      'stock_enabled', s.stock_enabled,
      'cart_enabled', s.cart_enabled,
      'accept_orders_when_closed', s.accept_orders_when_closed,
      'shipping_config', s.shipping_json,
      'hours', s.hours_json,
      'currencies', s.currencies_json,
      'social_links', to_jsonb(s.social_links),
      'contacts', to_jsonb(s.contacts),
      'timezone_name', s.timezone_name,
      'order_config', s.order_config
    ) AS doc_metadata
  FROM store_source s

  UNION ALL

  SELECT
    'product',
    p.store_id,
    p.store_slug,
    p.store_name,
    p.title,
    left(COALESCE(p.description, p.category_description, ''), 500),
    left(p.search_text, 12000),
    '/t/' || p.store_slug || '/producto/' || p.product_id,
    100,
    p.product_metadata
  FROM product_source p

  UNION ALL

  SELECT
    'category',
    c.store_id,
    s.slug,
    s.name,
    c.name,
    left(COALESCE(c.description, ''), 500),
    left(concat_ws(' ', c.name, c.description), 6000),
    '/t/' || s.slug || '/category/' || c.id::text,
    70,
    jsonb_build_object('category_id', c.id, 'image', c.image_url, 'active', c.active, 'premium', c.premium)
  FROM public.categories c
  JOIN public.stores s ON s.id_uuid = c.store_id AND s.active = true
  WHERE c.active = true
    AND (
      NOT COALESCE(c.premium, false)
      OR EXISTS (
        SELECT 1 FROM public.store_premium_members sp
        WHERE sp.store_id = s.id_uuid AND sp.user_id = auth.uid() AND sp.active = true
      )
    )
    AND (
      (SELECT requested_scope FROM params) = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )

  UNION ALL

  SELECT
    'blog',
    b.ui_store,
    s.slug,
    s.name,
    b.title,
    left(COALESCE(b.abstract, b.description, ''), 500),
    left(concat_ws(' ', b.title, b.abstract, b.description), 10000),
    '/t/' || s.slug || '/blog/' || b.slug,
    65,
    jsonb_build_object('blog_id', b.id, 'image', b.image, 'published_at', b.publish_at, 'created_at', b.created_at)
  FROM public.blogs b
  JOIN public.stores s ON s.id_uuid = b.ui_store AND s.active = true
  WHERE b.published = true
    AND (b.publish_at IS NULL OR b.publish_at <= now())
    AND (
      (SELECT requested_scope FROM params) = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )

  UNION ALL

  SELECT
    'event',
    e.store_id,
    s.slug,
    s.name,
    e.title,
    left(COALESCE(e.description, e.location, ''), 500),
    left(concat_ws(' ', e.title, e.description, e.location, e.event_url, e.starts_at::text, e.ends_at::text), 10000),
    '/t/' || s.slug || '/eventos/' || e.slug,
    65,
    jsonb_build_object('event_id', e.id, 'image', e.cover_image, 'location', e.location, 'event_url', e.event_url,
      'starts_at', e.starts_at, 'ends_at', e.ends_at, 'timezone_name', s.timezone_name)
  FROM public.events e
  JOIN public.stores s ON s.id_uuid = e.store_id AND s.active = true
  WHERE e.status = 'published'
    AND (
      (SELECT requested_scope FROM params) = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )

  UNION ALL

  SELECT
    'store_review',
    c.store_id,
    s.slug,
    s.name,
    'Opinión de cliente',
    left(COALESCE(c.comment, ''), 300),
    left(concat_ws(' ', c.comment, 'opinión reseña valoración tienda', c.rating::text), 4000),
    '/t/' || s.slug || '/about/ratings',
    35,
    jsonb_build_object('review_id', c.id, 'rating', c.rating, 'created_at', c.created_at, 'featured', c.is_featured)
  FROM public.store_comments c
  JOIN public.stores s ON s.id_uuid = c.store_id AND s.active = true
  WHERE c.status = 'published'
    AND (
      (SELECT requested_scope FROM params) = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )

  UNION ALL

  SELECT
    'product_review',
    p.store_id,
    s.slug,
    s.name,
    'Opinión sobre ' || p.title,
    left(COALESCE(c.comment, ''), 300),
    left(concat_ws(' ', c.comment, 'opinión reseña valoración producto', p.title), 4000),
    '/t/' || s.slug || '/producto/' || p.product_id,
    35,
    jsonb_build_object('review_id', c.id, 'product_id', p.product_id, 'rating', c.rating, 'created_at', c.created_at)
  FROM public.product_comments c
  JOIN public.products p ON p.product_id = c.product_id AND p.visible = true
  JOIN public.stores s ON s.id_uuid = p.store_id AND s.active = true
  WHERE c.status = 'published'
    AND (
      (SELECT requested_scope FROM params) = 'global'
      OR (p_store_slug IS NOT NULL AND s.slug = p_store_slug)
    )
),
ranked AS (
  SELECT
    d.*,
    CASE
      WHEN prm.normalized_query = '' THEN 0::real
      WHEN public.norm_txt(d.doc_content) = prm.normalized_query THEN 1::real
      WHEN position(prm.normalized_query IN public.norm_txt(d.doc_content)) > 0 THEN 0.98::real
      ELSE GREATEST(
        similarity(prm.normalized_query, public.norm_txt(d.doc_content)),
        word_similarity(prm.normalized_query, public.norm_txt(d.doc_content)),
        COALESCE((
          SELECT
            COUNT(*)::real / NULLIF(cardinality(string_to_array(prm.normalized_query, ' ')), 0)::real
          FROM unnest(string_to_array(prm.normalized_query, ' ')) token
          WHERE length(token) > 1
            AND position(token IN public.norm_txt(d.doc_content)) > 0
        ), 0::real) * 0.85
      )
    END AS relevance
  FROM docs d
  CROSS JOIN params prm
)
SELECT
  CASE WHEN r.doc_type = 'store_context' THEN 'store' ELSE r.doc_type END AS entity_type,
  COALESCE(
    r.doc_metadata->>'product_id',
    r.doc_metadata->>'category_id',
    r.doc_metadata->>'blog_id',
    r.doc_metadata->>'event_id',
    r.doc_metadata->>'discount_id',
    r.doc_metadata->>'review_id',
    r.doc_metadata->>'id',
    r.doc_href || ':' || md5(r.doc_content)
  ) AS entity_id,
  r.id_uuid AS store_id,
  r.slug AS store_slug,
  r.name AS store_name,
  r.doc_title AS title,
  r.doc_summary AS summary,
  r.doc_content AS content,
  r.doc_href AS href,
  r.relevance AS score,
  r.doc_metadata AS metadata
FROM ranked r
CROSS JOIN params prm
WHERE
  (p_entity_types IS NULL OR cardinality(p_entity_types) = 0 OR
    (CASE WHEN r.doc_type = 'store_context' THEN 'store' ELSE r.doc_type END) = ANY(p_entity_types))
  AND (
    (
      p_include_store_context = true
      AND r.doc_type = 'store_context'
      AND (
        p_store_slug IS NOT NULL
        OR (prm.normalized_query <> '' AND r.relevance >= 0.08)
      )
    )
    OR (
      prm.normalized_query <> ''
      AND r.relevance >= 0.08
      AND r.doc_type <> 'store_context'
    )
  )
ORDER BY
  CASE WHEN r.doc_type = 'store_context' THEN 0 ELSE 1 END,
  r.relevance DESC,
  r.priority DESC,
  r.doc_title
LIMIT (SELECT result_limit FROM params);
$function$;

REVOKE ALL ON FUNCTION public.search_public_knowledge(text, text, text, text[], boolean, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.search_public_knowledge(text, text, text, text[], boolean, integer) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_public_knowledge(text, text, text, text[], boolean, integer) TO anon, authenticated;

COMMENT ON FUNCTION public.search_public_knowledge(text, text, text, text[], boolean, integer)
IS 'Public, scoped knowledge retrieval for RouMenu Search and RouAI. Returns only published store-facing content; excludes customer records, private profiles, credentials and internal store data.';
