import * as kolModel from '../models/kolModel.js';
import * as kolView from '../views/kolView.js';

export async function getMe(req, res) {
  try {
    const { kolId } = req.user;
    const result = await kolModel.getMe(kolId);
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(kolView.me(result));
  } catch (error) {
    console.error('Error fetching KOL profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

export async function updateMe(req, res) {
  try {
    const { kolId } = req.user;
    const { displayName, bio, handle } = req.body || {};
    const result = await kolModel.updateProfile(kolId, { displayName, bio, handle });
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(kolView.success());
  } catch (error) {
    console.error('Error updating KOL profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

export async function updateSocials(req, res) {
  try {
    const { kolId } = req.user;
    const { socials } = req.body || {};
    const result = await kolModel.replaceSocials(kolId, socials);
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(kolView.success());
  } catch (error) {
    console.error('Error updating socials:', error);
    res.status(500).json({ error: 'Failed to update socials' });
  }
}

export async function getPublicPage(req, res) {
  try {
    const { handle } = req.params;
    const result = await kolModel.getPublicPageByHandle(handle);
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(kolView.publicPage(result));
  } catch (error) {
    console.error('Error fetching KOL page:', error);
    res.status(500).json({ error: 'Failed to fetch page' });
  }
}

export async function upsertPage(req, res) {
  try {
    const { kolId } = req.user;
    const { vaultIds } = req.body || {};
    const result = await kolModel.upsertKolPage(kolId, vaultIds);
    res.json(kolView.success({ pageId: result.pageId }));
  } catch (error) {
    console.error('Error updating KOL page:', error);
    res.status(500).json({ error: 'Failed to update page' });
  }
}

