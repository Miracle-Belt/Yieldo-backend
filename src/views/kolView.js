export function me({ kol, socials }) {
  return {
    id: kol.id,
    walletAddress: kol.wallet_address,
    handle: kol.handle,
    displayName: kol.display_name,
    bio: kol.bio,
    pageSlug: kol.page_slug,
    socials: (socials || []).map((s) => ({
      platform: s.platform,
      handle: s.handle,
      url: s.url,
      isVerified: s.is_verified,
    })),
  };
}

export function success(payload = {}) {
  return { success: true, ...payload };
}

export function publicPage({ kol, socials, vaults }) {
  return {
    kol: {
      id: kol.id,
      handle: kol.handle,
      displayName: kol.display_name,
      bio: kol.bio,
      socials: (socials || []).map((s) => ({
        platform: s.platform,
        handle: s.handle,
        url: s.url,
      })),
    },
    vaults: (vaults || []).map((v) => ({
      id: v.id,
      name: v.name,
      logoUrl: v.logo_url,
      description: v.description,
      underlyingAsset: {
        symbol: v.underlying_asset_symbol,
        address: v.underlying_asset_address,
      },
      isIncentivized: v.is_incentivized,
    })),
  };
}

