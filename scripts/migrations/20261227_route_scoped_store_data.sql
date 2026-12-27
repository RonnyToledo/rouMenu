-- Route-scoped public data for RouMenu.
-- These SECURITY INVOKER RPCs respect the caller's existing RLS policies.
-- No legacy object is removed or redefined.

CREATE OR REPLACE FUNCTION public.get_store_public_context(
  p_store_slug text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO public, extensions, pg_temp
AS $function$
DECLARE
  s public.stores%ROWTYPE;
  v_categories jsonb;
  v_blogs jsonb;
  v_events jsonb;
  v_codes jsonb;
  v_comments jsonb;
  v_currencies jsonb;
  v_schedule jsonb;
  v_region jsonb;
BEGIN
  SELECT *
  INTO s
  FROM public.stores
  WHERE slug = p_store_slug
    AND COALESCE(active, true) = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN '{}'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'description', c.description,
        'order', c.sort_order,
        'image', c.image_url,
        'active', c.active,
        'subtienda', c.is_substore,
        'premium', c.premium,
        'visitas', c.visitas,
        'product_count', COALESCE(pc.product_count, 0)
      )
      ORDER BY c.sort_order NULLS LAST, c.created_at
    ),
    '[]'::jsonb
  )
  INTO v_categories
  FROM public.categories c
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::integer AS product_count
    FROM public.products p
    WHERE p.store_id = s.id_uuid
      AND p.category_id = c.id
      AND p.visible = true
      AND (p.publish_at IS NULL OR p.publish_at <= now())
      AND (
        NOT COALESCE(c.premium, false)
        OR EXISTS (
          SELECT 1
          FROM public.store_premium_members sp
          WHERE sp.store_id = s.id_uuid
            AND sp.user_id = auth.uid()
            AND sp.active = true
        )
      )
  ) pc ON true
  WHERE c.store_id = s.id_uuid
    AND c.active = true;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(b) ORDER BY b.created_at DESC),
    '[]'::jsonb
  )
  INTO v_blogs
  FROM (
    SELECT *
    FROM public.blogs
    WHERE ui_store = s.id_uuid
      AND COALESCE(published, true) = true
      AND (publish_at IS NULL OR publish_at <= now())
    ORDER BY created_at DESC
    LIMIT 3
  ) b;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(e) ORDER BY e.starts_at ASC),
    '[]'::jsonb
  )
  INTO v_events
  FROM (
    SELECT *
    FROM public.events
    WHERE store_id = s.id_uuid
      AND status = 'published'
    ORDER BY starts_at ASC
    LIMIT 30
  ) e;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(d) ORDER BY d.expires_at),
    '[]'::jsonb
  )
  INTO v_codes
  FROM public.discount_codes d
  WHERE d.store_id = s.id_uuid
    AND d.expires_at >= now();

  SELECT jsonb_build_object(
    'promedio', COALESCE(AVG(c.rating), 0),
    'total', COUNT(*)::integer,
    'data', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', x.id,
          'comment', x.comment,
          'rating', x.rating,
          'created_at', x.created_at,
          'user_id', x.user_id,
          'user_name',
            CASE
              WHEN private.is_store_team_author(s.id_uuid, x.user_id)
                THEN s.name
              ELSE u.name
            END,
          'avatar_url',
            CASE
              WHEN private.is_store_team_author(s.id_uuid, x.user_id)
                THEN s.poster_url
              ELSE u.image
            END,
          'author_type',
            CASE
              WHEN private.is_store_team_author(s.id_uuid, x.user_id)
                THEN 'store'
              ELSE 'user'
            END,
          'replies', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', r.id,
                'cmt', r.cmt,
                'created_at', r.created_at,
                'user_id', r.user_id,
                'author_name_snapshot',
                  CASE
                    WHEN private.is_store_team_author(s.id_uuid, r.user_id)
                      THEN s.name
                    ELSE r.author_name_snapshot
                  END,
                'user_name',
                  CASE
                    WHEN private.is_store_team_author(s.id_uuid, r.user_id)
                      THEN s.name
                    ELSE COALESCE(ru.name, r.author_name_snapshot, 'Usuario')
                  END,
                'avatar_url',
                  CASE
                    WHEN private.is_store_team_author(s.id_uuid, r.user_id)
                      THEN s.poster_url
                    ELSE ru.image
                  END,
                'author_type',
                  CASE
                    WHEN private.is_store_team_author(s.id_uuid, r.user_id)
                      THEN 'store'
                    ELSE 'user'
                  END,
                'parent_reply_id', r.parent_reply_id
              )
              ORDER BY r.created_at, r.id
            )
            FROM public.replies r
            LEFT JOIN public.public_user_profiles ru ON ru.id = r.user_id
            WHERE r.id_comment = x.id
              AND r.status = 'published'
          ), '[]'::jsonb)
        )
        ORDER BY x.created_at DESC
      )
      FROM (
        SELECT *
        FROM public.store_comments
        WHERE store_id = s.id_uuid
          AND status = 'published'
        ORDER BY created_at DESC
        LIMIT 3
      ) x
      LEFT JOIN public.public_user_profiles u ON u.id = x.user_id
    ), '[]'::jsonb)
  )
  INTO v_comments
  FROM public.store_comments c
  WHERE c.store_id = s.id_uuid
    AND c.status = 'published';

  SELECT COALESCE(
    jsonb_agg(to_jsonb(m) ORDER BY m.defecto DESC, m.id),
    '[]'::jsonb
  )
  INTO v_currencies
  FROM public.monedas m
  WHERE m.ui_store = s.id_uuid;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(h) ORDER BY h.dia, h.turno),
    '[]'::jsonb
  )
  INTO v_schedule
  FROM public.horarios h
  WHERE h.sitio_id = s.id_uuid;

  SELECT jsonb_build_object(
    'region', r.region_code,
    'region_name', r.name,
    'municipio', s.municipality,
    'country', co.code,
    'country_name', co.name
  )
  INTO v_region
  FROM public.regions r
  LEFT JOIN public.countries co ON co.code = r.country_code
  WHERE r.region_code = s.region_code
  LIMIT 1;

  RETURN jsonb_build_object(
    'id', s.id,
    'UUID', s.id_uuid,
    'store_id', s.id_uuid,
    'name', s.name,
    'color', s.color,
    'slug', s.slug,
    'sitioweb', s.slug,
    'urlPoster', s.poster_url,
    'poster_url', s.poster_url,
    'banner', s.banner_url,
    'banner_url', s.banner_url,
    'parrrafo', s.description,
    'description', s.description,
    'tipo', s.category_type,
    'category_type', s.category_type,
    'region', COALESCE(v_region, '{}'::jsonb),
    'region_code', s.region_code,
    'municipio', s.municipality,
    'municipality', s.municipality,
    'direccion', s.address,
    'address', s.address,
    'location', s.location,
    'country_code', s.country_code,
    'cell', s.phone,
    'phone', s.phone,
    'email', s.email,
    'redes', to_jsonb(s.social_links),
    'social_links', to_jsonb(s.social_links),
    'contacto', to_jsonb(s.contacts),
    'contacts', to_jsonb(s.contacts),
    'envios', public.safe_jsonb(s.shipping_config, 'null'::jsonb),
    'shipping_config', s.shipping_config,
    'horario', COALESCE(v_schedule, '[]'::jsonb),
    'estadoHorario', '{}'::jsonb,
    'categories', COALESCE(v_categories, '[]'::jsonb),
    'categorias', COALESCE(v_categories, '[]'::jsonb),
    'products', '[]'::jsonb,
    'blogs', COALESCE(v_blogs, '[]'::jsonb),
    'eventos', COALESCE(v_events, '[]'::jsonb),
    'events', COALESCE(v_events, '[]'::jsonb),
    'codeDiscount', COALESCE(v_codes, '[]'::jsonb),
    'discount_codes', COALESCE(v_codes, '[]'::jsonb),
    'comentarios', COALESCE(v_comments, '{}'::jsonb),
    'monedas', COALESCE(v_currencies, '[]'::jsonb)
  )
  || jsonb_build_object(
    'api_monedas', s.api_monedas,
    'active', s.active,
    'plan', s.plan_id,
    'plan_id', s.plan_id,
    'plan_vence', s.plan_expires_at,
    'plan_expires_at', s.plan_expires_at,
    'limit_value', s.limit_value,
    'verified', s.verified,
    'isPremiumMember', EXISTS (
      SELECT 1
      FROM public.store_premium_members sp
      WHERE sp.store_id = s.id_uuid
        AND sp.user_id = auth.uid()
        AND sp.active = true
    ),
    'created_at', s.created_at,
    'updated', s.updated_at,
    'updated_at', s.updated_at,
    'visitas', s.visitas,
    'stocks', s.stock_enabled,
    'stock_enabled', s.stock_enabled,
    'domicilio', s.delivery_enabled,
    'delivery_enabled', s.delivery_enabled,
    'cart_enabled', s.cart_enabled,
    'marketing', s.marketing,
    'login', s.login_enabled,
    'login_enabled', s.login_enabled,
    'local_enabled', s.local_enabled,
    'code_promo_enabled', s.code_promo_enabled,
    'productEnStock', EXISTS(
      SELECT 1
      FROM public.products p
      JOIN public.product_variants pv ON pv.product_id = p.product_id
      WHERE p.store_id = s.id_uuid
        AND p.visible = true
        AND pv.stock > 0
        AND COALESCE(pv.sold_out, false) = false
    ),
    'accept_orders_when_closed', s.accept_orders_when_closed,
    'timezone_name', s.timezone_name,
    'order_config', COALESCE(
      s.order_config,
      '{"mode":"detailed"}'::jsonb
    ),
    'billing_period', s.billing_period,
    'billing_currency', s.billing_currency,
    'edit', jsonb_build_object(
      'catalog_layout', s.catalog_layout,
      'category_hidden', s.hide_category_bar,
      'color_automatic', s.color_automatic,
      'minimalista', s.minimalist,
      'view_news', s.show_news
    )
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_store_public_context(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_store_public_context(text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_store_public_context(text) TO anon, authenticated;

COMMENT ON FUNCTION public.get_store_public_context(text)
IS 'Minimal public store context for route layouts. It deliberately excludes the product catalog; catalog and product details are fetched by route-specific loaders.';

CREATE OR REPLACE FUNCTION public.get_public_catalog_page(
  p_store_slug text,
  p_category_id uuid DEFAULT NULL,
  p_query text DEFAULT NULL,
  p_page integer DEFAULT 1,
  p_page_size integer DEFAULT 60,
  p_only_available boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path TO public, extensions, pg_temp
AS $function$
DECLARE
  v_store_id uuid;
  v_stock_enabled boolean := false;
  v_page integer := LEAST(GREATEST(COALESCE(p_page, 1), 1), 10000);
  v_page_size integer := LEAST(GREATEST(COALESCE(p_page_size, 60), 1), 1500);
  v_offset integer;
  v_total integer := 0;
  v_products jsonb := '[]'::jsonb;
  v_query text := NULLIF(public.norm_txt(COALESCE(p_query, '')), '');
BEGIN
  SELECT id_uuid, COALESCE(stock_enabled, false)
  INTO v_store_id, v_stock_enabled
  FROM public.stores
  WHERE slug = p_store_slug
    AND COALESCE(active, true) = true
  LIMIT 1;

  IF v_store_id IS NULL THEN
    RETURN jsonb_build_object(
      'products', '[]'::jsonb,
      'total_count', 0,
      'page', v_page,
      'page_size', v_page_size,
      'total_pages', 0,
      'has_more', false
    );
  END IF;

  v_offset := (v_page - 1) * v_page_size;

  SELECT COUNT(*)::integer
  INTO v_total
  FROM public.products p
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE p.store_id = v_store_id
    AND p.visible = true
    AND (p.publish_at IS NULL OR p.publish_at <= now())
    AND (c.id IS NULL OR COALESCE(c.active, true) = true)
    AND (
      c.id IS NULL
      OR NOT COALESCE(c.premium, false)
      OR EXISTS (
        SELECT 1
        FROM public.store_premium_members sp
        WHERE sp.store_id = v_store_id
          AND sp.user_id = auth.uid()
          AND sp.active = true
      )
    )
    AND (p_category_id IS NULL OR p.category_id = p_category_id)
    AND (
      v_query IS NULL
      OR position(v_query IN public.norm_txt(concat_ws(
        ' ',
        p.title,
        p.description,
        p.characteristics,
        c.name,
        c.description,
        to_jsonb(p.info_sections)::text
      ))) > 0
      OR similarity(
        v_query,
        public.norm_txt(concat_ws(
          ' ',
          p.title,
          p.description,
          p.characteristics,
          c.name,
          c.description,
          to_jsonb(p.info_sections)::text
        ))
      ) >= 0.18
      OR EXISTS (
        SELECT 1
        FROM public.product_variants pv
        WHERE pv.product_id = p.product_id
          AND (
            position(v_query IN public.norm_txt(concat_ws(
              ' ',
              pv.label,
              pv.attributes::text
            ))) > 0
            OR similarity(
              v_query,
              public.norm_txt(concat_ws(' ', pv.label, pv.attributes::text))
            ) >= 0.18
          )
      )
    )
    AND (
      NOT COALESCE(p_only_available, false)
      OR NOT v_stock_enabled
      OR EXISTS (
        SELECT 1
        FROM public.product_variants pv
        WHERE pv.product_id = p.product_id
          AND pv.stock > 0
          AND COALESCE(pv.sold_out, false) = false
      )
    );

  SELECT COALESCE(
    jsonb_agg(
      product_row.payload
      ORDER BY product_row.sort_order NULLS LAST, product_row.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_products
  FROM (
    SELECT
      p.sort_order,
      p.created_at,
      to_jsonb(p) || jsonb_build_object(
        'productId', p.product_id,
        'storeId', p.store_id,
        'caja', p.category_id,
        'descripcion', COALESCE(p.description, ''),
        'creado', p.created_at,
        'modified', p.updated_at,
        'order', p.sort_order,
        'caracteristicas', public.safe_jsonb(p.characteristics, '[]'::jsonb),
        'venta', COALESCE(p.for_sale, true),
        'default_moneda', p.default_currency_id,
        'favorito', COALESCE(p.favorite, false),
        'variants', COALESCE(v.variants, '[]'::jsonb),
        'variants_count', jsonb_array_length(COALESCE(v.variants, '[]'::jsonb)),
        'selected_variant', v.selected_variant,
        'coment', COALESCE(pc.comments, '{}'::jsonb),
        'comparar', false
      ) AS payload
    FROM public.products p
    LEFT JOIN public.categories c ON c.id = p.category_id
    LEFT JOIN LATERAL (
      SELECT
        jsonb_agg(
          to_jsonb(pv)
          ORDER BY pv.default_variant DESC, pv.created_at
        ) AS variants,
        (jsonb_agg(
          to_jsonb(pv)
          ORDER BY
            CASE
              WHEN pv.default_variant AND pv.stock > 0 THEN 0
              WHEN pv.stock > 0 THEN 1
              WHEN pv.default_variant THEN 2
              ELSE 3
            END,
            pv.created_at
        ))[0] AS selected_variant
      FROM public.product_variants pv
      WHERE pv.product_id = p.product_id
    ) v ON true
    LEFT JOIN LATERAL (
      SELECT jsonb_build_object(
        'promedio', COALESCE(AVG(cmt.rating), 0),
        'total', COUNT(cmt.id)::integer,
        'porEstrellas', jsonb_build_object(
          '5', COUNT(*) FILTER (WHERE cmt.rating = 5),
          '4', COUNT(*) FILTER (WHERE cmt.rating = 4),
          '3', COUNT(*) FILTER (WHERE cmt.rating = 3),
          '2', COUNT(*) FILTER (WHERE cmt.rating = 2),
          '1', COUNT(*) FILTER (WHERE cmt.rating = 1),
          '0', COUNT(*) FILTER (WHERE cmt.rating = 0)
        )
      ) AS comments
      FROM public.product_comments cmt
      WHERE cmt.product_id = p.product_id
        AND cmt.status = 'published'
    ) pc ON true
    WHERE p.store_id = v_store_id
      AND p.visible = true
      AND (p.publish_at IS NULL OR p.publish_at <= now())
      AND (c.id IS NULL OR COALESCE(c.active, true) = true)
      AND (
        c.id IS NULL
        OR NOT COALESCE(c.premium, false)
        OR EXISTS (
          SELECT 1
          FROM public.store_premium_members sp
          WHERE sp.store_id = v_store_id
            AND sp.user_id = auth.uid()
            AND sp.active = true
        )
      )
      AND (p_category_id IS NULL OR p.category_id = p_category_id)
      AND (
        v_query IS NULL
        OR position(v_query IN public.norm_txt(concat_ws(
          ' ',
          p.title,
          p.description,
          p.characteristics,
          c.name,
          c.description,
          to_jsonb(p.info_sections)::text
        ))) > 0
        OR similarity(
          v_query,
          public.norm_txt(concat_ws(
            ' ',
            p.title,
            p.description,
            p.characteristics,
            c.name,
            c.description,
            to_jsonb(p.info_sections)::text
          ))
        ) >= 0.18
        OR EXISTS (
          SELECT 1
          FROM public.product_variants pv
          WHERE pv.product_id = p.product_id
            AND (
              position(v_query IN public.norm_txt(concat_ws(
                ' ',
                pv.label,
                pv.attributes::text
              ))) > 0
              OR similarity(
                v_query,
                public.norm_txt(concat_ws(' ', pv.label, pv.attributes::text))
              ) >= 0.18
            )
        )
      )
      AND (
        NOT COALESCE(p_only_available, false)
        OR NOT v_stock_enabled
        OR EXISTS (
          SELECT 1
          FROM public.product_variants pv
          WHERE pv.product_id = p.product_id
            AND pv.stock > 0
            AND COALESCE(pv.sold_out, false) = false
        )
      )
    ORDER BY p.sort_order NULLS LAST, p.created_at DESC
    LIMIT v_page_size
    OFFSET v_offset
  ) product_row;

  RETURN jsonb_build_object(
    'products', v_products,
    'total_count', v_total,
    'page', v_page,
    'page_size', v_page_size,
    'total_pages', CASE
      WHEN v_total = 0 THEN 0
      ELSE CEIL(v_total::numeric / v_page_size)::integer
    END,
    'has_more', v_offset + v_page_size < v_total
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_public_catalog_page(text, uuid, text, integer, integer, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_catalog_page(text, uuid, text, integer, integer, boolean) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_catalog_page(text, uuid, text, integer, integer, boolean) TO anon, authenticated;

COMMENT ON FUNCTION public.get_public_catalog_page(text, uuid, text, integer, integer, boolean)
IS 'Paginated public catalog retrieval scoped to an active store and optional category/search filters. Uses SECURITY INVOKER and returns only published visible products.';
