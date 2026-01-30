import pool from '../db/connection.js';

export async function getMe(kolId) {
  const kolResult = await pool.query(
    `SELECT kp.*, 
        (SELECT slug FROM kol_pages WHERE kol_id = kp.id LIMIT 1) as page_slug
      FROM kol_profiles kp
      WHERE kp.id = $1`,
    [kolId]
  );

  if (kolResult.rows.length === 0) {
    return { error: 'KOL profile not found', statusCode: 404 };
  }

  const socialsResult = await pool.query(
    'SELECT * FROM kol_socials WHERE kol_id = $1 AND is_public = true',
    [kolId]
  );

  return { kol: kolResult.rows[0], socials: socialsResult.rows };
}

export async function updateProfile(kolId, { displayName, bio, handle }) {
  const updates = [];
  const params = [];
  let paramIndex = 1;

  if (displayName !== undefined) {
    updates.push(`display_name = $${paramIndex}`);
    params.push(displayName);
    paramIndex++;
  }

  if (bio !== undefined) {
    updates.push(`bio = $${paramIndex}`);
    params.push(bio);
    paramIndex++;
  }

  if (handle !== undefined) {
    const checkResult = await pool.query('SELECT id FROM kol_profiles WHERE handle = $1 AND id != $2', [
      handle,
      kolId,
    ]);
    if (checkResult.rows.length > 0) {
      return { error: 'Handle already taken', statusCode: 400 };
    }
    updates.push(`handle = $${paramIndex}`);
    params.push(handle);
    paramIndex++;
  }

  if (updates.length === 0) {
    return { error: 'No fields to update', statusCode: 400 };
  }

  updates.push(`updated_at = CURRENT_TIMESTAMP`);
  params.push(kolId);

  await pool.query(
    `UPDATE kol_profiles 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}`,
    params
  );

  return { success: true };
}

export async function replaceSocials(kolId, socials) {
  if (!Array.isArray(socials)) {
    return { error: 'Socials must be an array', statusCode: 400 };
  }

  await pool.query('DELETE FROM kol_socials WHERE kol_id = $1', [kolId]);

  for (const social of socials) {
    if (social.platform && (social.handle || social.url)) {
      await pool.query(
        `INSERT INTO kol_socials (kol_id, platform, handle, url, is_public)
           VALUES ($1, $2, $3, $4, $5)`,
        [kolId, social.platform, social.handle || null, social.url || null, social.isPublic !== false]
      );
    }
  }

  return { success: true };
}

export async function getPublicPageByHandle(handle) {
  const kolResult = await pool.query(
    `SELECT kp.*, kpg.slug, kpg.is_published
       FROM kol_profiles kp
       LEFT JOIN kol_pages kpg ON kpg.kol_id = kp.id
       WHERE kp.handle = $1`,
    [handle]
  );

  if (kolResult.rows.length === 0) {
    return { error: 'KOL page not found', statusCode: 404 };
  }

  const kol = kolResult.rows[0];
  if (!kol.is_published) {
    return { error: 'Page not published', statusCode: 404 };
  }

  const socialsResult = await pool.query(
    'SELECT * FROM kol_socials WHERE kol_id = $1 AND is_public = true',
    [kol.id]
  );

  const vaultsResult = await pool.query(
    `SELECT 
        v.*,
        p.name as partner_name,
        kpv.sort_order,
        CASE 
          WHEN EXISTS (
            SELECT 1 FROM campaign_vaults cv
            JOIN campaigns c ON cv.campaign_id = c.id
            WHERE cv.vault_id = v.id 
            AND c.status = 'ACTIVE'
            AND c.start_at <= NOW()
            AND c.end_at >= NOW()
            AND (
              EXISTS (SELECT 1 FROM campaign_kols ck WHERE ck.campaign_id = c.id AND ck.kol_id = $1)
              OR NOT EXISTS (SELECT 1 FROM campaign_kols ck WHERE ck.campaign_id = c.id)
            )
          ) THEN true
          ELSE false
        END as is_incentivized
      FROM kol_page_vaults kpv
      JOIN vaults v ON kpv.vault_id = v.id
      JOIN partners p ON v.partner_id = p.id
      WHERE kpv.kol_page_id = (SELECT id FROM kol_pages WHERE kol_id = $1 LIMIT 1)
      AND v.visible = true AND v.deprecated = false
      ORDER BY kpv.sort_order ASC, v.name ASC`,
    [kol.id]
  );

  return { kol, socials: socialsResult.rows, vaults: vaultsResult.rows };
}

export async function upsertKolPage(kolId, vaultIds) {
  let pageResult = await pool.query('SELECT id FROM kol_pages WHERE kol_id = $1', [kolId]);

  let pageId;
  if (pageResult.rows.length === 0) {
    const kol = await pool.query('SELECT handle FROM kol_profiles WHERE id = $1', [kolId]);
    const slug = kol.rows[0].handle;

    const insertResult = await pool.query(
      'INSERT INTO kol_pages (kol_id, slug, is_published) VALUES ($1, $2, true) RETURNING id',
      [kolId, slug]
    );
    pageId = insertResult.rows[0].id;
  } else {
    pageId = pageResult.rows[0].id;
  }

  await pool.query('DELETE FROM kol_page_vaults WHERE kol_page_id = $1', [pageId]);

  if (Array.isArray(vaultIds) && vaultIds.length > 0) {
    for (let i = 0; i < vaultIds.length; i++) {
      await pool.query('INSERT INTO kol_page_vaults (kol_page_id, vault_id, sort_order) VALUES ($1, $2, $3)', [
        pageId,
        vaultIds[i],
        i,
      ]);
    }
  }

  return { success: true, pageId };
}

