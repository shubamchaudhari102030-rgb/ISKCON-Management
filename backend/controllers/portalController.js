import { PortalSettings } from '../models/PortalSettings.js';
import { listPublishedAnnouncements } from '../services/announcementService.js';

export async function getPublicSettings(_req, res) {
  let settings = await PortalSettings.findOne({ key: 'portal_settings' });
  if (!settings) {
    settings = await PortalSettings.create({ key: 'portal_settings' });
  }
  res.status(200).json({ settings: settings.toJSON() });
}

export async function getPublicAnnouncements(_req, res) {
  const announcements = await listPublishedAnnouncements();
  res.status(200).json({ announcements });
}
